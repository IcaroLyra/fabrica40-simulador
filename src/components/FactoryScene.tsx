/**
 * Gêmeo digital isométrico da fábrica (SVG), portado do protótipo aprovado.
 *
 * Cada equipamento é desenhado a partir do estado calculado pelo motor. A animação
 * (esteira, braço robótico, spindle) roda em requestAnimationFrame a até 60 qps,
 * para quando a fábrica está congelada e respeita "movimento reduzido".
 * O alarme de equipamento crítico (halo, anel, luz e etiqueta pulsando) é feito em CSS,
 * então continua visível mesmo com a fábrica pausada no limite crítico.
 * Clicar em um equipamento abre um painel de leitura — nunca altera a simulação.
 */
import { memo, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { baseSev, metrics as computeMetrics, sevAt, type DecisionCtx } from "../../shared/engine";
import { getOption, getScenario, isRecommended, optionKey } from "../../shared/scenarios";
import type { MachineId, MachineStatus, Metrics } from "../../shared/types";
import { fmt } from "../lib/format";

type Pt = [number, number];

const TONE: Record<MachineStatus, string> = { ok: "#22C55E", warn: "#F59E0B", crit: "#EF4444", off: "#94A3B8", info: "#3B82F6" };
const TBG: Record<MachineStatus, string> = {
  ok: "rgba(34,197,94,.14)",
  warn: "rgba(245,158,11,.15)",
  crit: "rgba(239,68,68,.16)",
  off: "rgba(148,163,184,.16)",
  info: "rgba(59,130,246,.16)",
};
const GLY: Record<MachineStatus, string> = { ok: "●", warn: "▲", crit: "■", off: "○", info: "◆" };
const BODY = ["#2B3C5E", "#1D2A43", "#16213A"];
const DARK = ["#1E2A42", "#141E31", "#0F1828"];
const TAU = Math.PI * 2;

const S = 34;
function P(x: number, y: number, z = 0): Pt {
  return [(x - y) * 0.866 * S, (x + y) * 0.5 * S - z * S];
}
const pt = (a: Pt) => `${a[0].toFixed(1)},${a[1].toFixed(1)}`;
const poly = (arr: Pt[]) => arr.map(pt).join(" ");

interface Face {
  pts: string;
  fill: string;
  op: number | string;
  s: string;
}
interface Ln {
  x1: string;
  y1: string;
  x2: string;
  y2: string;
  c: string;
  w: number;
  dash: string;
  off: string | number;
  op: number | string;
}
interface Dot {
  x: string;
  y: string;
  r: number;
  f: string;
  s: string;
  sw: number;
  op: number | string;
  /** Classe CSS opcional (ex.: luz de alarme piscando). */
  cls?: string;
}
interface Txt {
  x: string;
  y: string;
  t: string;
  c: string;
  s: number;
}
interface Layer {
  id: string;
  clickable: boolean;
  op: number;
  lines: Ln[];
  faces: Face[];
  top: Ln[];
  dots: Dot[];
  texts: Txt[];
}

function box(x: number, y: number, w: number, d: number, h: number, z0: number, c: (string | number)[], s?: string): Face[] {
  const z1 = z0 + h;
  const st = s ?? "#3A4D72";
  const op = (c[3] as number | undefined) ?? 1;
  return [
    { pts: poly([P(x, y + d, z0), P(x + w, y + d, z0), P(x + w, y + d, z1), P(x, y + d, z1)]), fill: c[1] as string, op, s: st },
    { pts: poly([P(x + w, y, z0), P(x + w, y + d, z0), P(x + w, y + d, z1), P(x + w, y, z1)]), fill: c[2] as string, op, s: st },
    { pts: poly([P(x, y, z1), P(x + w, y, z1), P(x + w, y + d, z1), P(x, y + d, z1)]), fill: c[0] as string, op, s: st },
  ];
}
function L(a: Pt, b: Pt, c: string, w: number, extra?: Partial<Ln>): Ln {
  return { x1: a[0].toFixed(1), y1: a[1].toFixed(1), x2: b[0].toFixed(1), y2: b[1].toFixed(1), c, w, dash: "none", off: 0, op: 1, ...extra };
}
function D(p: Pt, r: number, f: string, extra?: Partial<Dot>): Dot {
  return { x: p[0].toFixed(1), y: p[1].toFixed(1), r, f, s: "none", sw: 0, op: 1, ...extra };
}

const TARGETS: MachineId[] = ["cnc1", "arm", "ins", "cnc2", "srv"];

/** Posição horizontal (no viewBox) da máquina-alvo de cada cenário — usada para posicionar sobreposições. */
export function targetSide(scenario: number): "left" | "right" {
  const anchors: Record<MachineId, Pt> = {
    arm: P(1.5, 5.5),
    cnc1: P(5, 3.15),
    cnc2: P(8.4, 3.15),
    rob: P(11.6, 3.8),
    ins: P(14.05, 5.5),
    est: P(18.6, 5.55),
    man: P(3.9, 9.15),
    srv: P(9.15, 9.15),
    sec: P(11.3, 9.25),
  };
  const id = TARGETS[scenario] ?? "cnc1";
  // viewBox: x de -360 a 630 (centro ≈ 135). Alvos à direita → sobreposição à esquerda.
  return anchors[id][0] > 150 ? "left" : "right";
}

export interface FactoryProps {
  scenario: number;
  sev: number;
  t: number;
  ctx: DecisionCtx;
  states: Record<MachineId, MachineStatus>;
  m: Metrics;
  running: boolean;
  ready: boolean;
  /** Destaca equipamentos envolvidos (esmaece os demais). */
  highlight?: boolean;
  height: number | string;
  /** Permite clicar e ver detalhes. */
  interactive?: boolean;
  /** Mostra a dica "Clique em um equipamento" */
  showHint?: boolean;
  /** Escala das etiquetas (telão usa > 1). */
  labelScale?: number;
  /** Mostra o selo "fábrica congelada". */
  showFrozen?: boolean;
  /** Lado onde o painel de detalhes abre. */
  panelSide?: "left" | "right";
}

interface TagBox {
  id: MachineId;
  code: string;
  label: string;
  glyph: string;
  color: string;
  read: string;
  x: number;
  y: number;
  w: number;
  h: number;
  ax: number;
  ay: number;
  lc: string;
  sw: number;
  op: number;
  /** Equipamento em estado crítico: etiqueta e anel de alarme pulsam. */
  alarm: boolean;
}

/** Intervalo mínimo entre quadros da animação (~60 qps, mesmo em telas de 120 Hz ou mais). */
const FRAME_MS = 1000 / 60 - 1;

function useAnimationPhase(running: boolean, speed: number): number {
  const [ph, setPh] = useState(0);
  const speedRef = useRef(speed);
  speedRef.current = speed;
  useEffect(() => {
    let reduce = false;
    try {
      reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    } catch {
      reduce = false;
    }
    if (!running || reduce) return;
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    const loop = (ts: number) => {
      // limita o salto ao voltar de uma aba oculta, para a cena não "pular"
      const dt = Math.min(100, ts - last);
      last = ts;
      acc += dt;
      if (acc >= FRAME_MS) {
        // mesma velocidade de antes: 0,05 de fase a cada 50 ms
        const steps = acc / 50;
        acc = 0;
        setPh((p) => p + 0.05 * speedRef.current * steps);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [running]);
  return ph;
}

function FactorySceneImpl(props: FactoryProps) {
  const { scenario: scn, sev, t, ctx, states: Sx, m, running: run, ready: pronta } = props;
  const hl = !!props.highlight;
  const dec = ctx.decision ?? "";
  const decKey = optionKey(scn, ctx.decision);
  const rec = isRecommended(scn, ctx.decision);
  const rt = ctx.rt;
  const labelScale = props.labelScale ?? 1;
  const [sel, setSel] = useState<MachineId | null>(null);

  const stopped = Sx.cnc1 === "off" || Sx.cnc2 === "off" || (scn === 3 && Sx.cnc2 === "crit");
  let spd = m.eff / 94;
  if (stopped) spd *= 0.4;
  if (scn === 1 && sev > 0.6) spd *= 0.6;
  const ph = useAnimationPhase(run, Math.max(0.15, spd));

  const sc = getScenario(scn);
  const target = sc.target;
  const seconds = sc.seconds;
  const involved = (id: string) => id === target || (seconds as string[]).includes(id) || (scn === 1 && id === "belt");
  const layerOp = (id: string) => (hl && !involved(id) ? 0.42 : 1);
  const label = (id: MachineId, s: MachineStatus): string => {
    if (s === "ok") return "NORMAL";
    if (s === "warn") return scn === 1 && (id === "cnc1" || id === "cnc2") ? "OCIOSA" : scn === 3 && id === "man" ? "PEÇA INDISPONÍVEL" : "ATENÇÃO";
    if (s === "crit") return scn === 3 && id === "cnc2" ? "PARADA" : scn === 4 ? "COMPROMETIDO" : "CRÍTICO";
    if (s === "off") return decKey === "continuar" ? "FALHA · PARADA" : decKey === "importar" ? "AGUARDANDO PEÇA" : "MANUTENÇÃO";
    return "IMPRIMINDO PEÇA";
  };

  const scene = useMemo(() => {
    // ---------- piso ----------
    const plate = poly([P(0, 0), P(20.8, 0), P(20.8, 11.6), P(0, 11.6)]);
    const grid: Ln[] = [];
    for (let i = 1; i < 21; i++) grid.push(L(P(i, 0), P(i, 11.6), "#15223B", 0.8));
    for (let j = 1; j < 12; j++) grid.push(L(P(0, j), P(20.8, j), "#15223B", 0.8));
    const zone = (x: number, y: number, w: number, d: number) => poly([P(x, y), P(x + w, y), P(x + w, y + d), P(x, y + d)]);
    const zones = [zone(0.1, 3.4, 3.0, 4.2), zone(3.5, 1.6, 7.0, 3.1), zone(13.4, 4.1, 2.6, 3.6), zone(1.3, 8.2, 11.4, 2.4)];
    const lab = (x: number, y: number, tx: string) => {
      const a = P(x, y);
      return { x: a[0].toFixed(1), y: a[1].toFixed(1), t: tx };
    };
    const labels = [
      lab(1.6, 3.0, "1 · ARMAZENAMENTO"),
      lab(6.9, 1.1, "2 · USINAGEM"),
      lab(11.6, 2.4, "3 · MONTAGEM"),
      lab(14.7, 3.5, "4 · QUALIDADE"),
      lab(18.6, 3.6, "5 · EXPEDIÇÃO"),
      lab(4.6, 11.1, "6 · MANUTENÇÃO"),
      lab(10.2, 11.1, "7 · REDE E DADOS"),
    ];
    return { plate, grid, zones, labels };
  }, []);

  // ---------- halos ----------
  const foot: Record<MachineId, [number, number, number, number]> = {
    arm: [0.3, 3.8, 2.4, 3.4],
    cnc1: [3.8, 2.0, 2.4, 2.3],
    cnc2: [7.2, 2.0, 2.4, 2.3],
    rob: [10.9, 3.1, 1.4, 1.4],
    ins: [13.8, 4.4, 0.7, 2.4],
    est: [17.5, 4.6, 2.2, 1.9],
    man: [1.6, 8.6, 4.6, 1.3],
    srv: [8.6, 8.6, 1.1, 1.1],
    sec: [10.6, 8.8, 1.4, 0.9],
  };
  const halos: { pts: string; color: string; fo: number; dash: string; id: MachineId; crit: boolean }[] = [];
  (Object.keys(foot) as MachineId[]).forEach((id) => {
    const s = Sx[id];
    if (s === "ok") return;
    const f = foot[id];
    const e = 0.35;
    halos.push({
      id,
      pts: poly([P(f[0] - e, f[1] - e), P(f[0] + f[2] + e, f[1] - e), P(f[0] + f[2] + e, f[1] + f[3] + e), P(f[0] - e, f[1] + f[3] + e)]),
      color: TONE[s],
      fo: s === "crit" ? 0.16 : 0.08,
      dash: s === "crit" ? "none" : "7 5",
      crit: s === "crit",
    });
  });

  const layers: Layer[] = [];
  const mk = (id: string, clickable: boolean): Layer => ({ id, clickable, op: layerOp(id), lines: [], faces: [], top: [], dots: [], texts: [] });

  // ---------- rede (cabos no piso) ----------
  const net = mk("rede", false);
  const s5 = scn === 4 ? sev : 0;
  const netC = scn === 4 && !pronta ? (rec ? "#3B82F6" : s5 > 0.85 ? "#EF4444" : s5 > 0.3 ? "#F59E0B" : "#3B82F6") : "#3B82F6";
  const off = (-(ph * 26) % 24).toFixed(1);
  const cab = (a: Pt, b: Pt) => net.lines.push(L(P(a[0], a[1], 0.01), P(b[0], b[1], 0.01), netC, 1.6, { dash: "6 6", off, op: 0.6 }));
  cab([1.5, 7.2], [1.5, 7.9]);
  cab([5.0, 4.3], [5.0, 7.9]);
  cab([8.4, 4.3], [8.4, 7.9]);
  cab([11.6, 4.5], [11.6, 7.9]);
  cab([14.15, 6.9], [14.15, 7.9]);
  cab([18.6, 6.5], [18.6, 7.9]);
  cab([1.5, 7.9], [18.6, 7.9]);
  cab([9.15, 7.9], [9.15, 8.6]);
  cab([11.3, 7.9], [11.3, 8.8]);
  cab([3.9, 7.9], [3.9, 8.6]);
  layers.push(net);

  // ---------- armazenamento ARM-01 ----------
  const arm = mk("arm", true);
  const ax = 0.3,
    ay = 3.8,
    pc = "#475569";
  ([[ax, ay], [ax + 2.4, ay], [ax + 2.4, ay + 3.4], [ax, ay + 3.4]] as Pt[]).forEach((c, i) => {
    if (i !== 3) arm.lines.push(L(P(c[0], c[1], 0), P(c[0], c[1], 2.25), pc, 2.2));
  });
  arm.faces.push(...box(ax, ay, 2.4, 3.4, 0.08, 0, ["#1F2B44", "#18233A", "#131C30"]));
  const filled = Math.round((Math.max(0, Math.min(100, m.stock)) / 100) * 6);
  [0.08, 1.18].forEach((zl, li) => {
    if (li === 1) arm.faces.push(...box(ax, ay, 2.4, 3.4, 0.08, 1.1, ["#1F2B44", "#18233A", "#131C30"]));
    for (let sl = 0; sl < 3; sl++) {
      const idx = li * 3 + sl;
      if (idx < filled) arm.faces.push(...box(ax + 0.45, ay + 0.25 + sl * 1.05, 1.5, 0.85, 0.72, zl + (li === 1 ? 0.08 : 0), ["#7C8BA3", "#56647C", "#434F64"]));
    }
  });
  arm.top.push(L(P(ax, ay + 3.4, 0), P(ax, ay + 3.4, 2.25), pc, 2.2));
  arm.dots.push(D(P(ax + 2.4, ay + 3.4, 2.05), 3.6, Sx.arm === "ok" ? "#60A5FA" : TONE[Sx.arm], { s: "#0B1120", sw: 1 }));
  layers.push(arm);

  // ---------- CNCs ----------
  const cnc = (id: "cnc1" | "cnc2", x: number, y: number) => {
    const Lr = mk(id, true);
    const s = Sx[id];
    const w = 2.4,
      d = 2.3,
      h = 1.9;
    const active = run && s !== "off" && !(scn === 3 && id === "cnc2" && s === "crit") && !(scn === 1 && s === "warn");
    Lr.faces.push(...box(x, y, w, d, h, 0, BODY));
    const win: Pt[] = [P(x + 0.35, y + d, 0.55), P(x + 1.65, y + d, 0.55), P(x + 1.65, y + d, 1.55), P(x + 0.35, y + d, 1.55)];
    Lr.faces.push({ pts: poly(win), fill: "#0A1222", op: 1, s: "#3A4D72" });
    if (s !== "ok" && s !== "off") Lr.faces.push({ pts: poly(win), fill: TONE[s], op: s === "crit" ? 0.22 : 0.12, s: "none" });
    Lr.faces.push({ pts: poly([P(x, y + d, h - 0.14), P(x + w, y + d, h - 0.14), P(x + w, y + d, h), P(x, y + d, h)]), fill: TONE[s], op: 0.9, s: "none" });
    Lr.faces.push({ pts: poly([P(x + w, y + 0.35, 0.9), P(x + w, y + 1.1, 0.9), P(x + w, y + 1.1, 1.5), P(x + w, y + 0.35, 1.5)]), fill: "#0A1222", op: 1, s: "#3A4D72" });
    Lr.faces.push({ pts: poly([P(x + w, y + 0.45, 1.0), P(x + w, y + 1.0, 1.0), P(x + w, y + 1.0, 1.4), P(x + w, y + 0.45, 1.4)]), fill: TONE[s], op: 0.35, s: "none" });
    const xm = x + 1.0;
    const a = active ? 0.13 * Math.sin(ph * TAU * 2.2) : 0;
    Lr.top.push(L(P(x + 0.55, y + d, 0.72), P(x + 1.45, y + d, 0.72), "#5B6B86", 5));
    Lr.top.push(L(P(xm, y + d, 1.5), P(xm, y + d, 1.02 + a), "#CBD5E1", 3));
    Lr.dots.push(D(P(xm, y + d, 0.98 + a), 3.2, active ? "#FDE68A" : "#64748B"));
    const base = P(x + w - 0.3, y + 0.3, h);
    Lr.top.push(L(base, [base[0], base[1] - 30], "#64748B", 2));
    const lit = { ok: 0, warn: 1, crit: 2, off: -1, info: -1 }[s];
    ["#22C55E", "#F59E0B", "#EF4444"].forEach((c, i) =>
      Lr.dots.push(D([base[0], base[1] - 9 - i * 9], 4.2, c, { op: lit === i ? 1 : 0.16, s: "#0B1120", sw: 1, ...(lit === i && s === "crit" ? { cls: "alarm-blink" } : {}) })),
    );
    Lr.dots.push(D(P(x + 0.2, y + d, 1.68), 3.4, s === "ok" ? "#60A5FA" : TONE[s], { s: "#0B1120", sw: 1 }));
    if (scn === 0 && id === "cnc1" && m.temp > 72) {
      const k2 = Math.min(1, (m.temp - 72) / 26);
      for (let i = 0; i < 3; i++) {
        const bx = x + 0.6 + i * 0.6,
          o = (ph * 0.6 + i * 0.33) % 1;
        Lr.top.push(L(P(bx, y + 1.1, h + 0.15 + o * 0.5), P(bx + 0.12, y + 1.1, h + 0.45 + o * 0.5), s === "crit" ? "#F87171" : "#FBBF24", 2, { op: (k2 * (1 - o) * 0.9).toFixed(2) }));
      }
    }
    layers.push(Lr);
  };
  cnc("cnc1", 3.8, 2.0);
  cnc("cnc2", 7.2, 2.0);

  // ---------- base do robô ----------
  const robBase = mk("rob", true);
  robBase.faces.push(...box(10.9, 3.1, 1.4, 1.4, 0.45, 0, DARK));
  robBase.faces.push(...box(11.25, 3.45, 0.7, 0.7, 0.4, 0.45, ["#3A4D72", "#2B3A57", "#223049"]));
  layers.push(robBase);

  // ---------- esteira e peças ----------
  const belt = mk("belt", false);
  belt.faces.push(...box(2.8, 4.9, 14.6, 1.2, 0.55, 0, ["#22304A", "#1A263C", "#141E31"]));
  const bo = (ph * 1.2) % 0.5;
  for (let i = 0; i < 29; i++) {
    const xx = 2.85 + i * 0.5 + bo;
    if (xx < 17.35) belt.top.push(L(P(xx, 4.95, 0.552), P(xx, 6.05, 0.552), "#2D3E5E", 1.4));
  }
  belt.top.push(L(P(2.8, 4.9, 0.6), P(17.4, 4.9, 0.6), "#3A4D72", 2));
  belt.top.push(L(P(2.8, 6.1, 0.6), P(17.4, 6.1, 0.6), "#4A5F88", 2.4));
  const prods: { pos: number; defect: boolean }[] = [];
  for (let i = 0; i < 10; i++) {
    let hidden = false;
    if (scn === 1 && !pronta && sev > 0.45 && i % 2 === 1) hidden = true;
    if (scn === 1 && !pronta && sev > 0.9 && i % 3 !== 0) hidden = true;
    if (stopped && i % 3 === 2) hidden = true;
    const pos = 2.95 + ((i * 1.44 + ph * 1.2) % 14.3);
    const defect = !pronta && ((scn === 2 && ((sev > 0.3 && i % 3 === 1) || (sev > 0.7 && i % 4 === 0))) || (scn === 0 && sev > 0.75 && i % 5 === 2));
    if (defect && pos > 15.0) hidden = true;
    if (!hidden) prods.push({ pos, defect });
  }
  prods
    .sort((a, b) => a.pos - b.pos)
    .forEach((q) => {
      const scanned = q.pos > 14.2;
      const c = q.defect && scanned ? ["#F87171", "#DC2626", "#B91C1C"] : scanned ? ["#86EFAC", "#4ADE80", "#22C55E"] : ["#BFDBFE", "#7DA6E0", "#5B84C4"];
      belt.faces.push(...box(q.pos, 5.3, 0.42, 0.42, 0.34, 0.55, c, "#0B1120"));
    });
  layers.push(belt);

  // ---------- braço robótico ----------
  const rob = mk("rob", true);
  const rActive = run && !(scn === 1 && sev > 0.85) && !stopped;
  const cc = rActive ? ph * 0.32 : 0.12;
  const yaw = 1.57 + 0.55 * Math.sin(TAU * cc);
  const dip = 0.5 + 0.5 * Math.cos(2 * TAU * cc);
  const Ps = P(11.6, 3.8, 1.0),
    Pe = P(11.6 + Math.cos(yaw) * 0.75, 3.8 + Math.sin(yaw) * 0.75, 1.95),
    Pw = P(11.6 + Math.cos(yaw) * 1.75, 3.8 + Math.sin(yaw) * 1.75, 0.95 + 0.35 * dip);
  rob.top.push(L(Ps, Pe, "#64748B", 11), L(Ps, Pe, "#AFC0D8", 6), L(Pe, Pw, "#64748B", 9), L(Pe, Pw, "#CBD5E1", 5));
  rob.top.push(L(Pw, [Pw[0] - 5, Pw[1] + 11], "#CBD5E1", 2.6), L(Pw, [Pw[0] + 5, Pw[1] + 11], "#CBD5E1", 2.6));
  rob.dots.push(D(Ps, 6.5, "#334155", { s: "#94A3B8", sw: 1.5 }), D(Pe, 5.5, "#334155", { s: "#94A3B8", sw: 1.5 }));
  rob.dots.push(D(P(11.6, 3.8, 0.88), 3.6, Sx.rob === "ok" ? "#22C55E" : TONE[Sx.rob], { s: "#0B1120", sw: 1 }));
  layers.push(rob);

  // ---------- inspeção INS-01 ----------
  const ins = mk("ins", true);
  const beamC = Sx.ins === "ok" ? "#60A5FA" : TONE[Sx.ins];
  ins.faces.push(...box(13.9, 4.45, 0.3, 0.3, 1.9, 0, BODY));
  const pulse = run ? 0.5 + 0.5 * Math.sin(TAU * ph * 0.7) : 0.6;
  ins.faces.push({ pts: poly([P(14.05, 4.95, 1.88), P(14.05, 6.05, 1.88), P(14.05, 6.05, 0.57), P(14.05, 4.95, 0.57)]), fill: beamC, op: (0.1 + 0.12 * pulse).toFixed(2), s: "none" });
  ins.faces.push(...box(13.85, 4.45, 0.4, 2.15, 0.3, 1.9, BODY));
  ins.faces.push(...box(13.9, 6.3, 0.3, 0.3, 1.9, 0, BODY));
  ins.dots.push(D(P(14.05, 5.5, 1.86), 5, beamC, { s: "#0B1120", sw: 1.5 }));
  const rej = Math.round(m.defPct * 2.2);
  ins.faces.push(...box(14.6, 6.75, 0.95, 0.8, 0.45, 0, ["#4A1D24", "#341419", "#260E12"]));
  const rb = P(15.07, 7.15, 0.75);
  ins.texts.push({ x: rb[0].toFixed(1), y: rb[1].toFixed(1), t: `✕ ${rej}`, c: "#FCA5A5", s: 11 });
  layers.push(ins);

  // ---------- expedição EST-01 ----------
  const est = mk("est", true);
  est.faces.push(...box(17.5, 4.6, 2.2, 1.9, 0.18, 0, ["#334155", "#273244", "#1E2737"]));
  const nb = 2 + Math.floor((ph * 0.12) % 5);
  const spots: [number, number, number][] = [
    [17.6, 4.7, 0],
    [18.6, 4.7, 0],
    [17.6, 5.6, 0],
    [18.6, 5.6, 0],
    [17.6, 4.7, 1],
    [18.6, 4.7, 1],
  ];
  spots
    .slice(0, nb)
    .sort((a, b) => a[2] - b[2] || a[0] + a[1] - (b[0] + b[1]))
    .forEach((q) => est.faces.push(...box(q[0], q[1], 0.9, 0.82, 0.55, 0.18 + q[2] * 0.55, ["#3B82F6", "#1D4ED8", "#1E40AF"], "#0B1120")));
  est.dots.push(D(P(19.7, 6.5, 0.4), 3.4, Sx.est === "ok" ? "#60A5FA" : TONE[Sx.est], { s: "#0B1120", sw: 1 }));
  layers.push(est);

  // ---------- manutenção MAN-01 + impressora IMP-01 ----------
  const man = mk("man", true);
  man.faces.push(...box(1.6, 8.6, 2.6, 1.1, 0.85, 0, BODY));
  man.top.push(L(P(2.0, 8.9, 0.86), P(2.9, 8.9, 0.86), "#94A3B8", 3), L(P(3.2, 9.0, 0.86), P(3.8, 9.3, 0.86), "#94A3B8", 3));
  const ix = 4.8,
    iy = 8.6;
  man.faces.push(...box(ix, iy, 1.4, 1.3, 0.2, 0, DARK));
  let prog = 0,
    ghost = false;
  if (scn === 3 && rec) prog = Math.min(1, rt / 14);
  else if (scn === 3 && !pronta && sev > 0.6 && !dec) ghost = true;
  if (prog > 0) {
    const hp = 0.9 * prog;
    man.faces.push(...box(ix + 0.35, iy + 0.35, 0.7, 0.6, hp, 0.2, ["#FDBA74", "#F97316", "#EA580C"], "#7C2D12"));
    for (let zz = 0.26; zz < 0.2 + hp; zz += 0.09) man.top.push(L(P(ix + 0.35, iy + 0.95, zz), P(ix + 1.05, iy + 0.95, zz), "#9A3412", 0.8, { op: 0.8 }));
  }
  if (ghost) man.faces.push(...box(ix + 0.35, iy + 0.35, 0.7, 0.6, 0.9, 0.2, ["#3B82F6", "#3B82F6", "#3B82F6", 0.12], "#60A5FA"));
  ([[ix, iy + 1.3], [ix + 1.4, iy + 1.3], [ix + 1.4, iy]] as Pt[]).forEach((q) => man.top.push(L(P(q[0], q[1], 0.2), P(q[0], q[1], 1.6), "#64748B", 2)));
  man.faces.push(...box(ix, iy, 1.4, 1.3, 0.14, 1.6, DARK));
  const nz = prog > 0 && prog < 1 && run ? 0.5 + 0.5 * Math.sin(ph * 9) : 0.5;
  man.faces.push(...box(ix + 0.3 + 0.6 * nz, iy + 0.55, 0.22, 0.22, 0.2, 0.2 + Math.max(0.95, 0.9 * prog + 0.05) * (prog > 0 ? 1 : 1.1), ["#CBD5E1", "#94A3B8", "#64748B"]));
  man.faces.push({ pts: poly([P(ix, iy + 1.3, 0.2), P(ix + 1.4, iy + 1.3, 0.2), P(ix + 1.4, iy + 1.3, 1.6), P(ix, iy + 1.3, 1.6)]), fill: "#60A5FA", op: 0.07, s: "#3A4D72" });
  if (prog > 0 || ghost) {
    const lp = P(ix + 0.7, iy + 1.3, 1.95);
    man.texts.push({ x: lp[0].toFixed(1), y: (lp[1] - 4).toFixed(1), t: prog > 0 ? `IMP-01 · camada ${Math.round(prog * 80)}/80` : "IMP-01 · impressão possível", c: "#FDBA74", s: 10 });
  }
  layers.push(man);

  // ---------- servidor SRV-01 e segurança SEC-01 ----------
  const srv = mk("srv", true);
  srv.faces.push(...box(8.6, 8.6, 1.1, 1.1, 2.1, 0, ["#1E2A42", "#111A2C", "#0D1524"]));
  for (let i = 0; i < 6; i++) {
    const z = 0.35 + i * 0.28;
    srv.top.push(L(P(8.75, 9.7, z), P(9.5, 9.7, z), "#22314D", 2));
    const ledOn = Sx.srv === "ok" ? "#22C55E" : i % 2 === 0 ? TONE[Sx.srv] : "#22C55E";
    srv.dots.push(D(P(8.8, 9.7, z), 2.2, ledOn, { op: i === Math.floor(ph * 2) % 6 && run ? 0.5 : 1 }));
  }
  layers.push(srv);
  const sec = mk("sec", true);
  sec.faces.push(...box(10.6, 8.8, 1.4, 0.9, 0.95, 0, BODY));
  const sx = 10.6,
    sy = 9.7;
  sec.faces.push({
    pts: poly([P(sx + 0.45, sy, 0.78), P(sx + 0.95, sy, 0.78), P(sx + 0.95, sy, 0.48), P(sx + 0.7, sy, 0.22), P(sx + 0.45, sy, 0.48)]),
    fill: Sx.sec === "ok" ? "#3B82F6" : TONE[Sx.sec],
    op: 0.85,
    s: "none",
  });
  layers.push(sec);

  // ---------- ameaças externas (cenário 5) ----------
  const attackPaths: [Pt, Pt][] = [];
  if (scn === 4 && !pronta) {
    const th = mk("ameacas", false);
    const nThreat = rec ? 2 : (sev > 0.12 ? 1 : 0) + (sev > 0.5 ? 1 : 0) + (sev > 0.85 ? 1 : 0) + (dec && rt > 15 ? 1 : 0);
    ([[20.4, 9.0], [20.4, 10.4], [19.6, 11.3], [18.4, 11.4]] as Pt[]).slice(0, nThreat).forEach((q) => {
      const blocked = rec;
      if (!blocked) attackPaths.push([P(q[0], q[1], 0.02), P(12.0, 9.25, 0.02)]);
      th.lines.push(L(P(q[0], q[1], 0.02), P(12.0, 9.25, 0.02), blocked ? "#64748B" : "#EF4444", 1.6, { dash: "4 5", off: blocked ? 0 : off, op: 0.85 }));
      const c0 = P(q[0], q[1], 0.25);
      th.dots.push(D(c0, 9, "#1A1420", { s: blocked ? "#64748B" : "#EF4444", sw: 2 }));
      th.texts.push({ x: c0[0].toFixed(1), y: (c0[1] + 4).toFixed(1), t: blocked ? "×" : "?", c: blocked ? "#94A3B8" : "#F87171", s: 12 });
    });
    layers.push(th);
  }

  // ---------- etiquetas (com resolução de sobreposição) ----------
  const tagDef: { id: MachineId; code: string; a: [number, number, number] }[] = [
    { id: "arm", code: "ARM-01", a: [1.5, 5.5, 2.6] },
    { id: "cnc1", code: "CNC-01", a: [5.0, 3.15, 2.35] },
    { id: "cnc2", code: "CNC-02", a: [8.4, 3.15, 2.35] },
    { id: "rob", code: "ROB-01", a: [11.6, 3.8, 2.5] },
    { id: "ins", code: "INS-01", a: [14.05, 5.5, 2.6] },
    { id: "est", code: "EST-01", a: [18.6, 5.55, 1.6] },
    { id: "man", code: "MAN-01", a: [3.9, 9.15, 2.0] },
    { id: "srv", code: "SRV-01", a: [9.15, 9.15, 2.4] },
    { id: "sec", code: "SEC-01", a: [11.3, 9.25, 1.4] },
  ];
  const reading = (id: MachineId): string => {
    if (pronta) return "";
    if (id === "cnc1" && scn === 0) return `${fmt(m.temp, 1)} °C`;
    if (id === "arm" && scn === 1) return `Estoque ${fmt(m.stock)}%`;
    if ((id === "cnc1" || id === "cnc2") && scn === 1 && Sx[id] !== "ok") return "sem material";
    if (id === "ins" && scn === 2) return `Defeitos ${fmt(m.defPct, 1)}%`;
    if (id === "cnc1" && scn === 2 && Sx[id] !== "ok") return "desvio dimensional";
    if (id === "cnc2" && scn === 3) return `Disp. ${fmt(m.disp)}%`;
    if (id === "man" && scn === 3 && Sx[id] !== "ok") return Sx[id] === "info" ? "peça em impressão" : "peça sem estoque";
    if (id === "srv" && scn === 4) return `${fmt(m.acessos)} acessos/min`;
    if (id === "sec" && scn === 4 && Sx[id] !== "ok") return `Risco ${fmt(m.risco)} pts`;
    return "";
  };
  const k = labelScale;
  const tags: TagBox[] = tagDef.map((d) => {
    const s = Sx[d.id];
    const a = P(d.a[0], d.a[1], d.a[2]);
    const r = reading(d.id);
    const lb = label(d.id, s);
    const w = Math.max(92, lb.length * 6.6 + 30, r.length * 8 + 22, d.code.length * 8 + 22) * k;
    const h = (r ? 52 : 36) * k;
    const isT = d.id === target && s !== "ok";
    return {
      id: d.id,
      code: d.code,
      label: lb,
      glyph: GLY[s],
      color: TONE[s],
      read: r,
      x: a[0] - w / 2,
      y: a[1] - h - 10,
      w,
      h,
      ax: a[0],
      ay: a[1],
      lc: s === "ok" ? "#33466A" : TONE[s],
      sw: isT ? 3.4 : 1.2,
      op: hl && !involved(d.id) ? 0.4 : 1,
      alarm: s === "crit",
    };
  });
  // Corrige etiquetas sobrepostas (ex.: CNC-01 e CNC-02 com leituras longas):
  // empurra para cima a etiqueta de baixo até não haver colisão.
  const order = [...tags].sort((a, b) => a.y - b.y);
  for (let i = 0; i < order.length; i++) {
    const cur = order[i]!;
    for (let j = 0; j < i; j++) {
      const o = order[j]!;
      const overlapX = cur.x < o.x + o.w + 4 && cur.x + cur.w + 4 > o.x;
      const overlapY = cur.y < o.y + o.h + 4 && cur.y + cur.h + 4 > o.y;
      if (overlapX && overlapY) {
        // desloca horizontalmente para longe da outra etiqueta
        const shift = cur.ax >= o.ax ? o.x + o.w + 6 - cur.x : o.x - 6 - (cur.x + cur.w);
        cur.x += shift;
      }
    }
  }
  // mantém a etiqueta selecionada/alvo por cima
  const tagsOrdered = [...tags].sort((a, b) => (a.id === target ? 1 : 0) - (b.id === target ? 1 : 0));

  // ---------- efeitos de cada problema (CSS: continuam visíveis com a fábrica pausada) ----------
  /** Fumaça saindo da CNC-01 superaquecida (cenário 1). */
  const smoke: { x: number; y: number; r: number; op: number; delay: number }[] = [];
  if (scn === 0 && !pronta && m.temp > 80 && !(rec && rt >= 14)) {
    const k2 = Math.min(1, (m.temp - 80) / 18);
    const top = P(5.0, 3.1, 2.15);
    for (let i = 0; i < 4; i++) smoke.push({ x: top[0] - 8 + i * 6, y: top[1], r: 6 + i, op: 0.25 + 0.45 * k2, delay: -i * 0.6 });
  }
  /** Peças reprovadas desviadas da esteira para o descarte (cenário 3). */
  const travelers: { x: number; y: number; dx: number; dy: number; c: string; size: number; dur: number; delay: number }[] = [];
  if (scn === 2 && !pronta && run && sev > 0.3) {
    const a = P(14.9, 5.5, 0.9);
    const b = P(15.07, 7.15, 0.75);
    const n = sev > 0.7 ? 3 : 2;
    for (let i = 0; i < n; i++) travelers.push({ x: a[0], y: a[1], dx: b[0] - a[0], dy: b[1] - a[1], c: "#EF4444", size: 9, dur: 1.6, delay: -i * (1.6 / n) });
  }
  /** Pacotes de ataque correndo pela rede até o servidor (cenário 5). */
  if (scn === 4 && !pronta && run) {
    attackPaths.forEach(([a, b], j) => {
      for (let i = 0; i < 2; i++) travelers.push({ x: a[0], y: a[1], dx: b[0] - a[0], dy: b[1] - a[1], c: "#F87171", size: 7, dur: 2.2, delay: -(i * 1.1 + j * 0.37) });
    });
  }

  // ---------- reação à decisão aplicada (primeiros instantes da recuperação) ----------
  const tgtTag = tags.find((tg) => tg.id === target);
  const outcome = ctx.decision ? getOption(scn, ctx.decision).status.tone : null;
  const reaction = !pronta && ctx.decision && rt > 0 && rt < 14 && tgtTag && tgtTag.op === 1 ? { x: tgtTag.ax, y: tgtTag.ay, tone: outcome } : null;

  // ---------- painel de detalhes (somente leitura) ----------
  const INFO: Record<MachineId, { name: string; func: string; tech: string; key: keyof Metrics; kl: string; rows: [string, string][] }> = {
    arm: {
      name: "Armazenamento de matéria-prima",
      func: "Guarda as barras de alumínio e alimenta a linha de produção.",
      tech: "Integração vertical · Análise de dados",
      key: "stock",
      kl: "estoque (%)",
      rows: [
        ["Estoque", `${fmt(m.stock)}%`],
        ["Autonomia", `${fmt(m.stock / 9, 1)} h`],
        ["Pedidos pendentes", String(m.pedidos)],
        ["Eficiência", `${fmt(m.eff, 1)}%`],
      ],
    },
    cnc1: {
      name: "Centro de usinagem 1",
      func: "Usina as peças principais a partir das barras de alumínio.",
      tech: "IoT · Computação em nuvem · Big Data",
      key: "temp",
      kl: "temperatura (°C)",
      rows: [
        ["Temperatura", `${fmt(m.temp, 1)} °C`],
        ["Vibração", `${fmt(m.vib, 1)} mm/s`],
        ["Eficiência", `${fmt(m.eff, 1)}%`],
        ["Sensores", "TMP-01 · VIB-01"],
      ],
    },
    cnc2: {
      name: "Centro de usinagem 2",
      func: "Faz o acabamento e troca ferramentas automaticamente.",
      tech: "Manufatura digital · Manufatura aditiva",
      key: "disp",
      kl: "disponibilidade (%)",
      rows: [
        ["Temperatura", `${fmt(61 + Math.sin(t) * 0.6, 1)} °C`],
        ["Disponibilidade", `${fmt(m.disp)}%`],
        ["Inatividade", `${fmt(m.down)} min`],
        ["Eficiência", `${fmt(m.eff, 1)}%`],
      ],
    },
    rob: {
      name: "Braço robótico de montagem",
      func: "Pega as peças usinadas na esteira e monta os conjuntos.",
      tech: "Robótica avançada",
      key: "eff",
      kl: "eficiência (%)",
      rows: [
        ["Ciclo", "12,4 s"],
        ["Torque", "62%"],
        ["Temperatura", "41 °C"],
        ["Eficiência", `${fmt(m.eff, 1)}%`],
      ],
    },
    ins: {
      name: "Inspeção por visão computacional",
      func: "Fotografa e mede cada peça; desvia as reprovadas para o descarte.",
      tech: "Robótica avançada · Big Data",
      key: "defPct",
      kl: "defeitos (%)",
      rows: [
        ["Aprovação", `${fmt(100 - m.defPct, 1)}%`],
        ["Defeitos", `${fmt(m.defPct, 1)}%`],
        ["Reprovadas", String(rej)],
        ["Câmera", "CAM-03 · 35 °C"],
      ],
    },
    est: {
      name: "Expedição de produtos acabados",
      func: "Paletiza as peças aprovadas e libera os lotes.",
      tech: "Integração vertical",
      key: "eff",
      kl: "eficiência (%)",
      rows: [
        ["Ritmo", `${fmt(m.rate)} un/h`],
        ["Pedidos pendentes", String(m.pedidos)],
        ["Lotes hoje", "14"],
        ["Eficiência", `${fmt(m.eff, 1)}%`],
      ],
    },
    man: {
      name: "Manutenção e impressão 3D",
      func: "Oficina de manutenção com impressora 3D industrial (IMP-01). Toda peça impressa passa por validação técnica.",
      tech: "Manufatura aditiva · Manufatura digital",
      key: "down",
      kl: "inatividade da CNC-02 (min)",
      rows: [
        ["Ordens abertas", scn === 3 && sev > 0.3 ? "1" : "0"],
        ["Peça crítica", scn === 3 && sev > 0.5 && !rec ? "Sem estoque" : "Disponível"],
        ["IMP-01", prog > 0 && prog < 1 ? "Imprimindo" : "Livre"],
        ["Validação", "Obrigatória"],
      ],
    },
    srv: {
      name: "Servidor MES · nuvem",
      func: "Recebe os dados dos sensores e envia as ordens de produção às máquinas.",
      tech: "Computação em nuvem · Integração de sistemas",
      key: "acessos",
      kl: "acessos não autorizados/min",
      rows: [
        ["Latência", `${fmt(m.latency)} ms`],
        ["Acessos suspeitos", `${fmt(m.acessos)}/min`],
        ["Sensores", "48 conectados"],
        ["Backup", "Nuvem · 08:00"],
      ],
    },
    sec: {
      name: "Central de segurança de rede",
      func: "Firewall e monitoramento da rede industrial.",
      tech: "Segurança digital",
      key: "risco",
      kl: "risco cibernético (pts)",
      rows: [
        ["Risco", `${fmt(m.risco)} pts`],
        ["Bloqueios", `${fmt(m.acessos * 0.6)}/min`],
        ["Segmentos isolados", rec && scn === 4 ? "1" : "0"],
        ["Regras ativas", "128"],
      ],
    },
  };
  let panel: null | { code: string; info: (typeof INFO)[MachineId]; s: MachineStatus; spark: string } = null;
  if (props.interactive && sel) {
    const info = INFO[sel];
    const vals: number[] = [];
    for (let i = 0; i < 24; i++) {
      const tt = t - 23 + i;
      let c: DecisionCtx = { decision: null, rt: 0 };
      if (ctx.decision && ctx.rt - (23 - i) >= 0) c = { decision: ctx.decision, rt: ctx.rt - (23 - i) };
      const sv = pronta ? 0 : c.decision ? sevAt(scn, tt, c) : baseSev(Math.min(tt, 85));
      vals.push(computeMetrics(scn, sv, tt, c)[info.key]);
    }
    const mn = Math.min(...vals),
      mx = Math.max(...vals),
      rg = Math.max(0.001, mx - mn);
    const spark = vals.map((v, i) => `${((i / 23) * 268).toFixed(1)},${(40 - ((v - mn) / rg) * 36).toFixed(1)}`).join(" ");
    panel = { code: tagDef.find((d) => d.id === sel)!.code, info, s: Sx[sel], spark };
  }

  const pick = (id: string) => {
    if (!props.interactive) return;
    if (!tagDef.some((d) => d.id === id)) return;
    setSel((cur) => (cur === id ? null : (id as MachineId)));
  };

  const aria =
    "Gêmeo digital isométrico da fábrica: armazenamento, usinagem, montagem robótica, inspeção, expedição, manutenção e rede de dados. " +
    tagDef.map((d) => `${d.code}: ${label(d.id, Sx[d.id]).toLowerCase()}`).join("; ");
  const frozen = props.showFrozen && !run && !pronta;
  const panelSide = props.panelSide ?? "left";

  return (
    <div className="relative w-full overflow-hidden" style={{ height: props.height, background: "#0B1324", color: "#F8FAFC" }}>
      <svg viewBox="-360 -64 990 634" preserveAspectRatio="xMidYMid meet" role="img" aria-label={aria} className="absolute inset-0 block h-full w-full">
        <g>
          <Floor scene={scene} labelSize={10.5 * Math.min(k, 1.35)} />
          {halos.map((h) => (
            <polygon
              key={h.id}
              className={h.crit ? "alarm-halo" : undefined}
              points={h.pts}
              style={{ fill: h.color, fillOpacity: h.fo, stroke: h.color, transition: "fill .6s, stroke .6s" }}
              strokeWidth={2.2}
              strokeDasharray={h.dash}
            />
          ))}
        </g>
        {layers.map((Lr, li) => (
          <g
            key={`${Lr.id}-${li}`}
            data-equipamento={Lr.id}
            onClick={Lr.clickable ? () => pick(Lr.id) : undefined}
            style={{ cursor: Lr.clickable && props.interactive ? "pointer" : "default", opacity: Lr.op, transition: "opacity .6s" }}
          >
            {Lr.lines.map((ln, i) => (
              <line key={`l${i}`} x1={ln.x1} y1={ln.y1} x2={ln.x2} y2={ln.y2} stroke={ln.c} strokeWidth={ln.w} strokeLinecap="round" strokeDasharray={ln.dash} strokeDashoffset={ln.off} opacity={ln.op} />
            ))}
            {Lr.faces.map((f, i) => (
              <polygon key={`f${i}`} points={f.pts} style={{ fill: f.fill, fillOpacity: f.op, transition: "fill .6s" }} stroke={f.s} strokeWidth={0.9} strokeLinejoin="round" />
            ))}
            {Lr.top.map((ln, i) => (
              <line key={`t${i}`} x1={ln.x1} y1={ln.y1} x2={ln.x2} y2={ln.y2} stroke={ln.c} strokeWidth={ln.w} strokeLinecap="round" strokeDasharray={ln.dash} opacity={ln.op} />
            ))}
            {Lr.dots.map((c, i) => (
              <circle key={`d${i}`} className={c.cls} cx={c.x} cy={c.y} r={c.r} style={{ fill: c.f, transition: "fill .6s" }} stroke={c.s} strokeWidth={c.sw} opacity={c.op} />
            ))}
            {Lr.texts.map((tx, i) => (
              <text key={`x${i}`} x={tx.x} y={tx.y} textAnchor="middle" fill={tx.c} fontSize={tx.s} fontWeight={700} fontFamily="JetBrains Mono, monospace">
                {tx.t}
              </text>
            ))}
          </g>
        ))}
        <g aria-hidden="true">
          {tagsOrdered
            .filter((tg) => tg.alarm && tg.op === 1)
            .map((tg) => (
              <circle key={`ring-${tg.id}`} className="alarm-ring" cx={tg.ax} cy={tg.ay} r={26 * k} fill="none" stroke={tg.color} strokeWidth={3} />
            ))}
        </g>
        <g aria-hidden="true">
          {smoke.map((sm, i) => (
            <circle key={`fumaca${i}`} className="fx-smoke" cx={sm.x} cy={sm.y} r={sm.r} fill="#94A3B8" style={{ opacity: sm.op, animationDelay: `${sm.delay}s` }} />
          ))}
          {travelers.map((tv, i) => (
            <rect
              key={`pacote${i}`}
              className="fx-travel"
              x={tv.x - tv.size / 2}
              y={tv.y - tv.size / 2}
              width={tv.size}
              height={tv.size}
              rx={2}
              fill={tv.c}
              style={{ "--dx": `${tv.dx.toFixed(1)}px`, "--dy": `${tv.dy.toFixed(1)}px`, animationDuration: `${tv.dur}s`, animationDelay: `${tv.delay}s` } as CSSProperties}
            />
          ))}
          {reaction && reaction.tone === "crit" && (
            <g key={`falha-${ctx.decision}`} className="fx-spark">
              {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
                const ang = (i / 8) * TAU;
                const r0 = 10 * k,
                  r1 = 26 * k;
                return (
                  <line
                    key={i}
                    x1={reaction.x + Math.cos(ang) * r0}
                    y1={reaction.y + 18 * k + Math.sin(ang) * r0}
                    x2={reaction.x + Math.cos(ang) * r1}
                    y2={reaction.y + 18 * k + Math.sin(ang) * r1}
                    stroke={i % 2 ? "#FBBF24" : "#EF4444"}
                    strokeWidth={3}
                    strokeLinecap="round"
                  />
                );
              })}
            </g>
          )}
          {reaction && reaction.tone !== "crit" && (
            <g key={`melhora-${ctx.decision}`}>
              {[0, 0.7].map((d) => (
                <circle
                  key={d}
                  className="fx-ring"
                  cx={reaction.x}
                  cy={reaction.y + 18 * k}
                  r={22 * k}
                  fill="none"
                  stroke={reaction.tone === "ok" ? "#4ADE80" : "#FBBF24"}
                  strokeWidth={3.5}
                  style={{ animationDelay: `${d}s` }}
                />
              ))}
              {reaction.tone === "ok" && (
                <text className="fx-pop" x={reaction.x} y={reaction.y + 26 * k} textAnchor="middle" fill="#4ADE80" fontSize={26 * k} fontWeight={800} fontFamily="Inter, sans-serif">
                  ✓
                </text>
              )}
            </g>
          )}
        </g>
        <g aria-hidden="true">
          {tagsOrdered.map((tg) => {
            const tx = tg.x + 10 * k;
            return (
              <g key={tg.id} onClick={() => pick(tg.id)} style={{ cursor: props.interactive ? "pointer" : "default", opacity: tg.op, transition: "opacity .6s" }}>
                <line x1={tg.ax} y1={tg.ay} x2={Math.min(Math.max(tg.ax, tg.x + 8), tg.x + tg.w - 8)} y2={tg.y + tg.h} stroke={tg.lc} strokeWidth={1.2} />
                <rect
                  className={tg.alarm ? "alarm-tag" : undefined}
                  x={tg.x}
                  y={tg.y}
                  width={tg.w}
                  height={tg.h}
                  rx={6}
                  fill="#0B1120"
                  fillOpacity={0.94}
                  style={{ stroke: tg.color, transition: "stroke .6s" }}
                  strokeWidth={tg.sw}
                />
                <text x={tx} y={tg.y + 15 * k} fill="#F8FAFC" fontSize={12.5 * k} fontWeight={700} fontFamily="JetBrains Mono, monospace">
                  {tg.code}
                </text>
                <text x={tx} y={tg.y + 29 * k} style={{ fill: tg.color }} fontSize={10 * k} fontWeight={700} letterSpacing={0.6} fontFamily="Inter, sans-serif">
                  {tg.glyph} {tg.label}
                </text>
                {tg.read && (
                  <text x={tx} y={tg.y + 45 * k} fill="#F8FAFC" fontSize={13 * k} fontWeight={700} fontFamily="JetBrains Mono, monospace">
                    {tg.read}
                  </text>
                )}
              </g>
            );
          })}
        </g>
      </svg>

      {props.showHint && props.interactive && (
        <div className="pointer-events-none absolute left-3 top-2.5 flex items-center gap-2 text-[11px] text-muted">
          <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" fill="none" stroke="#60A5FA" strokeWidth="1.4">
            <path d="M2 1l8 4.5-3.5 1L5 10z" />
          </svg>
          Clique em um equipamento para ver detalhes
        </div>
      )}
      {frozen && (
        <div className="absolute left-1/2 top-2.5 flex -translate-x-1/2 items-center gap-2 rounded-full border border-[#475569] bg-bg px-3 py-1.5 text-xs font-bold tracking-[.06em] text-ink-2">
          ❚❚ FÁBRICA CONGELADA
        </div>
      )}
      {panel && (
        <aside
          aria-label="Detalhes do equipamento"
          className="absolute bottom-3 flex w-[300px] flex-col gap-2.5 rounded-xl px-4 py-3.5 shadow-[0_12px_32px_rgba(0,0,0,.45)]"
          style={{ [panelSide]: 12, background: "#111A2E", border: `1px solid ${TONE[panel.s]}` }}
        >
          <div className="flex items-start gap-2.5">
            <div className="grow">
              <div className="mono text-[15px] font-bold">{panel.code}</div>
              <div className="text-[13px] text-ink-2">{panel.info.name}</div>
            </div>
            <span className="whitespace-nowrap rounded-md px-2 py-1 text-[10px] font-bold tracking-[.06em]" style={{ color: TONE[panel.s], background: TBG[panel.s] }}>
              {GLY[panel.s]} {label(sel!, panel.s)}
            </span>
            <button onClick={() => setSel(null)} aria-label="Fechar detalhes" className="h-7 w-7 rounded-md border border-line-3 bg-transparent text-sm leading-none text-muted">
              ×
            </button>
          </div>
          <div className="text-xs leading-[1.45] text-muted">{panel.info.func}</div>
          <div className="grid grid-cols-2 gap-1.5">
            {panel.info.rows.map(([kk, v]) => (
              <div key={kk} className="rounded-lg bg-bg px-2.5 py-1.5">
                <div className="text-[10px] text-muted">{kk}</div>
                <div className="mono text-sm font-bold">{v}</div>
              </div>
            ))}
          </div>
          <div>
            <div className="mb-1 text-[10px] text-muted">Tendência · {panel.info.kl}</div>
            <svg width="268" height="44" viewBox="0 0 268 44" role="img" aria-label="Tendência recente">
              <polyline points={panel.spark} fill="none" stroke={TONE[panel.s]} strokeWidth={2} strokeLinejoin="round" />
            </svg>
          </div>
          <div className="text-[11px] text-[#93C5FD]">Indústria 4.0 · {panel.info.tech}</div>
        </aside>
      )}
    </div>
  );
}

interface FloorScene {
  plate: string;
  grid: Ln[];
  zones: string[];
  labels: { x: string; y: string; t: string }[];
}

/** Piso, grade, zonas e nomes das áreas: estáticos, memorizados para não redesenhar a cada quadro. */
const Floor = memo(function Floor({ scene, labelSize }: { scene: FloorScene; labelSize: number }) {
  return (
    <>
      <polygon points={scene.plate} fill="#0E1729" stroke="#22314D" strokeWidth={1.2} />
      {scene.grid.map((g, i) => (
        <line key={i} x1={g.x1} y1={g.y1} x2={g.x2} y2={g.y2} stroke="#15223B" strokeWidth={0.8} />
      ))}
      {scene.zones.map((z, i) => (
        <polygon key={i} points={z} fill="#3B82F6" fillOpacity={0.045} stroke="#1E3358" strokeWidth={1} strokeDasharray="4 4" />
      ))}
      {scene.labels.map((l) => (
        <text key={l.t} x={l.x} y={l.y} textAnchor="middle" fill="#7184A8" fontSize={labelSize} fontWeight={700} letterSpacing={1.2} fontFamily="Inter, sans-serif">
          {l.t}
        </text>
      ))}
    </>
  );
});

export const FactoryScene = memo(FactorySceneImpl);
