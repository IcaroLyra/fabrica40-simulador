/**
 * Motor de simulação industrial — determinístico e sem dependência de interface.
 *
 * O tempo da simulação é medido em "ticks" (1 tick = 15 s simulados).
 * Dado (cenário, tick, decisão, ticks de recuperação) os indicadores são sempre
 * os mesmos: o servidor e todos os clientes calculam exatamente os mesmos valores.
 * Pequenas oscilações vêm de senoides fixas, não de números aleatórios.
 */
import { getOption, getScenario, isRecommended, optionKey, type FocusDef } from "./scenarios";
import type { Letter, MachineId, MachineStatus, Metrics } from "./types";
import { MACHINE_IDS } from "./types";

/** Tick em que o problema começa a surgir. */
export const ONSET_T = 25;
/** Tick do limite crítico (severidade = 1) → pausa automática. */
export const CRIT_T = 85;
/** Duração da recuperação depois da decisão. */
export const RESUME_TICKS = 40;
/** Segundos simulados por tick (relógio exibido começa às 08:00). */
export const SIM_SECONDS_PER_TICK = 15;

export interface DecisionCtx {
  decision: Letter | null;
  /** ticks desde a aplicação da decisão */
  rt: number;
}

export const NO_DECISION: DecisionCtx = { decision: null, rt: 0 };

/** Severidade do problema antes da decisão: 0 até o início, 1 no limite crítico. */
export function baseSev(t: number): number {
  return t < ONSET_T ? 0 : Math.pow(Math.min(1, (t - ONSET_T) / (CRIT_T - ONSET_T)), 1.4);
}

export function ease(x: number): number {
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
}

export function resumeProgress(rt: number): number {
  return ease(Math.min(1, Math.max(0, rt) / RESUME_TICKS));
}

/** Severidade considerando a decisão aplicada (quando houver). */
export function sevAt(scn: number, t: number, ctx: DecisionCtx): number {
  if (!ctx.decision) return baseSev(t);
  const end = getOption(scn, ctx.decision).sevEnd;
  return 1 + (end - 1) * resumeProgress(ctx.rt);
}

function wobble(t: number): number {
  return Math.sin(t * 0.9) * 0.5 + Math.sin(t * 0.37) * 0.4;
}

/** Indicadores da fábrica em um instante. */
export function metrics(scn: number, sev: number, t: number, ctx: DecisionCtx = NO_DECISION): Metrics {
  const w = wobble(t);
  const m: Metrics = {
    eff: 94 + w * 0.6,
    temp: 58 + w,
    vib: 2.1 + w * 0.1,
    defPct: 0.8 + w * 0.05,
    qual: 0,
    stock: 86 + w * 0.3,
    pedidos: 4,
    disp: 98 + w * 0.2,
    down: 0,
    acessos: 2 + Math.abs(w) * 2,
    risco: 8 + w,
    latency: 18 + Math.abs(w) * 2,
    rate: 0,
  };
  if (scn === 0) {
    m.temp += 40 * sev;
    m.vib += 5.8 * sev;
    m.eff -= 23 * sev;
    m.defPct += 1.8 * sev;
  }
  if (scn === 1) {
    m.stock = Math.max(2, m.stock - 79 * sev);
    m.pedidos = Math.round(4 + 34 * sev);
    m.eff -= 20 * sev;
    // Compra urgente sem análise: o estoque passa do ideal (excesso de material).
    if (optionKey(scn, ctx.decision) === "compra-urgente") {
      const e = resumeProgress(ctx.rt);
      const atPause = Math.max(2, 86 + w * 0.3 - 79);
      m.stock = atPause + (122 - atPause) * e;
    }
  }
  if (scn === 2) {
    m.defPct += 10.6 * sev;
    m.eff -= 15 * sev;
  }
  if (scn === 3) {
    m.disp = Math.max(30, m.disp - 36 * sev);
    m.down = Math.round(46 * sev);
    m.eff -= 24 * sev;
  }
  if (scn === 4) {
    m.acessos += 146 * sev;
    m.risco = Math.min(99, m.risco + 84 * sev);
    m.latency += 140 * Math.min(sev, 1.2);
    m.eff -= 10 * sev;
  }
  // Durante a manutenção planejada a célula fica parada por um tempo.
  if (isRecommended(scn, ctx.decision) && ctx.rt < 14 && (scn === 0 || scn === 3)) m.eff -= 9;
  m.eff = Math.max(0, m.eff);
  m.qual = 100 - m.defPct * 1.2;
  m.rate = (1240 * m.eff) / 94;
  return m;
}

