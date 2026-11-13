import { useEffect, useRef, useState } from "react";
import {
  CRIT_T,
  focusLevel,
  machineStates,
  metrics,
  sevAt,
  tickForSev,
  clockLabel,
  type DecisionCtx,
  type Level,
} from "../../shared/engine";
import { simClock, type SimState } from "../../shared/room";
import { getScenario } from "../../shared/scenarios";
import type { MachineId, MachineStatus, Metrics, Phase } from "../../shared/types";

export interface SimSnapshot {
  t: number;
  rt: number;
  sev: number;
  ctx: DecisionCtx;
  m: Metrics;
  states: Record<MachineId, MachineStatus>;
  ready: boolean;
  running: boolean;
  focusValue: number;
  focusLevel: Level;
}

export interface SimSource {
  scenario: number;
  phase: Phase;
  sim: SimState;
}

export function isReadyPhase(phase: Phase): boolean {
  return phase === "LOBBY" || phase === "READY";
}

/** Calcula o retrato completo da fábrica para um instante (mesmo cálculo do servidor). */
export function snapshot(src: SimSource, now: number): SimSnapshot {
  const ready = isReadyPhase(src.phase) || src.phase === "SESSION_COMPLETED";
  const { t, rt } = simClock(src.sim, now);
  const ctx: DecisionCtx = src.sim.stage === "post" && src.sim.decision ? { decision: src.sim.decision, rt } : { decision: null, rt: 0 };
  const sev = ready ? 0 : sevAt(src.scenario, t, ctx);
  const m = metrics(src.scenario, sev, t, ctx);
  const states = machineStates(src.scenario, sev, { ...ctx, ready });
  const f = getScenario(src.scenario).focus;
  return {
    t,
    rt,
    sev,
    ctx,
    m,
    states,
    ready,
    running: src.sim.startedAt != null,
    focusValue: m[f.key],
    focusLevel: focusLevel(f, m[f.key]),
  };
}

/**
 * Relógio local sincronizado com o servidor. `offset` = serverNow − Date.now()
 * medido na última mensagem. Atualiza em `fps` quadros por segundo via
 * requestAnimationFrame e para quando a simulação está congelada.
 */
export function useNow(offset: number, active: boolean, fps = 8): number {
  const [now, setNow] = useState(() => Date.now() + offset);
  const last = useRef(0);
  useEffect(() => {
    setNow(Date.now() + offset);
    if (!active) return;
    let raf = 0;
    const loop = (ts: number) => {
      if (ts - last.current >= 1000 / fps) {
        last.current = ts;
        setNow(Date.now() + offset);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [offset, active, fps]);
  return now;
}

export interface EventItem {
  lvl: "info" | "warn" | "crit" | "ok";
  msg: string;
  time: string;
}

/** Central de alertas derivada da evolução (determinística). */
export function eventsFor(src: SimSource, snap: SimSnapshot): EventItem[] {
  if (snap.ready) return [];
  const sc = getScenario(src.scenario);
  const peak = src.sim.stage === "post" ? 1 : snap.sev;
  const evs: EventItem[] = [];
  for (const [at, lvl, msg] of sc.events) {
    if (at <= peak + 0.001) evs.push({ lvl, msg, time: clockLabel(tickForSev(at), false) });
  }
  if (src.sim.stage === "post") {
    const time = clockLabel(snap.t, false);
    const d = src.sim.decision;
    if (d) {
      const opt = sc.options.find((o) => o.letter === d)!;
      evs.push({ lvl: "info", msg: `Decisão ${d} aplicada (mais votada): ${opt.text}`, time: clockLabel(CRIT_T, false) });
      if (snap.rt > 20) evs.push({ lvl: opt.status.tone === "ok" ? "ok" : opt.status.tone === "warn" ? "warn" : "crit", msg: opt.fx, time });
    } else {
      evs.push({ lvl: "info", msg: "Sem decisão majoritária: a fábrica segue sem intervenção definida", time: clockLabel(CRIT_T, false) });
    }
  }
  return evs.reverse().slice(0, 4);
}

/** Etapa da linha do tempo (0..7) exibida no monitoramento. */
export function timelineStep(phase: Phase, snap: SimSnapshot): number {
  switch (phase) {
    case "RUNNING":
    case "WARNING":
      return snap.focusLevel !== "ok" ? 2 : snap.t >= 25 ? 1 : 0;
    case "CRITICAL_PAUSED":
      return 3;
    case "VOTING_OPEN":
    case "VOTING_CLOSED":
      return 4;
    case "RESULTS":
      return 5;
    case "CONSEQUENCES":
    case "EXPLANATION":
      return 6;
    case "RESUMING":
    case "SCENARIO_COMPLETED":
      return 7;
    default:
      return -1;
  }
}
