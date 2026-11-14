/**
 * Controles da apresentação. A lista de ações (e qual é a próxima recomendada) fica em
 * `presenterControls`, usada pela barra da Central e pelo controle remoto no celular.
 */
import { CRIT_T } from "../../../shared/engine";
import type { Command } from "../../../shared/room";
import { getScenario } from "../../../shared/scenarios";
import type { Phase } from "../../../shared/types";
import type { PresenterView } from "../../../shared/views";
import { nextHint } from "../../lib/phases";
import type { snapshot } from "../../lib/sim";
import type { Run } from "./common";

export type Ctl = { key: string; label: string; desc: string; cmd: Command; off: boolean; tone?: "primary" | "go" | "danger"; expect?: Phase; confirm?: string };

/** Ações válidas na etapa atual (já filtradas) e a chave da próxima ação recomendada. */
export function presenterControls(v: PresenterView, snap: ReturnType<typeof snapshot>, last: boolean, remaining: number[]): { controls: Ctl[]; recKey: string | null } {
  const ph = v.phase;
  const manual = v.sim.manualPause;
  const votedCount = v.votedCount;
  const teamsTotal = v.teams.length;
  const nextScn = remaining.find((i) => i > v.scenario) ?? remaining[0] ?? 0;
  const all: Ctl[] = [
    { key: "start", label: "▶ Iniciar simulação", desc: "Fábrica começa a operar", cmd: { type: "start" }, off: ph !== "READY", tone: "primary", expect: "READY" },
    { key: "pause", label: "❚❚ Pausar", desc: "Congela fábrica e telão", cmd: { type: "pause" }, off: !(["RUNNING", "WARNING", "RESUMING"].includes(ph) && !manual) },
    { key: "resume", label: "Retomar simulação", desc: "Continua de onde parou", cmd: { type: "resume" }, off: !manual },
    { key: "restart", label: "↺ Reiniciar cenário", desc: "Volta ao estado inicial", cmd: { type: "restartScenario" }, off: ph === "READY" || ph === "LOBBY" || ph === "SESSION_COMPLETED", confirm: "Reiniciar este cenário? Votos e pontos desta rodada serão descartados." },
    { key: "open", label: "Abrir votação", desc: "Libera alternativas nos celulares", cmd: { type: "openVoting" }, off: ph !== "CRITICAL_PAUSED", tone: "primary", expect: "CRITICAL_PAUSED" },
    {
      key: "close",
      label: "Encerrar votação",
      desc: `Trava os votos (${votedCount}/${teamsTotal})`,
      cmd: { type: "closeVoting" },
      off: ph !== "VOTING_OPEN",
      tone: "primary",
      expect: "VOTING_OPEN",
      ...(votedCount < teamsTotal ? { confirm: `Apenas ${votedCount} de ${teamsTotal} equipes votaram. Equipes sem voto ficam com 0 ponto nesta rodada. Encerrar mesmo assim?` } : {}),
    },
    { key: "reveal", label: "Revelar decisões", desc: "Telão mostra votos das equipes", cmd: { type: "reveal" }, off: ph !== "VOTING_CLOSED", tone: "primary", expect: "VOTING_CLOSED" },
    { key: "cons", label: "Mostrar consequências", desc: "Telão mostra efeitos e pontos", cmd: { type: "showConsequences" }, off: ph !== "RESULTS", tone: "primary", expect: "RESULTS" },
    { key: "explain", label: "Exibir explicação", desc: "Aprendizado no telão; a fábrica se recupera", cmd: { type: "showExplanation" }, off: ph !== "CONSEQUENCES", tone: "primary", expect: "CONSEQUENCES" },
    { key: "score", label: "Mostrar placar", desc: "Telão mostra o placar da rodada", cmd: { type: "completeScenario" }, off: ph !== "EXPLANATION", tone: "primary", expect: "EXPLANATION" },
    {
      key: "next",
      label: last ? "Finalizar e ranking" : "Próxima simulação →",
      desc: last ? "Abre o encerramento" : `Cenário ${nextScn + 1} · ${getScenario(nextScn).short}`,
      cmd: { type: "next" },
      off: !["EXPLANATION", "RESUMING", "SCENARIO_COMPLETED"].includes(ph),
      tone: "go",
      expect: ph,
    },
    { key: "skip", label: "⏩ Avançar ao crítico", desc: "Pula para perto do limite", cmd: { type: "skipToCritical" }, off: !(ph === "READY" || ((ph === "RUNNING" || ph === "WARNING") && snap.t < CRIT_T - 6)) },
  ];
  const recommended: Record<Phase, string | null> = {
    LOBBY: null,
    READY: "start",
    RUNNING: manual ? "resume" : null,
    WARNING: manual ? "resume" : null,
    CRITICAL_PAUSED: "open",
    VOTING_OPEN: votedCount >= teamsTotal && teamsTotal > 0 ? "close" : null,
    VOTING_CLOSED: "reveal",
    RESULTS: "cons",
    CONSEQUENCES: "explain",
    EXPLANATION: "score",
    RESUMING: manual ? "resume" : "next",
    SCENARIO_COMPLETED: "next",
    SESSION_COMPLETED: null,
  };
  return { controls: all.filter((c) => !c.off), recKey: recommended[ph] };
}

