import { createDeck, shuffleDeck } from "./cards.js";
import { compareEvaluations, evaluateSevenCards } from "./handEvaluator.js";
import type { ActionKind, Card, GamePhase, HandEvaluation, Player, PublicPlayerState, ViewerState, WinnerSummary } from "./types.js";

const MAX_PLAYERS = 10;
const STARTING_STACK = 2000;
const DEFAULT_BIG_BLIND = 40;

interface RoomState {
  code: string;
  players: Player[];
  phase: GamePhase;
  dealerSeat: number;
  smallBlindSeat?: number;
  bigBlindSeat?: number;
  activeSeat: number | null;
  deck: Card[];
  communityCards: Card[];
  bigBlind: number;
  smallBlind: number;
  pot: number;
  currentBet: number;
  minRaise: number;
  lastFullRaise: number;
  handNumber: number;
  status: "waiting" | "playing";
  showdown?: WinnerSummary[];
  message?: string;
}

export class PokerGameManager {
  private rooms = new Map<string, RoomState>();

  createRoom(playerName: string, socketId: string) {
    const room = this.buildRoom();
    const player = this.addPlayer(room, playerName, socketId);
    this.rooms.set(room.code, room);
    return { roomCode: room.code, playerId: player.id };
  }

  joinRoom(roomCode: string, playerName: string, socketId: string, requestedPlayerId?: string) {
    const room = this.requireRoom(roomCode);

    if (requestedPlayerId) {
      const existing = room.players.find((player) => player.id === requestedPlayerId);
      if (existing) {
        existing.socketId = socketId;
        existing.connected = true;
        return { roomCode: room.code, playerId: existing.id };
      }
    }

    if (room.players.length >= MAX_PLAYERS) {
      throw new Error("This table is full");
    }

    if (room.players.some((player) => player.name.toLowerCase() === playerName.toLowerCase())) {
      throw new Error("That player name is already taken in this room");
    }

    const player = this.addPlayer(room, playerName, socketId);
    return { roomCode: room.code, playerId: player.id };
  }

  disconnect(socketId: string) {
    for (const room of this.rooms.values()) {
      const player = room.players.find((entry) => entry.socketId === socketId);
      if (player) {
        player.connected = false;
        player.socketId = undefined;
        break;
      }
    }
  }

  startGame(roomCode: string) {
    const room = this.requireRoom(roomCode);
    this.beginHand(room);
  }

  postAction(roomCode: string, playerId: string, action: ActionKind, amount?: number) {
    const room = this.requireRoom(roomCode);
    const player = room.players.find((entry) => entry.id === playerId);
    if (!player) {
      throw new Error("Player not found");
    }

    if (room.activeSeat === null || player.seatIndex !== room.activeSeat) {
      throw new Error("It is not your turn");
    }

    switch (action) {
      case "fold":
        this.fold(room, player);
        break;
      case "check":
        this.check(room, player);
        break;
      case "call":
        this.call(room, player);
        break;
      case "raise":
        this.raise(room, player, amount);
        break;
      case "all-in":
        this.allIn(room, player);
        break;
    }

    this.resolveAfterAction(room);
  }

  getSocketsAndStates(roomCode: string) {
    const room = this.requireRoom(roomCode);
    return room.players
      .filter((player) => player.socketId)
      .map((player) => ({ socketId: player.socketId!, state: this.serializeState(room, player.id) }));
  }

  getState(roomCode: string, playerId?: string) {
    return this.serializeState(this.requireRoom(roomCode), playerId);
  }

  private buildRoom(): RoomState {
    return {
      code: createRoomCode(this.rooms),
      players: [],
      phase: "waiting",
      dealerSeat: -1,
      activeSeat: null,
      deck: [],
      communityCards: [],
      bigBlind: DEFAULT_BIG_BLIND,
      smallBlind: DEFAULT_BIG_BLIND / 2,
      pot: 0,
      currentBet: 0,
      minRaise: DEFAULT_BIG_BLIND,
      lastFullRaise: DEFAULT_BIG_BLIND,
      handNumber: 0,
      status: "waiting",
    };
  }

  private addPlayer(room: RoomState, playerName: string, socketId: string) {
    const player: Player = {
      id: createPlayerId(),
      name: playerName.trim(),
      socketId,
      seatIndex: room.players.length,
      stack: STARTING_STACK,
      hand: [],
      status: "waiting",
      currentBet: 0,
      totalCommitted: 0,
      hasActed: false,
      connected: true,
    };
    room.players.push(player);
    return player;
  }

