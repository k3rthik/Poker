import type { Card, Suit } from "./types.js";

const SUITS: Suit[] = ["S", "H", "D", "C"];
const RANKS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];

export function createDeck(): Card[] {
  return SUITS.flatMap((suit) =>
    RANKS.map((rank) => ({
      rank,
      suit,
      code: `${rankToLabel(rank)}${suit}`,
    })),
  );
}

export function shuffleDeck(deck: Card[]): Card[] {
  const copy = [...deck];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[swapIndex]] = [copy[swapIndex], copy[index]];
  }
  return copy;
}

function rankToLabel(rank: number): string {
  if (rank <= 10) {
    return String(rank);
  }

  return {
    11: "J",
    12: "Q",
    13: "K",
    14: "A",
  }[rank]!;
}

