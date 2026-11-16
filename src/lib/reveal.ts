/**
 * Coreografia das revelações (decisões, placar e ranking final).
 * Os tempos são calculados no cliente a partir do momento em que a etapa começou,
 * então telão e celulares ficam sincronizados sem tráfego extra.
 * Com "movimento reduzido" ativado, tudo aparece imediatamente.
 */
import { useEffect, useRef, useState } from "react";

function prefersReducedMotion(): boolean {
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
}

/**
 * Início de cada revelação, guardado por chave neste navegador. Assim, quando o celular abre o telão
 * (ou o fecha e reabre) no meio da revelação, o novo relógio continua de onde o anterior estava,
 * em vez de recomeçar a contagem do zero. Entradas antigas expiram e permitem repetir a cena.
 */
const REVEAL_STARTS = new Map<string, number>();

/**
 * Identidade de uma revelação: sala, rodada e a tentativa (momento em que a votação abriu). Telão e celular
 * usam a mesma chave; repetir a rodada abre uma nova votação, então a cena toca de novo do começo.
 */
export function revealKey(code: string, scenario: number, attempt: number | null, kind: "results" | "placar" | "final", extra = ""): string {
  return `${code}-${scenario}-${attempt ?? 0}-${kind}${extra}`;
}
const REVEAL_TTL_MS = 10 * 60 * 1000;

function sharedStart(key: string, claim: boolean): number {
  const now = performance.now();
  const prev = REVEAL_STARTS.get(key);
  const start = prev !== undefined && now - prev >= 0 && now - prev < REVEAL_TTL_MS ? prev : now;
  if (claim) REVEAL_STARTS.set(key, start);
  return start;
}

/** Milissegundos desde que `key` mudou. Para de atualizar depois de `durationMs`. */
export function useElapsed(key: string, durationMs: number): number {
  const [elapsed, setElapsed] = useState(() => (prefersReducedMotion() ? Number.POSITIVE_INFINITY : performance.now() - sharedStart(key, false)));
  const start = useRef(0);
  useEffect(() => {
    if (prefersReducedMotion()) {
      setElapsed(Number.POSITIVE_INFINITY);
      return;
    }
    start.current = sharedStart(key, true);
    setElapsed(performance.now() - start.current);
    let raf = 0;
    let last = 0;
    const loop = (ts: number) => {
      const e = ts - start.current;
      if (ts - last > 33 || e >= durationMs) {
        last = ts;
        setElapsed(e);
      }
      if (e < durationMs) raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [key, durationMs]);
  return elapsed;
}

/** Valor animado de `from` até `to` começando em `startMs`, com duração `durMs`. */
export function countUp(from: number, to: number, elapsed: number, startMs: number, durMs = 900): number {
  if (elapsed <= startMs) return from;
  const p = Math.min(1, (elapsed - startMs) / durMs);
  const eased = 1 - Math.pow(1 - p, 3);
  return Math.round(from + (to - from) * eased);
}

/** Revelação das decisões: contagem regressiva e cartas viradas uma a uma. */
export function decisionsPlan(n: number) {
  const intro = 3200;
  const step = Math.max(650, Math.min(1400, 4200 / Math.max(1, n)));
  const flipAt = (i: number) => intro + i * step;
  const barsAt = intro + n * step + 500;
  return { intro, step, flipAt, barsAt, total: barsAt + 1800 };
}

/** Placar: grupos (empates juntos) revelados do último ao primeiro, com pausa antes do líder. */
export function scoreboardPlan(groups: number) {
  const intro = 1600;
  const step = 1300;
  const leaderPause = 2000;
  // índice 0 = último colocado; o último grupo (líder) recebe uma pausa extra de suspense
  const groupAt = (g: number) => intro + g * step + (g === groups - 1 && groups > 1 ? leaderPause : 0);
  const suspenseFrom = intro + (groups - 1) * step;
  return { intro, groupAt, suspenseFrom, total: groupAt(groups - 1) + 2600 };
}

/** Ranking final: 3º, 2º, rufar de tambores, 1º com confete, depois o restante. */
export function finalPlan() {
  return { third: 1200, second: 2800, drum: 4200, first: 6600, rest: 7800, total: 10_500 };
}

/**
 * Pódio do ranking final (BUG-004). A revelação é feita por POSIÇÃO (empates juntos)
 * e cada equipe aparece já com o total final calculado pelo servidor — nunca com um
 * valor intermediário que possa ser confundido com a pontuação definitiva.
 */
export function podiumRevealAt(pos: number, plan = finalPlan()): number {
  return pos <= 1 ? plan.first : pos === 2 ? plan.second : plan.third;
}

export function podiumSlot(team: { pos: number; total: number }, elapsed: number, plan = finalPlan()): { shown: boolean; points: number | null } {
  const shown = elapsed >= podiumRevealAt(team.pos, plan);
  return { shown, points: shown ? team.total : null };
}

/** Placar entre rodadas: grupos de posição revelados do último ao primeiro, com o total já consolidado. */
export function scoreboardSlot(team: { pos: number; total: number }, positionsDesc: number[], elapsed: number): { shown: boolean; points: number | null } {
  const plan = scoreboardPlan(positionsDesc.length);
  const shown = elapsed >= plan.groupAt(positionsDesc.indexOf(team.pos));
  return { shown, points: shown ? team.total : null };
}
