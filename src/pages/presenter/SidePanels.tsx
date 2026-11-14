/** Painéis laterais da Central: equipes, miniatura do monitor e anotações privadas. */
import { useEffect, useState } from "react";
import { clockLabel, CRIT_T, metrics, metricsAtPause } from "../../../shared/engine";
import { getScenario } from "../../../shared/scenarios";
import { LETTERS } from "../../../shared/types";
import type { MetricKey } from "../../../shared/types";
import type { PresenterView } from "../../../shared/views";
import { FactoryScene } from "../../components/FactoryScene";
import type { PresenterController } from "../../lib/controller";
import { fmt, LETTER_STYLE, METRIC_META, metricText } from "../../lib/format";
import { snapshot } from "../../lib/sim";
import { load, notesKey, save } from "../../lib/storage";
import type { Run } from "./common";
import { TeamTable } from "./Lobby";

export function TeamsPanel({ ctrl, v, run }: { ctrl: PresenterController; v: PresenterView; run: Run }) {
  const rehearsal = ctrl.kind === "rehearsal";
  const ph = v.phase;
  const votes = v.votedCount;
  const total = v.teams.length;
  const pct = total ? (votes / total) * 100 : 0;
  const [manage, setManage] = useState(false);
  return (
    <section aria-label="Equipes" className="flex min-h-0 grow flex-col gap-2.5 rounded-xl border border-line bg-panel p-3.5">
      <div className="flex items-center justify-between">
        <span className="text-[11px] uppercase tracking-[.08em] text-muted">Equipes</span>
        <span className="mono text-xs" style={{ color: votes === total && total > 0 ? "#4ADE80" : "#94A3B8" }}>
          {votes}/{total} votos
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded bg-bg">
        <div className="bar h-1.5 bg-info" style={{ width: `${pct}%` }} />
      </div>
      <div className="scroll flex min-h-[76px] shrink flex-col gap-2 overflow-y-auto">
        {v.teams.map((t) => {
          let vLabel = "Aguardando rodada";
          let vColor = "#64748B";
          if (ph === "VOTING_OPEN") {
            vLabel = t.voted ? "Voto recebido" : "Votando…";
            vColor = t.voted ? "#4ADE80" : "#FCD34D";
          } else if (v.privateVotes) {
            const l = v.privateVotes[t.id];
            vLabel = l ? `Votou ${l}` : "Sem voto";
            vColor = l ? "#C4B5FD" : "#F87171";
          }
          return (
            <div key={t.id} className="flex flex-col gap-1.5 rounded-[10px] border border-line-2 bg-panel-2 px-3 py-2.5">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full" style={{ background: t.online ? "#22C55E" : "#64748B" }} aria-hidden="true" />
                <span className="grow text-sm font-semibold">{t.name}</span>
                <span className="mono text-[13px] text-ink-2">{t.total} pts</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-muted">{t.fake ? "Equipe simulada" : t.online ? `Conectada${ctrl.latency != null ? "" : ""}` : "Desconectada"}</span>
                <span className="font-semibold" style={{ color: vColor }}>
                  {vLabel}
                </span>
              </div>
              {rehearsal && ph === "VOTING_OPEN" && !t.voted && (
                <div className="flex gap-1.5" role="group" aria-label={`Registrar voto simulado de ${t.name}`}>
                  {LETTERS.map((l) => (
                    <button
                      key={l}
                      onClick={() => run({ type: "fakeVote", teamId: t.id, letter: l })}
                      className="h-8 grow rounded-md border text-xs font-bold"
                      style={{ background: LETTER_STYLE[l].bg, color: LETTER_STYLE[l].ink, borderColor: LETTER_STYLE[l].border }}
                    >
                      {l}
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
      {rehearsal && ph === "VOTING_OPEN" && (
        <button onClick={() => run({ type: "autoFakeVotes" })} className="h-10 rounded-lg border border-info bg-[#172554] text-[13px] font-semibold text-[#BFDBFE]">
          Gerar votos simulados
        </button>
      )}
      {!rehearsal && (
        <button onClick={() => setManage((m) => !m)} className="self-start border-none bg-transparent p-0 text-xs text-[#93C5FD] underline">
          {manage ? "Fechar gerenciamento" : "Gerenciar equipes (trocar celular, remover)"}
        </button>
      )}
      {manage && <TeamTable ctrl={ctrl} v={v} run={run} />}
      <div className="text-[11px] leading-snug text-dim">
        {rehearsal ? "Modo ensaio: sem celulares. Votos e equipes são simulados." : "Modo apresentação: votos chegam dos celulares em tempo real e ficam ocultos até o encerramento."}
      </div>
    </section>
  );
}

export function MiniMonitor({ v, snap, run }: { v: PresenterView; snap: ReturnType<typeof snapshot>; run: Run }) {
  const sc = getScenario(v.scenario);
  const keys: MetricKey[] = [...sc.alertMetrics.slice(0, 3), "eff"].filter((k, i, a) => a.indexOf(k) === i).slice(0, 4) as MetricKey[];
  if (keys.length < 4) keys.push("rate");
  const pause = metricsAtPause(v.scenario);
  const start = metrics(v.scenario, 0, 0);
  const progress = snap.ready ? 0 : v.sim.stage === "post" ? 100 : Math.min(100, (snap.t / CRIT_T) * 100);
  const pColor = progress >= 100 ? "#EF4444" : snap.t > 25 ? "#F59E0B" : "#22C55E";
  return (
    <section aria-label="Monitor da fábrica" className="flex flex-col gap-2.5 rounded-xl border border-line bg-panel px-4 py-3.5">
      <div className="flex items-center justify-between">
        <span className="text-[11px] uppercase tracking-[.08em] text-muted">Monitor da fábrica · {clockLabel(snap.t)}</span>
      </div>
      <div className="overflow-hidden rounded-lg border border-line-2">
        <FactoryScene
          scenario={v.scenario}
          sev={snap.sev}
          t={snap.t}
          ctx={snap.ctx}
          states={snap.states}
          m={snap.m}
          running={snap.running}
          ready={snap.ready}
          highlight={["CRITICAL_PAUSED", "VOTING_OPEN", "VOTING_CLOSED"].includes(v.phase)}
          height={190}
        />
      </div>
      <div className="grid grid-cols-2 gap-2">
        {keys.map((k) => {
          const val = snap.m[k];
          const meta = METRIC_META[k];
          const range = pause[k] - start[k];
          const frac = range === 0 ? 0 : (val - start[k]) / range;
          const color = frac > 0.85 ? "#F87171" : frac > 0.3 ? "#FBBF24" : "#F8FAFC";
          return (
            <div key={k} className="rounded-lg border bg-panel-2 px-3 py-2.5" style={{ borderColor: frac > 0.85 ? "#7F1D1D" : "#1E2B44" }}>
              <div className="text-[11px] text-muted">{meta.label}</div>
              <div className="mono text-xl font-bold" style={{ color }}>
                {metricText(k, val)}
              </div>
            </div>
          );
        })}
      </div>
      <div>
        <div className="mb-1 flex justify-between text-[11px] text-muted">
          <span>Evolução do cenário</span>
          <span className="mono">{snap.ready ? "aguardando início" : v.sim.stage === "post" ? `recuperação ${Math.round((snap.rt / 40) * 100)}%` : progress >= 100 ? "limite atingido" : `${fmt(progress)}%`}</span>
        </div>
        <div className="relative h-2 overflow-hidden rounded-md bg-bg">
          <div className="bar h-2" style={{ width: `${progress}%`, background: pColor }} />
        </div>
        <div className="mt-1 flex justify-between text-[10px] text-dim">
          <span>normal</span>
          <span>anomalia</span>
          <span>limite crítico</span>
        </div>
      </div>
      <div className="flex items-center gap-2 text-xs text-muted">
        <label htmlFor="velocidade">Velocidade</label>
        <select
          id="velocidade"
          value={v.sim.speed}
          onChange={(e) => run({ type: "setSpeed", speed: e.target.value as "lenta" | "normal" | "rapida" | "turbo" })}
          className="rounded-md border border-line-3 bg-bg px-2 py-1 text-xs text-ink"
        >
          <option value="lenta">Lenta</option>
          <option value="normal">Normal</option>
          <option value="rapida">Rápida</option>
          <option value="turbo">Acelerada ×3</option>
        </select>
      </div>
    </section>
  );
}

export function Notes({ code, scenario }: { code: string; scenario: number }) {
  const key = notesKey(code, scenario);
  const [text, setText] = useState(() => load(key) ?? getScenario(scenario).defaultNote);
  useEffect(() => setText(load(key) ?? getScenario(scenario).defaultNote), [key, scenario]);
  return (
    <section aria-label="Anotações privadas" className="flex min-h-[140px] grow flex-col gap-2 rounded-xl border border-line bg-panel px-4 py-3.5">
      <label htmlFor="notas" className="text-[11px] uppercase tracking-[.08em] text-muted">
        Anotações privadas · cenário {scenario + 1} <span className="normal-case tracking-normal text-dim">(salvas só neste navegador)</span>
      </label>
      <textarea
        id="notas"
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          save(key, e.target.value);
        }}
        className="grow resize-none rounded-lg border border-line-3 bg-bg p-3 text-sm leading-normal text-[#E2E8F0]"
      />
    </section>
  );
}
