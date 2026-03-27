import { useEffect, useMemo, useState } from "react";
import { GameTable } from "./components/GameTable";
import { LobbyScreen } from "./components/LobbyScreen";
import { socket } from "./socket";
import type { ActionKind, GameState } from "./types";

const STORAGE_KEY = "poker-rejoin";

interface StoredSession {
  roomCode: string;
  playerId: string;
  playerName: string;
}

interface ResponsePayload {
  ok: boolean;
  error?: string;
  roomCode: string;
  playerId: string;
  state: GameState;
}

interface ActionResponse {
  ok: boolean;
  error?: string;
}

export default function App() {
  const [state, setState] = useState<GameState | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [raiseValue, setRaiseValue] = useState(80);

  useEffect(() => {
    const stored = readStoredSession();
    if (!stored) {
      return;
    }

    socket.emit("join_room", stored, (response: ResponsePayload) => {
      if (response.ok) {
        setState(response.state);
        setRaiseValue(response.state.minRaise);
      }
    });
  }, []);

  useEffect(() => {
    const handler = (next: GameState) => {
      setState(next);
      setRaiseValue((current) => {
        const maxRaise = (next.players.find((player) => player.id === next.playerId)?.stack ?? 0) + next.currentBet;
        return Math.max(next.minRaise, Math.min(current || next.minRaise, maxRaise || next.minRaise));
      });
    };

    socket.on("game_state", handler);
    return () => {
      socket.off("game_state", handler);
    };
  }, []);

  const lobbyProps = useMemo(
    () => ({
      busy,
      error,
      onCreateRoom: async (playerName: string) => {
        setBusy(true);
        setError(null);
        socket.emit("create_room", { playerName }, (response: ResponsePayload) => {
          setBusy(false);
          if (!response.ok) {
            setError(response.error ?? "Could not create room");
            return;
          }
          storeSession({ roomCode: response.roomCode, playerId: response.playerId, playerName });
          setState(response.state);
          setRaiseValue(response.state.minRaise);
        });
      },
      onJoinRoom: async (roomCode: string, playerName: string) => {
        setBusy(true);
        setError(null);
        socket.emit("join_room", { roomCode, playerName }, (response: ResponsePayload) => {
          setBusy(false);
          if (!response.ok) {
            setError(response.error ?? "Could not join room");
            return;
          }
          storeSession({ roomCode: response.roomCode, playerId: response.playerId, playerName });
          setState(response.state);
          setRaiseValue(response.state.minRaise);
        });
      },
    }),
    [busy, error],
  );

  if (!state) {
    return <LobbyScreen {...lobbyProps} />;
  }

  return (
    <>
      <GameTable
        actionBusy={busy}
        raiseValue={raiseValue}
        state={state}
        onAction={async (action: ActionKind, amount?: number) => {
          setBusy(true);
          setError(null);
          socket.emit("post_action", { roomCode: state.roomCode, playerId: state.playerId, action, amount }, (response: ActionResponse) => {
            setBusy(false);
            if (!response.ok) {
              setError(response.error ?? "Action failed");
            }
          });
        }}
        onRaiseValueChange={setRaiseValue}
        onStartGame={async () => {
          setBusy(true);
          setError(null);
          socket.emit("start_game", { roomCode: state.roomCode }, (response: ActionResponse) => {
            setBusy(false);
            if (!response.ok) {
              setError(response.error ?? "Could not start game");
            }
          });
        }}
      />
      {error ? <div className="fixed bottom-4 left-1/2 z-20 -translate-x-1/2 rounded-2xl border border-rose-400/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">{error}</div> : null}
    </>
  );
}

function storeSession(session: StoredSession) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
}

function readStoredSession(): StoredSession | null {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as StoredSession;
  } catch {
    return null;
  }
}