export interface MachineCtx extends DecisionCtx {
  /** fábrica em estado inicial (antes de iniciar o cenário) */
  ready: boolean;
}

/** Estado de cada equipamento para um cenário/severidade. */
export function machineStates(scn: number, sev: number, ctx: MachineCtx): Record<MachineId, MachineStatus> {
  const sc = getScenario(scn);
  const out = {} as Record<MachineId, MachineStatus>;
  const key = optionKey(scn, ctx.decision);
  const rec = isRecommended(scn, ctx.decision);
  for (const id of MACHINE_IDS) {
    let r: MachineStatus = "ok";
    if (!ctx.ready) {
      if (id === sc.target) r = sev > 0.85 ? "crit" : sev > 0.3 ? "warn" : "ok";
      else if (sc.seconds.includes(id)) r = sev > 0.6 ? "warn" : "ok";
      if (rec && ctx.rt < 14 && id === sc.target && (scn === 0 || scn === 3)) r = "off";
      if (key === "continuar" && ctx.rt > 30 && id === sc.target) r = "off";
      if (key === "importar" && id === sc.target && ctx.rt < RESUME_TICKS) r = "off";
      if (scn === 3 && id === "man" && rec && ctx.rt < 14) r = "info";
    }
    out[id] = r;
  }
  return out;
}

export type Level = "ok" | "warn" | "crit";

export function focusLevel(f: FocusDef, v: number): Level {
  const crit = f.up ? v >= f.limit : v <= f.limit;
  if (crit) return "crit";
  const warn = f.up ? v >= f.warn : v <= f.warn;
  return warn ? "warn" : "ok";
}

const warnCache = new Map<number, number>();

/**
 * Primeiro tick em que o indicador em foco cruza a faixa de atenção.
 * O alerta preventivo do servidor dispara neste momento.
 */
export function warnTick(scn: number): number {
  const cached = warnCache.get(scn);
  if (cached !== undefined) return cached;
  const f = getScenario(scn).focus;
  let found = CRIT_T - 1;
  for (let t = ONSET_T; t <= CRIT_T; t += 0.25) {
    const v = metrics(scn, baseSev(t), t)[f.key];
    if (focusLevel(f, v) !== "ok") {
      found = t;
      break;
    }
  }
  warnCache.set(scn, found);
  return found;
}

/** Valores do indicador em foco/secundário nos últimos `n` ticks (gráficos). */
export function history(
  scn: number,
  key: keyof Metrics,
  t: number,
  ctx: DecisionCtx,
  n = 60,
): number[] {
  const out: number[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const tt = t - i;
    let c: DecisionCtx = NO_DECISION;
    if (ctx.decision) {
      const rtt = ctx.rt - i;
      c = rtt >= 0 ? { decision: ctx.decision, rt: rtt } : NO_DECISION;
    }
    const sevv = c.decision ? sevAt(scn, tt, c) : baseSev(Math.min(tt, CRIT_T));
    out.push(metrics(scn, sevv, tt, c)[key]);
  }
  return out;
}

/** Relógio simulado, começando às 08:00:00. */
export function clockLabel(t: number, withSeconds = true): string {
  const secs = 8 * 3600 + Math.round(Math.max(0, t)) * SIM_SECONDS_PER_TICK;
  const pad = (n: number) => String(n).padStart(2, "0");
  const hhmm = `${pad(Math.floor(secs / 3600))}:${pad(Math.floor(secs / 60) % 60)}`;
  return withSeconds ? `${hhmm}:${pad(secs % 60)}` : hhmm;
}

/** Tick em que a severidade atinge uma fração (inverso de baseSev). */
export function tickForSev(frac: number): number {
  return ONSET_T + Math.pow(Math.min(1, Math.max(0, frac)), 1 / 1.4) * (CRIT_T - ONSET_T);
}

/** Indicadores no exato momento da pausa crítica (fonte única para todas as telas). */
export function metricsAtPause(scn: number): Metrics {
  return metrics(scn, 1, CRIT_T);
}

/** Indicadores ao final da recuperação para uma decisão. */
export function metricsAfter(scn: number, letter: Letter): Metrics {
  const ctx = { decision: letter, rt: RESUME_TICKS };
  return metrics(scn, sevAt(scn, CRIT_T + RESUME_TICKS, ctx), CRIT_T + RESUME_TICKS, ctx);
}
