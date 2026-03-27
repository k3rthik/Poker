import type { GamePhase } from "../types";

export function GamePhaseDisplay({ phase, message }: { phase: GamePhase; message?: string }) {
  const label = {
    waiting: "Waiting",
    preflop: "Pre-flop",
    flop: "Flop",
    turn: "Turn",
    river: "River",
    showdown: "Showdown",
  }[phase];

  return (
    <div className="text-center">
      <div className="text-xs uppercase tracking-[0.3em] text-white/50">Phase</div>
      <div className="text-xl font-semibold text-white">{label}</div>
      {message ? <div className="mt-1 text-sm text-white/70">{message}</div> : null}
    </div>
  );
}

