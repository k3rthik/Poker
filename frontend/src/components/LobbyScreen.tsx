import { useState } from "react";

interface LobbyScreenProps {
  busy: boolean;
  error: string | null;
  onCreateRoom: (playerName: string) => Promise<void>;
  onJoinRoom: (roomCode: string, playerName: string) => Promise<void>;
}

export function LobbyScreen({ busy, error, onCreateRoom, onJoinRoom }: LobbyScreenProps) {
  const [playerName, setPlayerName] = useState("");
  const [roomCode, setRoomCode] = useState("");

  return (
    <div className="mx-auto flex min-h-screen max-w-5xl items-center justify-center px-6 py-10">
      <div className="grid w-full gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <section className="rounded-[2rem] border border-white/10 bg-white/5 p-8 shadow-table backdrop-blur">
          <div className="text-xs uppercase tracking-[0.3em] text-emerald-100/60">Minimalist Multiplayer Poker</div>
          <h1 className="mt-4 max-w-xl text-4xl font-semibold text-white">Fast Texas Hold&apos;em rooms for friends, with clean real-time play.</h1>
          <p className="mt-4 max-w-2xl text-base leading-7 text-white/70">Create a room, share the code, and play across countries with the same live state on every screen.</p>
          <div className="mt-8 grid gap-3 text-sm text-white/60 sm:grid-cols-3">
            <div className="rounded-2xl border border-white/10 bg-black/20 p-4">2 to 10 players</div>
            <div className="rounded-2xl border border-white/10 bg-black/20 p-4">Socket.io sync</div>
            <div className="rounded-2xl border border-white/10 bg-black/20 p-4">Reconnect support</div>
          </div>
        </section>
        <section className="rounded-[2rem] border border-white/10 bg-black/30 p-6 shadow-table backdrop-blur">
          <label className="mb-2 block text-sm text-white/70">Player name</label>
          <input className="mb-4 w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none placeholder:text-white/30" maxLength={20} placeholder="Karthik" value={playerName} onChange={(event) => setPlayerName(event.target.value)} />
          <button className="mb-6 w-full rounded-2xl bg-emerald-400 px-4 py-3 font-semibold text-slate-950 transition hover:bg-emerald-300 disabled:opacity-50" disabled={busy || playerName.trim().length < 2} type="button" onClick={() => void onCreateRoom(playerName.trim())}>
            Create room
          </button>
          <label className="mb-2 block text-sm text-white/70">Join with room code</label>
          <input className="mb-4 w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-white uppercase outline-none placeholder:text-white/30" placeholder="POKER42" value={roomCode} onChange={(event) => setRoomCode(event.target.value.toUpperCase())} />
          <button className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 font-semibold text-white transition hover:bg-white/10 disabled:opacity-50" disabled={busy || playerName.trim().length < 2 || roomCode.trim().length < 4} type="button" onClick={() => void onJoinRoom(roomCode.trim(), playerName.trim())}>
            Join room
          </button>
          {error ? <div className="mt-4 rounded-2xl border border-rose-400/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">{error}</div> : null}
        </section>
      </div>
    </div>
  );
}

