interface BetSliderProps {
  disabled: boolean;
  min: number;
  max: number;
  value: number;
  onChange: (value: number) => void;
}

export function BetSlider({ disabled, min, max, value, onChange }: BetSliderProps) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-sm text-white/70">
        <span>Raise target</span>
        <span>{value}</span>
      </div>
      <input className="w-full accent-amber-300" disabled={disabled} max={Math.max(min, max)} min={min} step={1} type="range" value={Math.min(value, Math.max(min, max))} onChange={(event) => onChange(Number(event.target.value))} />
    </div>
  );
}

