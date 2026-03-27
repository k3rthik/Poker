interface CardViewProps {
  code: string;
  concealed?: boolean;
}

export function CardView({ code, concealed = false }: CardViewProps) {
  if (concealed || code === "XX") {
    return <div className="flex h-20 w-14 items-center justify-center rounded-xl border border-white/10 bg-slate-900 text-xs font-semibold text-white/40 shadow-lg shadow-black/30">Poker</div>;
  }

  const suit = code.slice(-1);
  const rank = code.slice(0, -1);
  const isRed = suit === "H" || suit === "D";

  return (
    <div className="flex h-20 w-14 flex-col justify-between rounded-xl border border-white/10 bg-white px-2 py-1 text-slate-950 shadow-lg shadow-black/30">
      <span className={`text-sm font-bold ${isRed ? "text-rose-600" : "text-slate-900"}`}>{rank}</span>
      <span className={`self-end text-lg ${isRed ? "text-rose-600" : "text-slate-900"}`}>{toSuitGlyph(suit)}</span>
    </div>
  );
}

function toSuitGlyph(suit: string) {
  return { S: "♠", H: "♥", D: "♦", C: "♣" }[suit] ?? "?";
}

