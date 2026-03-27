import { CardView } from "./CardView";

export function PlayerHand({ cards }: { cards: string[] }) {
  return (
    <div className="flex items-center justify-center gap-3">
      {cards.map((card, index) => (
        <CardView key={`${card}-${index}`} code={card} />
      ))}
    </div>
  );
}

