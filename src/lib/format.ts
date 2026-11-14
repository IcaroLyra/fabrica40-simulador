import type { Letter, MetricKey, Tone } from "../../shared/types";

export function fmt(v: number, dec = 0): string {
  return Number(v).toLocaleString("pt-BR", { minimumFractionDigits: dec, maximumFractionDigits: dec });
}

export const TONE: Record<Tone, { color: string; bg: string; label: string; glyph: string }> = {
  ok: { color: "#22C55E", bg: "rgba(34,197,94,.14)", label: "Normal", glyph: "●" },
  warn: { color: "#F59E0B", bg: "rgba(245,158,11,.14)", label: "Atenção", glyph: "▲" },
  crit: { color: "#EF4444", bg: "rgba(239,68,68,.16)", label: "Crítico", glyph: "■" },
  off: { color: "#94A3B8", bg: "rgba(148,163,184,.16)", label: "Parado", glyph: "○" },
  info: { color: "#3B82F6", bg: "rgba(59,130,246,.16)", label: "Info", glyph: "◆" },
};

export function hexA(h: string, a: number): string {
  const n = parseInt(h.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
}

export const RISK_COLOR: Record<string, string> = { baixo: "#22C55E", médio: "#F59E0B", alto: "#EF4444" };

export const LETTER_STYLE: Record<Letter, { bg: string; ink: string; border: string }> = {
  A: { bg: "#052E16", ink: "#86EFAC", border: "#166534" },
  B: { bg: "#2A1A05", ink: "#FCD34D", border: "#92400E" },
  C: { bg: "#2A0E0E", ink: "#FCA5A5", border: "#991B1B" },
  D: { bg: "#0F1D3A", ink: "#93C5FD", border: "#1E40AF" },
};

export interface MetricMeta {
  label: string;
  unit: string;
  dec: number;
  /** true = valor alto é ruim */
  upBad: boolean;
}

export const METRIC_META: Record<MetricKey, MetricMeta> = {
  eff: { label: "Eficiência", unit: "%", dec: 0, upBad: false },
  temp: { label: "Temperatura", unit: "°C", dec: 0, upBad: true },
  vib: { label: "Vibração", unit: "mm/s", dec: 1, upBad: true },
  defPct: { label: "Taxa de defeitos", unit: "%", dec: 1, upBad: true },
  qual: { label: "Qualidade", unit: "%", dec: 1, upBad: false },
  stock: { label: "Estoque", unit: "%", dec: 0, upBad: false },
  pedidos: { label: "Pedidos pendentes", unit: "", dec: 0, upBad: true },
  disp: { label: "Disponibilidade", unit: "%", dec: 0, upBad: false },
  down: { label: "Inatividade", unit: "min", dec: 0, upBad: true },
  acessos: { label: "Acessos suspeitos", unit: "/min", dec: 0, upBad: true },
  risco: { label: "Índice de risco", unit: "pts", dec: 0, upBad: true },
  latency: { label: "Latência do MES", unit: "ms", dec: 0, upBad: true },
  rate: { label: "Ritmo", unit: "un/h", dec: 0, upBad: false },
};

export function metricText(key: MetricKey, v: number): string {
  const m = METRIC_META[key];
  const u = m.unit;
  if (!u) return fmt(v, m.dec);
  return u === "%" || u.startsWith("/") ? `${fmt(v, m.dec)}${u}` : `${fmt(v, m.dec)} ${u}`;
}

export function formatCost(k: number): string {
  return k >= 1000 ? `R$ ${fmt(k / 1000, 1)} mi` : `R$ ${fmt(k)} mil`;
}

export function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}
