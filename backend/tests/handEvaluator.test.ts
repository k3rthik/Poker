import test from "node:test";
import assert from "node:assert/strict";
import { evaluateSevenCards } from "../src/handEvaluator.js";
import type { Card, Suit } from "../src/types.js";

function card(rank: number, suit: Suit): Card {
  const labels: Record<number, string> = { 11: "J", 12: "Q", 13: "K", 14: "A" };
  return {
    rank,
    suit,
    code: `${labels[rank] ?? rank}${suit}`,
  };
}

test("detects a royal flush", () => {
  const hand = evaluateSevenCards([
    card(14, "S"),
    card(13, "S"),
    card(12, "S"),
    card(11, "S"),
    card(10, "S"),
    card(2, "D"),
    card(3, "C"),
  ]);

  assert.equal(hand.handName, "Royal Flush");
});

test("prefers full house over a flush", () => {
  const hand = evaluateSevenCards([
    card(14, "H"),
    card(14, "D"),
    card(14, "S"),
    card(9, "H"),
    card(9, "D"),
    card(4, "H"),
    card(2, "H"),
  ]);

  assert.equal(hand.handName, "Full House");
  assert.deepEqual(hand.ranks, [14, 9]);
});

test("handles wheel straights correctly", () => {
  const hand = evaluateSevenCards([
    card(14, "H"),
    card(2, "D"),
    card(3, "S"),
    card(4, "C"),
    card(5, "H"),
    card(9, "D"),
    card(11, "S"),
  ]);

  assert.equal(hand.handName, "Straight");
  assert.equal(hand.ranks[0], 5);
});

test("includes kickers for one-pair hands", () => {
  const hand = evaluateSevenCards([
    card(13, "H"),
    card(13, "D"),
    card(14, "S"),
    card(10, "C"),
    card(7, "H"),
    card(4, "D"),
    card(2, "S"),
  ]);

  assert.equal(hand.handName, "One Pair");
  assert.deepEqual(hand.ranks, [13, 14, 10, 7]);
});

