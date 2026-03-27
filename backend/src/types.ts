export type Suit = "S" | "H" | "D" | "C";

export interface Card {
  rank: number;
  suit: Suit;
  code: string;
}

export type GamePhase = "waiting" | "preflop" | "flop" | "turn" | "river" | "showdown";

export type PlayerStatus = "waiting" | "active" | "folded" | "all-in" | "out";

export type ActionKind = "fold" | "check" | "call" | "raise" | "all-in";

export interface Player {
  id: string;
  name: string;
  socketId?: string;
  seatIndex: number;
  stack: number;
  hand: Card[];
  status: PlayerStatus;
  currentBet: number;
  totalCommitted: number;
  hasActed: boolean;
  connected: boolean;
  lastAction?: string;
}

export interface WinnerSummary {
  playerId: string;
  name: string;
  amount: number;
  handName: string;
  bestFive: string[];
}

export interface HandEvaluation {
  category: number;
  handName: string;
  ranks: number[];
  bestFive: Card[];
}

export interface PublicPlayerState {
  id: string;
  name: string;
  seatIndex: number;
  stack: number;
  handCount: number;
  cards: string[];
  status: PlayerStatus;
  currentBet: number;
  totalCommitted: number;
  connected: boolean;
  isDealer: boolean;
  isSmallBlind: boolean;
  isBigBlind: boolean;
  isTurn: boolean;
  lastAction?: string;
}

export interface ViewerState {
  roomCode: string;
  playerId: string | null;
  status: "waiting" | "playing";
  phase: GamePhase;
  bigBlind: number;
  smallBlind: number;
  pot: number;
  currentBet: number;
  minRaise: number;
  minCall: number;
  players: PublicPlayerState[];
  communityCards: string[];
  dealerSeat: number;
  activeSeat: number | null;
  canStart: boolean;
  availableActions: ActionKind[];
  showdown?: WinnerSummary[];
  message?: string;
}

