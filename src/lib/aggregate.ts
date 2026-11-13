import { metrics, metricsAtPause } from "../../shared/engine";
import { focusLevel } from "../../shared/engine";
import { getOption, getScenario } from "../../shared/scenarios";
import type { Letter, MetricKey, ScoreParts } from "../../shared/types";
import type { PublicView } from "../../shared/views";

export interface TeamAggregate {
  teamId: string;
  parts: ScoreParts;
  rounds: number;
  picks: Record<number, Letter | null>;
  effAvg: number | null;
  costK: number;
  risky: number;
  series: number[];
}

/** Agregados por equipe a partir das rodadas já reveladas (placar e ranking final). */
export function aggregate(v: PublicView): Record<string, TeamAggregate> {
  const out: Record<string, TeamAggregate> = {};
  for (const t of v.teams) {
    const agg: TeamAggregate = { teamId: t.id, parts: { produtividade: 0, custo: 0, qualidade: 0, seguranca: 0 }, rounds: 0, picks: {}, effAvg: null, costK: 0, risky: 0, series: [] };
    let effSum = 0;
    let effN = 0;
    let acc = 0;
    for (const r of v.history) {
      const l = r.picks[t.id] ?? null;
      agg.picks[r.scenario] = l;
      agg.rounds++;
      if (l) {
        const o = getOption(r.scenario, l);
        agg.parts.produtividade += o.parts.produtividade;
        agg.parts.custo += o.parts.custo;
        agg.parts.qualidade += o.parts.qualidade;
        agg.parts.seguranca += o.parts.seguranca;
        effSum += o.effAfter;
        effN++;
        agg.costK += o.costK;
        if (o.risk === "alto") agg.risky++;
      }
      acc += r.points[t.id] ?? 0;
      agg.series.push(acc);
    }
    agg.effAvg = effN ? effSum / effN : null;
    out[t.id] = agg;
  }
  return out;
}

/** Nível (cor) de um indicador qualquer: o indicador em foco usa os limites do cenário. */
export function metricLevel(scn: number, key: MetricKey, value: number): "ok" | "warn" | "crit" {
  const sc = getScenario(scn);
  if (key === sc.focus.key) return focusLevel(sc.focus, value);
  const start = metrics(scn, 0, 0)[key];
  const pause = metricsAtPause(scn)[key];
  const range = pause - start;
  if (Math.abs(range) < 1e-6) return "ok";
  const frac = (value - start) / range;
  return frac > 0.85 ? "crit" : frac > 0.4 ? "warn" : "ok";
}
