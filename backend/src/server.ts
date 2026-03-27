import cors from "cors";
import express from "express";
import { createServer } from "node:http";
import { Server } from "socket.io";
import { PokerGameManager } from "./game.js";
import type { ActionKind } from "./types.js";

export function buildServer() {
  const app = express();
  const httpServer = createServer(app);
  const manager = new PokerGameManager();
  const io = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_ORIGIN?.split(",") ?? ["http://localhost:5173"],
      credentials: true,
    },
  });

  app.use(cors());
  app.use(express.json());

  app.get("/health", (_request, response) => {
    response.json({ ok: true });
  });

  io.on("connection", (socket) => {
    socket.on("create_room", ({ playerName }, callback) => {
      try {
        const payload = manager.createRoom(playerName, socket.id);
        socket.data.playerId = payload.playerId;
        socket.join(payload.roomCode);
        callback({ ok: true, ...payload, state: manager.getState(payload.roomCode, payload.playerId) });
      } catch (error) {
        callback({ ok: false, error: asMessage(error) });
      }
    });

    socket.on("join_room", ({ roomCode, playerName, playerId }, callback) => {
      try {
        const payload = manager.joinRoom(roomCode, playerName, socket.id, playerId);
        socket.data.playerId = payload.playerId;
        socket.join(payload.roomCode);
        callback({ ok: true, ...payload, state: manager.getState(payload.roomCode, payload.playerId) });
        broadcastRoom(io, manager, payload.roomCode);
      } catch (error) {
        callback({ ok: false, error: asMessage(error) });
      }
    });

    socket.on("start_game", ({ roomCode }, callback) => {
      try {
        manager.startGame(roomCode);
        callback({ ok: true });
        broadcastRoom(io, manager, roomCode);
      } catch (error) {
        callback({ ok: false, error: asMessage(error) });
      }
    });

    socket.on(
      "post_action",
      (
        { roomCode, playerId, action, amount }: { roomCode: string; playerId: string; action: ActionKind; amount?: number },
        callback,
      ) => {
        try {
          manager.postAction(roomCode, playerId, action, amount);
          callback({ ok: true });
          broadcastRoom(io, manager, roomCode);
        } catch (error) {
          callback({ ok: false, error: asMessage(error) });
        }
      },
    );

    socket.on("request_state", ({ roomCode, playerId }, callback) => {
      try {
        callback({ ok: true, state: manager.getState(roomCode, playerId) });
      } catch (error) {
        callback({ ok: false, error: asMessage(error) });
      }
    });

    socket.on("disconnect", () => {
      manager.disconnect(socket.id);
    });
  });

  return { app, httpServer };
}

function broadcastRoom(io: Server, manager: PokerGameManager, roomCode: string) {
  for (const { socketId, state } of manager.getSocketsAndStates(roomCode)) {
    io.to(socketId).emit("game_state", state);
  }
}

function asMessage(error: unknown) {
  return error instanceof Error ? error.message : "Unknown error";
}