  private beginHand(room: RoomState) {
    const eligible = room.players.filter((player) => player.stack > 0);
    if (eligible.length < 2) {
      throw new Error("At least two players with chips are required");
    }

    room.status = "playing";
    room.phase = "preflop";
    room.handNumber += 1;
    room.deck = shuffleDeck(createDeck());
    room.communityCards = [];
    room.showdown = undefined;
    room.message = undefined;
    room.pot = 0;
    room.currentBet = 0;
    room.minRaise = room.bigBlind;
    room.lastFullRaise = room.bigBlind;
    room.dealerSeat = findNextSeat(room.players, room.dealerSeat, (player) => player.stack > 0);

    for (const player of room.players) {
      player.hand = [];
      player.currentBet = 0;
      player.totalCommitted = 0;
      player.hasActed = false;
      player.lastAction = undefined;
      player.status = player.stack > 0 ? "active" : "out";
    }

    for (let round = 0; round < 2; round += 1) {
      for (const player of room.players) {
        if (player.status !== "out") {
          player.hand.push(this.draw(room));
        }
      }
    }

    room.smallBlindSeat = findNextSeat(room.players, room.dealerSeat, (player) => player.status !== "out");
    room.bigBlindSeat = findNextSeat(room.players, room.smallBlindSeat, (player) => player.status !== "out");

    this.postBlind(room, this.playerAtSeat(room, room.smallBlindSeat), room.smallBlind, "Small blind");
    this.postBlind(room, this.playerAtSeat(room, room.bigBlindSeat), room.bigBlind, "Big blind");

    room.activeSeat = eligible.length === 2
      ? findNextSeat(room.players, room.bigBlindSeat, (player) => player.status === "active")
      : findNextSeat(room.players, room.bigBlindSeat, (player) => player.status === "active");
  }

  private draw(room: RoomState) {
    const card = room.deck.shift();
    if (!card) {
      throw new Error("Deck exhausted");
    }
    return card;
  }

  private postBlind(room: RoomState, player: Player, blind: number, label: string) {
    const chips = Math.min(player.stack, blind);
    player.stack -= chips;
    player.currentBet = chips;
    player.totalCommitted = chips;
    player.lastAction = label;
    if (player.stack === 0) {
      player.status = "all-in";
      player.hasActed = true;
    }
    room.pot += chips;
    room.currentBet = Math.max(room.currentBet, player.currentBet);
  }

  private fold(room: RoomState, player: Player) {
    player.status = "folded";
    player.hasActed = true;
    player.lastAction = "Fold";
    room.message = `${player.name} folded`;
  }

  private check(room: RoomState, player: Player) {
    if (player.currentBet !== room.currentBet) {
      throw new Error("You cannot check facing a bet");
    }
    player.hasActed = true;
    player.lastAction = "Check";
    room.message = `${player.name} checked`;
  }

  private call(room: RoomState, player: Player) {
    const toCall = room.currentBet - player.currentBet;
    if (toCall <= 0) {
      throw new Error("There is nothing to call");
    }

    const chips = Math.min(player.stack, toCall);
    player.stack -= chips;
    player.currentBet += chips;
    player.totalCommitted += chips;
    player.hasActed = true;
    player.lastAction = chips < toCall ? "Call (all-in)" : "Call";
    if (player.stack === 0) {
      player.status = "all-in";
    }
    room.pot += chips;
    room.message = `${player.name} called`;
  }

  private raise(room: RoomState, player: Player, amount?: number) {
    if (!amount || !Number.isFinite(amount)) {
      throw new Error("Raise amount is required");
    }

    const target = Math.floor(amount);
    const minimum = room.currentBet === 0 ? room.bigBlind : room.currentBet + room.lastFullRaise;
    if (target < minimum) {
      throw new Error(`Minimum raise is ${minimum}`);
    }
    if (target <= player.currentBet) {
      throw new Error("Raise must increase the current bet");
    }
    if (target - player.currentBet > player.stack) {
      throw new Error("You cannot raise more chips than you have");
    }

    const chips = target - player.currentBet;
    player.stack -= chips;
    player.currentBet = target;
    player.totalCommitted += chips;
    player.hasActed = true;
    player.lastAction = `Raise to ${target}`;
    if (player.stack === 0) {
      player.status = "all-in";
    }

    room.pot += chips;
    room.lastFullRaise = target - room.currentBet;
    room.currentBet = target;
    room.minRaise = room.currentBet + room.lastFullRaise;
    room.message = `${player.name} raised to ${target}`;

    for (const other of room.players) {
      if (other.id !== player.id && other.status === "active") {
        other.hasActed = false;
      }
    }
  }

