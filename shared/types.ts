// Tipos compartilhados entre frontend, servidor (Durable Object) e testes.

export type Letter = "A" | "B" | "C" | "D";
export const LETTERS: readonly Letter[] = ["A", "B", "C", "D"] as const;

export type MachineId = "arm" | "cnc1" | "cnc2" | "rob" | "ins" | "est" | "man" | "srv" | "sec";
export const MACHINE_IDS: readonly MachineId[] = ["arm", "cnc1", "cnc2", "rob", "ins", "est", "man", "srv", "sec"];

/** Estado visual de um equipamento. "info" = em manutenção ativa (ex.: impressão 3D). */
export type MachineStatus = "ok" | "warn" | "crit" | "off" | "info";

export type Tone = "ok" | "warn" | "crit" | "off" | "info";

export type MetricKey =
  | "eff"
  | "temp"
  | "vib"
  | "defPct"
  | "qual"
  | "stock"
  | "pedidos"
  | "disp"
  | "down"
  | "acessos"
  | "risco"
  | "latency"
  | "rate";

export type Metrics = Record<MetricKey, number>;

/**
 * Fases da apresentação. A severidade da máquina é calculada à parte (motor),
 * a fase descreve o momento da dinâmica em sala.
 */
export type Phase =
  | "LOBBY"
  | "READY"
  | "RUNNING"
  | "WARNING"
  | "CRITICAL_PAUSED"
  | "VOTING_OPEN"
  | "VOTING_CLOSED"
  | "RESULTS"
  | "CONSEQUENCES"
  | "EXPLANATION"
  | "RESUMING"
  | "SCENARIO_COMPLETED"
  | "SESSION_COMPLETED";

export const PHASE_ORDER: readonly Phase[] = [
  "LOBBY",
  "READY",
  "RUNNING",
  "WARNING",
  "CRITICAL_PAUSED",
  "VOTING_OPEN",
  "VOTING_CLOSED",
  "RESULTS",
  "CONSEQUENCES",
  "EXPLANATION",
  "RESUMING",
  "SCENARIO_COMPLETED",
  "SESSION_COMPLETED",
];

export function phaseIndex(p: Phase): number {
  return PHASE_ORDER.indexOf(p);
}

export type RoomMode = "live" | "rehearsal";

export type Speed = "lenta" | "normal" | "rapida" | "turbo";
export const SPEED_TICK_MS: Record<Speed, number> = {
  lenta: 600,
  normal: 400,
  rapida: 250,
  turbo: 120,
};

export interface ScoreParts {
  produtividade: number;
  custo: number;
  qualidade: number;
  seguranca: number;
}
