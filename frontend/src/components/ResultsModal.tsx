import type { WinnerSummary } from "../types";

export function ResultsModal({ results }: { results?: WinnerSummary[] }) {
  if (!results?.length) {
    return null;
  }

  return (
    <div className="rounded-3xl border border-amber-300/20 bg-amber-200/10 p-4">
      <div className="text-xs uppercase tracking-[0.25em] text-amber-100/70">Showdown</div>
      <div className="mt-3 space-y-2">
        {results.map((result) => (
          <div key={result.playerId} className="rounded-2xl bg-black/20 px-3 py-2 text-sm text-white/90">
            <span className="font-semibold">{result.name}</span> won {result.amount} with {result.handName} ({result.bestFive.join(" ")})
          </div>
        ))}
      </div>
    </div>
  );
}