/** Executa uma ação, pedindo confirmação quando ela descarta dados. */
export async function execControl(c: Ctl, run: Run): Promise<void> {
  if (c.confirm && !confirm(c.confirm)) return;
  await run(c.cmd, c.expect);
}

/** Cores de cada botão conforme o tom e se é a próxima ação recomendada. */
export function controlStyle(c: Ctl, isRec: boolean) {
  const prim = c.tone === "primary";
  const go = c.tone === "go";
  return {
    button: {
      background: go ? "#22C55E" : prim ? "#1D4ED8" : "#1C2940",
      borderColor: isRec ? "#FDE68A" : go ? "#22C55E" : prim ? "#3B82F6" : "#33466A",
      color: go ? "#052E16" : "#F8FAFC",
      boxShadow: isRec ? "0 0 0 3px rgba(253,230,138,.35)" : "none",
    },
    desc: { color: go ? "#14532D" : prim ? "#BFDBFE" : "#94A3B8" },
  };
}

export function ControlBar({ v, run, snap, last, remaining }: { v: PresenterView; run: Run; snap: ReturnType<typeof snapshot>; last: boolean; remaining: number[] }) {
  const { controls, recKey } = presenterControls(v, snap, last, remaining);
  return (
    // sticky: em notebook/tablet (página com rolagem) a próxima ação continua sempre à vista
    <section
      aria-label="Controles da apresentação"
      className="z-20 box-border flex shrink-0 sm:sticky sm:bottom-0 flex-col gap-2.5 rounded-xl border border-line bg-panel px-4 py-3 shadow-[0_-8px_24px_rgba(7,12,23,.85)]"
    >
      <div className="flex flex-wrap items-center gap-3 text-[13px]">
        <span className="text-[11px] uppercase tracking-[.08em] text-muted">Próxima ação recomendada</span>
        <span className="rounded-md bg-[#172554] px-2 py-1 font-semibold text-ink" aria-live="polite">
          ➜ {nextHint(v.phase, v.sim.manualPause, last)}
        </span>
      </div>
      <div className="flex flex-wrap gap-2">
        {controls.map((c) => {
          const isRec = c.key === recKey;
          const st = controlStyle(c, isRec);
          return (
            <button
              key={c.key}
              onClick={() => void execControl(c, run)}
              className="relative flex min-h-[54px] min-w-[190px] flex-col items-start justify-center gap-[3px] rounded-[10px] border-[1.5px] px-3 py-1.5 text-left 2xl:min-h-[64px] 2xl:py-2"
              style={st.button}
            >
              {isRec && <span className="absolute -top-2.5 right-2 rounded bg-[#FDE68A] px-1.5 text-[9px] font-bold tracking-[.08em] text-[#1A1405]">PRÓXIMO</span>}
              <span className="text-[13px] font-bold leading-tight 2xl:text-sm">{c.label}</span>
              <span className="text-[11px] leading-snug" style={st.desc}>
                {c.desc}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
