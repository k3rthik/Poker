export type GamePhase = "waiting" | "preflop" | "flop" | "turn" | "river" | "showdown";
export type ActionKind = "fold" | "check" | "call" | "raise" | "all-in";

export interface PlayerView {
  id: string;
  name: string;
  seatIndex: number;
  stack: number;
  handCount: number;
  cards: string[];
  status: "waiting" | "active" | "folded" | "all-in" | "out";
  currentBet: number;
  totalCommitted: number;
  connected: boolean;
  isDealer: boolean;
  isSmallBlind: boolean;
  isBigBlind: boolean;
  isTurn: boolean;
  lastAction?: string;
}

export interface WinnerSummary {
  playerId: string;
  name: string;
  amount: number;
  handName: string;
  bestFive: string[];
}

export interface GameState {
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
  players: PlayerView[];
  communityCards: string[];
  dealerSeat: number;
  activeSeat: number | null;
  canStart: boolean;
  availableActions: ActionKind[];
  showdown?: WinnerSummary[];
  message?: string;
}

