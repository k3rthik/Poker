import type { Card, HandEvaluation } from "./types.js";

const HAND_NAMES = [
  "High Card",
  "One Pair",
  "Two Pair",
  "Three of a Kind",
  "Straight",
  "Flush",
  "Full House",
  "Four of a Kind",
  "Straight Flush",
  "Royal Flush",
];

export function evaluateSevenCards(cards: Card[]): HandEvaluation {
  if (cards.length !== 7) {
    throw new Error("Expected exactly 7 cards for evaluation");
  }

  let best: HandEvaluation | null = null;

  for (const combo of choose(cards, 5)) {
    const next = evaluateFiveCards(combo);
    if (!best || compareEvaluations(next, best) > 0) {
      best = next;
    }
  }

  return best!;
}

export function compareEvaluations(left: HandEvaluation, right: HandEvaluation): number {
  if (left.category !== right.category) {
    return left.category - right.category;
  }

  for (let index = 0; index < Math.max(left.ranks.length, right.ranks.length); index += 1) {
    const diff = (left.ranks[index] ?? 0) - (right.ranks[index] ?? 0);
    if (diff !== 0) {
      return diff;
    }
  }

  return 0;
}

function evaluateFiveCards(cards: Card[]): HandEvaluation {
  const sorted = [...cards].sort((a, b) => b.rank - a.rank);
  const groups = groupByRank(sorted);
  const flush = cards.every((card) => card.suit === cards[0].suit);
  const straightHigh = getStraightHigh(sorted.map((card) => card.rank));

  if (flush && straightHigh) {
    return {
      category: straightHigh === 14 ? 9 : 8,
      handName: straightHigh === 14 ? HAND_NAMES[9] : HAND_NAMES[8],
      ranks: [straightHigh],
      bestFive: sortStraight(cards, straightHigh),
    };
  }

  if (groups[0].count === 4) {
    const kicker = groups.find((group) => group.count === 1)!;
    return {
      category: 7,
      handName: HAND_NAMES[7],
      ranks: [groups[0].rank, kicker.rank],
      bestFive: sortByRankOrder(cards, [groups[0].rank, kicker.rank]),
    };
  }

  if (groups[0].count === 3 && groups[1]?.count === 2) {
    return {
      category: 6,
      handName: HAND_NAMES[6],
      ranks: [groups[0].rank, groups[1].rank],
      bestFive: sortByRankOrder(cards, [groups[0].rank, groups[1].rank]),
    };
  }

  if (flush) {
    return {
      category: 5,
      handName: HAND_NAMES[5],
      ranks: sorted.map((card) => card.rank),
      bestFive: sorted,
    };
  }

  if (straightHigh) {
    return {
      category: 4,
      handName: HAND_NAMES[4],
      ranks: [straightHigh],
      bestFive: sortStraight(cards, straightHigh),
    };
  }

  if (groups[0].count === 3) {
    const kickers = groups.filter((group) => group.count === 1).map((group) => group.rank);
    return {
      category: 3,
      handName: HAND_NAMES[3],
      ranks: [groups[0].rank, ...kickers],
      bestFive: sortByRankOrder(cards, [groups[0].rank, ...kickers]),
    };
  }

  if (groups[0].count === 2 && groups[1]?.count === 2) {
    const pairRanks = groups.filter((group) => group.count === 2).map((group) => group.rank);
    const kicker = groups.find((group) => group.count === 1)!;
    return {
      category: 2,
      handName: HAND_NAMES[2],
      ranks: [...pairRanks, kicker.rank],
      bestFive: sortByRankOrder(cards, [...pairRanks, kicker.rank]),
    };
  }

  if (groups[0].count === 2) {
    const kickers = groups.filter((group) => group.count === 1).map((group) => group.rank);
    return {
      category: 1,
      handName: HAND_NAMES[1],
      ranks: [groups[0].rank, ...kickers],
      bestFive: sortByRankOrder(cards, [groups[0].rank, ...kickers]),
    };
  }

  return {
    category: 0,
    handName: HAND_NAMES[0],
    ranks: sorted.map((card) => card.rank),
    bestFive: sorted,
  };
}

function groupByRank(cards: Card[]) {
  const groups = new Map<number, Card[]>();
  for (const card of cards) {
    groups.set(card.rank, [...(groups.get(card.rank) ?? []), card]);
  }

  return [...groups.entries()]
    .map(([rank, cardsOfRank]) => ({ rank, count: cardsOfRank.length }))
    .sort((left, right) => right.count - left.count || right.rank - left.rank);
}

function getStraightHigh(ranks: number[]): number | null {
  const uniqueRanks = [...new Set(ranks)].sort((a, b) => b - a);
  if (uniqueRanks.includes(14)) {
    uniqueRanks.push(1);
  }

  let run = 1;
  for (let index = 1; index < uniqueRanks.length; index += 1) {
    if (uniqueRanks[index - 1] - 1 === uniqueRanks[index]) {
      run += 1;
      if (run === 5) {
        return uniqueRanks[index - 4];
      }
    } else {
      run = 1;
    }
  }

  return null;
}

function sortByRankOrder(cards: Card[], rankOrder: number[]): Card[] {
  return [...cards].sort((left, right) => rankOrder.indexOf(left.rank) - rankOrder.indexOf(right.rank) || right.rank - left.rank);
}

function sortStraight(cards: Card[], straightHigh: number) {
  const adjusted = [...cards].sort((left, right) => normalizeStraightRank(right.rank, straightHigh) - normalizeStraightRank(left.rank, straightHigh));
  const result: Card[] = [];
  const seen = new Set<number>();

  for (const card of adjusted) {
    const rank = normalizeStraightRank(card.rank, straightHigh);
    if (!seen.has(rank)) {
      seen.add(rank);
      result.push(card);
    }
    if (result.length === 5) {
      break;
    }
  }

  return result;
}

function normalizeStraightRank(rank: number, straightHigh: number) {
  if (straightHigh === 5 && rank === 14) {
    return 1;
  }
  return rank;
}

function* choose<T>(items: T[], size: number, start = 0, prefix: T[] = []): Generator<T[]> {
  if (prefix.length === size) {
    yield prefix;
    return;
  }

  for (let index = start; index <= items.length - (size - prefix.length); index += 1) {
    yield* choose(items, size, index + 1, [...prefix, items[index]]);
  }
}

