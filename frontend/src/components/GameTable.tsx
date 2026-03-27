import type { ActionKind, GameState } from "../types";
import { ActionPanel } from "./ActionPanel";
import { CommunityCards } from "./CommunityCards";
import { GamePhaseDisplay } from "./GamePhaseDisplay";
import { PlayerHand } from "./PlayerHand";
import { PlayerSeats } from "./PlayerSeats";
import { PotDisplay } from "./PotDisplay";
import { ResultsModal } from "./ResultsModal";

interface GameTableProps {
  state: GameState;
  actionBusy: boolean;
  raiseValue: number;
  onRaiseValueChange: (value: number) => void;
  onAction: (action: ActionKind, amount?: number) => Promise<void>;
  onStartGame: () => Promise<void>;
}

export function GameTable({ state, actionBusy, raiseValue, onRaiseValueChange, onAction, onStartGame }: GameTableProps) {
  const you = state.players.find((player) => player.id === state.playerId);

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,#235b4f_0%,#0d1f1a_45%,#04070b_100%)] px-4 py-4 text-white md:px-8">
      <div className="mx-auto flex max-w-7xl flex-col gap-4">
        <header className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-white/10 bg-black/25 px-5 py-4">
          <div>
            <div className="text-xs uppercase tracking-[0.25em] text-white/50">Room</div>
            <div className="text-2xl font-semibold">{state.roomCode}</div>
          </div>
          <GamePhaseDisplay message={state.message} phase={state.phase} />
          <PotDisplay currentBet={state.currentBet} pot={state.pot} />
        </header>

        <div className="relative min-h-[620px] overflow-hidden rounded-[2.5rem] border border-white/10 bg-black/20 p-6 shadow-table">
          <div className="absolute inset-[9%] rounded-[50%] border border-emerald-200/10 bg-[radial-gradient(circle_at_top,#1a5647_0%,#0e2c24_45%,#081612_100%)] shadow-inner shadow-black/60" />
          <div className="relative flex h-full flex-col items-center justify-center gap-6">
            <CommunityCards cards={state.communityCards} />
            <ResultsModal results={state.showdown} />
            <div className="rounded-2xl border border-white/10 bg-black/30 px-4 py-3 text-sm text-white/70">{you ? `Your stack ${you.stack}` : "Watching table"}</div>
          </div>
          <PlayerSeats players={state.players} yourPlayerId={state.playerId} />
        </div>

        <section className="grid gap-4 lg:grid-cols-[1fr_1.2fr]">
          <div className="rounded-3xl border border-white/10 bg-black/25 p-4">
            <div className="mb-3 text-xs uppercase tracking-[0.25em] text-white/50">Your hand</div>
            {you ? <PlayerHand cards={you.cards} /> : <div className="text-sm text-white/60">Join a seat to see hole cards.</div>}
            {state.phase === "waiting" ? (
              <button className="mt-5 w-full rounded-2xl bg-amber-300 px-4 py-3 font-semibold text-slate-950 transition hover:bg-amber-200 disabled:opacity-50" disabled={!state.canStart || actionBusy} type="button" onClick={() => void onStartGame()}>
                Start game
              </button>
            ) : null}
          </div>
          <ActionPanel
            availableActions={state.availableActions}
            busy={actionBusy}
            maxRaise={(you?.stack ?? 0) + state.currentBet}
            minCall={state.minCall}
            minRaise={Math.max(state.minRaise, state.currentBet + state.bigBlind)}
            raiseValue={raiseValue}
            onAction={(action, amount) => void onAction(action, amount)}
            onRaiseValueChange={onRaiseValueChange}
          />
        </section>
      </div>
    </div>
  );
}

