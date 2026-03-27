import type { ActionKind } from "../types";
import { BetSlider } from "./BetSlider";

interface ActionPanelProps {
  availableActions: ActionKind[];
  minRaise: number;
  maxRaise: number;
  raiseValue: number;
  minCall: number;
  busy: boolean;
  onRaiseValueChange: (value: number) => void;
  onAction: (action: ActionKind, amount?: number) => void;
}

export function ActionPanel({ availableActions, minRaise, maxRaise, raiseValue, minCall, busy, onRaiseValueChange, onAction }: ActionPanelProps) {
  const hasRaise = availableActions.includes("raise");

  return (
    <div className="rounded-3xl border border-white/10 bg-black/40 p-4 shadow-inner shadow-black/50">
      <div className="mb-3 text-sm text-white/70">{availableActions.length ? `To call: ${minCall}` : "Waiting for the action to come around"}</div>
      {hasRaise ? (
        <div className="mb-4">
          <BetSlider disabled={busy} max={maxRaise} min={minRaise} value={raiseValue} onChange={onRaiseValueChange} />
        </div>
      ) : null}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <ActionButton disabled={busy || !availableActions.includes("fold")} label="Fold" onClick={() => onAction("fold")} />
        <ActionButton disabled={busy || !availableActions.includes("check")} label="Check" onClick={() => onAction("check")} />
        <ActionButton disabled={busy || !availableActions.includes("call")} label="Call" onClick={() => onAction("call")} />
        <ActionButton disabled={busy || !availableActions.includes("raise")} label="Raise" onClick={() => onAction("raise", raiseValue)} />
        <ActionButton disabled={busy || !availableActions.includes("all-in")} label="All-in" onClick={() => onAction("all-in")} />
      </div>
    </div>
  );
}

function ActionButton({ label, disabled, onClick }: { label: string; disabled: boolean; onClick: () => void }) {
  return (
    <button className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-medium text-white transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40" disabled={disabled} type="button" onClick={onClick}>
      {label}
    </button>
  );
}

