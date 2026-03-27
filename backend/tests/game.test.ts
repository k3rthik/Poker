import test from "node:test";
import assert from "node:assert/strict";
import { PokerGameManager } from "../src/game.js";

test("creates a room, joins a second player, and starts a hand", () => {
  const manager = new PokerGameManager();
  const created = manager.createRoom("Alice", "socket-a");
  const joined = manager.joinRoom(created.roomCode, "Bob", "socket-b");

  assert.ok(created.playerId);
  assert.ok(joined.playerId);

  manager.startGame(created.roomCode);
  const aliceState = manager.getState(created.roomCode, created.playerId);

  assert.equal(aliceState.phase, "preflop");
  assert.equal(aliceState.players.length, 2);
  assert.equal(aliceState.communityCards.length, 0);
  assert.equal(aliceState.players.find((player) => player.id === created.playerId)?.cards.length, 2);
  assert.equal(aliceState.pot, 60);
  assert.ok(aliceState.activeSeat !== null);
});

