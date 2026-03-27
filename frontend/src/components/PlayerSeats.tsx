import type { PlayerView } from "../types";

const positions = [
  "bottom-4 left-1/2 -translate-x-1/2",
  "bottom-12 left-[12%]",
  "top-1/2 left-4 -translate-y-1/2",
  "top-16 left-[14%]",
  "top-4 left-1/2 -translate-x-1/2",
  "top-16 right-[14%]",
  "top-1/2 right-4 -translate-y-1/2",
  "bottom-12 right-[12%]",
  "bottom-24 left-[24%]",
  "bottom-24 right-[24%]",
];

export function PlayerSeats({ players, yourPlayerId }: { players: PlayerView[]; yourPlayerId: string | null }) {
  return (
    <>
      {players.map((player) => (
        <div
          key={player.id}
          className={`absolute ${positions[player.seatIndex] ?? positions[0]} w-36 rounded-2xl border px-3 py-2 backdrop-blur ${
            player.isTurn ? "border-emerald-300 bg-emerald-500/20 shadow-lg shadow-emerald-900/40" : "border-white/10 bg-black/30"
          } ${player.status === "folded" ? "opacity-50" : ""}`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="truncate text-sm font-semibold text-white">
              {player.name}
              {player.id === yourPlayerId ? " (You)" : ""}
            </div>
            <div className="text-xs text-white/60">{player.stack}</div>
          </div>
          <div className="mt-1 text-xs text-white/60">
            {player.isDealer ? "D " : ""}
            {player.isSmallBlind ? "SB " : ""}
            {player.isBigBlind ? "BB " : ""}
            {player.connected ? "Online" : "Offline"}
          </div>
          <div className="mt-2 flex gap-1">
            {player.cards.map((card, index) => (
              <div key={`${player.id}-${index}`} className="rounded-md border border-white/10 bg-white/10 px-2 py-1 text-xs text-white/70">
                {card}
              </div>
            ))}
          </div>
          <div className="mt-2 text-xs text-white/60">{player.currentBet > 0 ? `Bet ${player.currentBet}` : player.lastAction ?? player.status}</div>
        </div>
      ))}
    </>
  );
}