  private allIn(room: RoomState, player: Player) {
    if (player.stack <= 0) {
      throw new Error("You have no chips left");
    }

    const chips = player.stack;
    const target = player.currentBet + chips;
    player.stack = 0;
    player.currentBet = target;
    player.totalCommitted += chips;
    player.status = "all-in";
    player.hasActed = true;
    room.pot += chips;

    if (target > room.currentBet) {
      const raiseSize = target - room.currentBet;
      if (raiseSize >= room.lastFullRaise) {
        room.lastFullRaise = raiseSize;
        room.minRaise = target + raiseSize;
        for (const other of room.players) {
          if (other.id !== player.id && other.status === "active") {
            other.hasActed = false;
          }
        }
      }
      room.currentBet = target;
      player.lastAction = `All-in ${target}`;
    } else {
      player.lastAction = "Call all-in";
    }

    room.message = `${player.name} is all-in`;
  }

  private resolveAfterAction(room: RoomState) {
    const contenders = room.players.filter((player) => player.status !== "folded" && player.status !== "out");
    const liveActors = contenders.filter((player) => player.status === "active");

    if (contenders.length === 1) {
      this.awardWithoutShowdown(room, contenders[0]);
      return;
    }

    if (liveActors.length === 0 || this.isRoundComplete(room)) {
      this.advancePhase(room);
      return;
    }

    room.activeSeat = findNextSeat(room.players, room.activeSeat ?? -1, (player) => player.status === "active");
  }

  private isRoundComplete(room: RoomState) {
    return room.players
      .filter((player) => player.status === "active" || player.status === "all-in")
      .every((player) => player.hasActed && (player.status === "all-in" || player.currentBet === room.currentBet));
  }

  private advancePhase(room: RoomState) {
    for (const player of room.players) {
      player.currentBet = 0;
      player.hasActed = player.status !== "active";
    }

    room.currentBet = 0;
    room.minRaise = room.bigBlind;
    room.lastFullRaise = room.bigBlind;

    if (room.phase === "preflop") {
      room.phase = "flop";
      room.communityCards.push(this.draw(room), this.draw(room), this.draw(room));
    } else if (room.phase === "flop") {
      room.phase = "turn";
      room.communityCards.push(this.draw(room));
    } else if (room.phase === "turn") {
      room.phase = "river";
      room.communityCards.push(this.draw(room));
    } else {
      room.phase = "showdown";
      this.runShowdown(room);
      return;
    }

    if (room.players.every((player) => player.status !== "active")) {
      this.advancePhase(room);
      return;
    }

    room.activeSeat = findNextSeat(room.players, room.dealerSeat, (player) => player.status === "active");
    room.message = `Moved to ${labelPhase(room.phase)}`;
  }

  private awardWithoutShowdown(room: RoomState, winner: Player) {
    winner.stack += room.pot;
    room.phase = "showdown";
    room.activeSeat = null;
    room.showdown = [
      {
        playerId: winner.id,
        name: winner.name,
        amount: room.pot,
        handName: "Won by fold",
        bestFive: winner.hand.map((card) => card.code),
      },
    ];
    room.message = `${winner.name} wins ${room.pot} uncontested`;
    room.pot = 0;
  }

  private runShowdown(room: RoomState) {
    const contenders = room.players.filter((player) => player.status !== "folded" && player.status !== "out");
    const evaluations = new Map<string, HandEvaluation>(
      contenders.map((player) => [player.id, evaluateSevenCards([...player.hand, ...room.communityCards])]),
    );

    const payouts = calculatePayouts(room.players, evaluations, room.dealerSeat);
    for (const payout of payouts) {
      const player = room.players.find((entry) => entry.id === payout.playerId)!;
      player.stack += payout.amount;
    }

    room.phase = "showdown";
    room.activeSeat = null;
    room.showdown = payouts;
    room.message = payouts.map((payout) => `${payout.name} won ${payout.amount} with ${payout.handName}`).join(" | ");
    room.pot = 0;
  }

  private serializeState(room: RoomState, viewerId?: string): ViewerState {
    const viewer = room.players.find((player) => player.id === viewerId);
    const players: PublicPlayerState[] = room.players.map((player) => ({
      id: player.id,
      name: player.name,
      seatIndex: player.seatIndex,
      stack: player.stack,
      handCount: player.hand.length,
      cards:
        room.phase === "showdown" || player.id === viewerId
          ? player.hand.map((card) => card.code)
          : Array.from({ length: player.hand.length }, () => "XX"),
      status: player.status,
      currentBet: player.currentBet,
      totalCommitted: player.totalCommitted,
      connected: player.connected,
      isDealer: player.seatIndex === room.dealerSeat,
      isSmallBlind: player.seatIndex === room.smallBlindSeat,
      isBigBlind: player.seatIndex === room.bigBlindSeat,
      isTurn: player.seatIndex === room.activeSeat,
      lastAction: player.lastAction,
    }));

    return {
      roomCode: room.code,
      playerId: viewerId ?? null,
      status: room.status,
      phase: room.phase,
      bigBlind: room.bigBlind,
      smallBlind: room.smallBlind,
      pot: room.pot,
      currentBet: room.currentBet,
      minRaise: room.minRaise,
      minCall: Math.max(0, room.currentBet - (viewer?.currentBet ?? 0)),
      players,
      communityCards: room.communityCards.map((card) => card.code),
      dealerSeat: room.dealerSeat,
      activeSeat: room.activeSeat,
      canStart: room.phase === "waiting" && room.players.filter((player) => player.stack > 0).length >= 2,
      availableActions: viewer ? getAvailableActions(room, viewer) : [],
      showdown: room.showdown,
      message: room.message,
    };
  }

