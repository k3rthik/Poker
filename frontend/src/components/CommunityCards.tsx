import { CardView } from "./CardView";

export function CommunityCards({ cards }: { cards: string[] }) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      {Array.from({ length: 5 }).map((_, index) => (
        <CardView key={`${cards[index] ?? "empty"}-${index}`} code={cards[index] ?? "XX"} concealed={!cards[index]} />
      ))}
    </div>
  );
}

