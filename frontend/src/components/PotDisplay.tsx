export function PotDisplay({ pot, currentBet }: { pot: number; currentBet: number }) {
  return (
    <div className="rounded-full border border-amber-200/20 bg-black/30 px-5 py-3 text-center shadow-inner shadow-black/50">
      <div className="text-xs uppercase tracking-[0.25em] text-amber-100/60">Pot</div>
      <div className="text-2xl font-semibold text-amber-50">{pot}</div>
      <div className="text-xs text-white/50">Current bet {currentBet}</div>
    </div>
  );
}