  private requireRoom(roomCode: string) {
    const room = this.rooms.get(roomCode.toUpperCase());
    if (!room) {
      throw new Error("Room not found");
    }
    return room;
  }

  private playerAtSeat(room: RoomState, seat: number) {
    const player = room.players.find((entry) => entry.seatIndex === seat);
    if (!player) {
      throw new Error("Seat not found");
    }
    return player;
  }
}

function getAvailableActions(room: RoomState, player: Player): ActionKind[] {
  if (room.activeSeat !== player.seatIndex || player.status !== "active") {
    return [];
  }

  const toCall = room.currentBet - player.currentBet;
  const actions: ActionKind[] = ["fold"];

  if (toCall === 0) {
    actions.push("check");
  } else {
    actions.push("call");
  }

  if (player.stack > toCall) {
    actions.push("raise");
  }
  if (player.stack > 0) {
    actions.push("all-in");
  }

  return actions;
}

function calculatePayouts(players: Player[], evaluations: Map<string, HandEvaluation>, dealerSeat: number): WinnerSummary[] {
  const levels = [...new Set(players.map((player) => player.totalCommitted).filter((amount) => amount > 0))].sort((a, b) => a - b);
  const payouts = new Map<string, WinnerSummary>();
  let previous = 0;

  for (const level of levels) {
    const participants = players.filter((player) => player.totalCommitted >= level);
    const eligible = participants.filter((player) => player.status !== "folded" && player.status !== "out");
    const potSize = (level - previous) * participants.length;
    previous = level;

    if (potSize <= 0 || eligible.length === 0) {
      continue;
    }

    let winners = [eligible[0]];
    for (const player of eligible.slice(1)) {
      const comparison = compareEvaluations(evaluations.get(player.id)!, evaluations.get(winners[0].id)!);
      if (comparison > 0) {
        winners = [player];
      } else if (comparison === 0) {
        winners.push(player);
      }
    }

    const share = Math.floor(potSize / winners.length);
    let remainder = potSize % winners.length;
    const orderedWinners = [...winners].sort(
      (left, right) => seatDistance(left.seatIndex, dealerSeat) - seatDistance(right.seatIndex, dealerSeat),
    );

    for (const winner of orderedWinners) {
      const evaluation = evaluations.get(winner.id)!;
      const payout = payouts.get(winner.id) ?? {
        playerId: winner.id,
        name: winner.name,
        amount: 0,
        handName: evaluation.handName,
        bestFive: evaluation.bestFive.map((card) => card.code),
      };
      payout.amount += share + (remainder > 0 ? 1 : 0);
      payouts.set(winner.id, payout);
      remainder = Math.max(0, remainder - 1);
    }
  }

  return [...payouts.values()];
}

function createRoomCode(rooms: Map<string, RoomState>) {
  let code = "";
  do {
    code = `POKER${Math.floor(10 + Math.random() * 90)}`;
  } while (rooms.has(code));
  return code;
}

function createPlayerId() {
  return `player_${Math.random().toString(36).slice(2, 10)}`;
}

function findNextSeat(players: Player[], currentSeat: number, predicate: (player: Player) => boolean) {
  const ordered = [...players].sort((left, right) => left.seatIndex - right.seatIndex);
  const currentIndex = ordered.findIndex((player) => player.seatIndex === currentSeat);

  for (let offset = 1; offset <= ordered.length; offset += 1) {
    const player = ordered[(Math.max(currentIndex, 0) + offset) % ordered.length];
    if (predicate(player)) {
      return player.seatIndex;
    }
  }

  throw new Error("No eligible seat found");
}

function labelPhase(phase: GamePhase) {
  return phase === "preflop" ? "Pre-flop" : phase.charAt(0).toUpperCase() + phase.slice(1);
}

function seatDistance(seat: number, dealerSeat: number) {
  if (dealerSeat < 0) {
    return seat;
  }
  return (seat - dealerSeat + 10) % 10;
}

