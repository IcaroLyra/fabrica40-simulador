import { describe, expect, it } from "vitest";
import {
  baseSev,
  clockLabel,
  CRIT_T,
  focusLevel,
  history,
  machineStates,
  metrics,
  metricsAfter,
  metricsAtPause,
  NO_DECISION,
  sevAt,
  warnTick,
} from "../../shared/engine";
import { SCENARIOS, optionScore } from "../../shared/scenarios";
import { LETTERS } from "../../shared/types";

describe("motor de simulação", () => {
  it("é determinístico: mesma entrada, mesma saída", () => {
    for (let scn = 0; scn < 5; scn++) {
      for (const t of [0, 10, 40, 70, 85]) {
        const a = metrics(scn, baseSev(t), t);
        const b = metrics(scn, baseSev(t), t);
        expect(a).toEqual(b);
      }
    }
  });

  it("começa em operação normal e atinge o limite crítico exatamente no tick CRIT_T", () => {
    expect(baseSev(0)).toBe(0);
    expect(baseSev(24)).toBe(0);
    expect(baseSev(CRIT_T)).toBe(1);
    SCENARIOS.forEach((sc, scn) => {
      const start = metrics(scn, baseSev(0), 0)[sc.focus.key];
      const atPause = metricsAtPause(scn)[sc.focus.key];
      expect(focusLevel(sc.focus, start)).toBe("ok");
      expect(focusLevel(sc.focus, atPause)).toBe("crit");
    });
  });

  it("superaquecimento: temperatura sobe, vibração cresce e eficiência cai de forma coerente", () => {
    const temps = [0, 30, 45, 60, 75, 85].map((t) => metrics(0, baseSev(t), t));
    const at0 = temps[0]!;
    const atCrit = temps[temps.length - 1]!;
    expect(at0.temp).toBeGreaterThan(55);
    expect(at0.temp).toBeLessThan(61);
    expect(atCrit.temp).toBeGreaterThan(95);
    expect(atCrit.vib).toBeGreaterThan(at0.vib + 5);
    expect(atCrit.eff).toBeLessThan(at0.eff - 20);
    // tendência monotônica (ignorando a pequena oscilação)
    for (let i = 2; i < temps.length; i++) expect(temps[i]!.temp).toBeGreaterThan(temps[i - 1]!.temp);
  });

  it("alerta preventivo acontece antes da pausa crítica em todos os cenários", () => {
    for (let scn = 0; scn < 5; scn++) {
      const w = warnTick(scn);
      expect(w).toBeGreaterThan(25);
      expect(w).toBeLessThan(CRIT_T);
      const f = SCENARIOS[scn]!.focus;
      expect(focusLevel(f, metrics(scn, baseSev(w), w)[f.key])).not.toBe("ok");
    }
  });

  it("estados das máquinas acompanham a severidade (verde → amarelo → vermelho)", () => {
    for (let scn = 0; scn < 5; scn++) {
      const target = SCENARIOS[scn]!.target;
      const ctx = { ...NO_DECISION, ready: false };
      expect(machineStates(scn, 0, ctx)[target]).toBe("ok");
      expect(machineStates(scn, 0.5, ctx)[target]).toBe("warn");
      expect(machineStates(scn, 1, ctx)[target]).toBe("crit");
      expect(machineStates(scn, 1, { ...ctx, ready: true })[target]).toBe("ok");
    }
  });

  it("consequências: decisão recomendada recupera, decisão de risco agrava", () => {
    SCENARIOS.forEach((sc, scn) => {
      const pause = metricsAtPause(scn)[sc.focus.key];
      const a = metricsAfter(scn, sc.recommended)[sc.focus.key];
      expect(focusLevel(sc.focus, a)).toBe("ok");
      const worst = sc.options.find((o) => o.status.tone === "crit");
      if (worst) {
        const w = metricsAfter(scn, worst.letter)[sc.focus.key];
        if (sc.focus.up) expect(w).toBeGreaterThanOrEqual(pause - 0.5);
        else expect(w).toBeLessThanOrEqual(pause + 0.5);
      }
    });
  });

  it("severidade após a decisão parte do ponto da pausa (sem saltos)", () => {
    for (let scn = 0; scn < 5; scn++) {
      for (const l of LETTERS) expect(sevAt(scn, CRIT_T, { decision: l, rt: 0 })).toBeCloseTo(1, 6);
    }
  });

  it("estoque: consumir a reserva sem repor reduz o nível mostrado na consequência", () => {
    const scenario = 1;
    const atPause = metricsAtPause(scenario).stock;
    const after = metricsAfter(scenario, "C").stock;
    expect(after).toBeLessThan(atPause);
    expect(after).toBeLessThan(5);
  });

  it("pontuação: cada componente até 25, recomendada é a maior e decisões perigosas zeram segurança", () => {
    SCENARIOS.forEach((sc, scn) => {
      const scores = sc.options.map((o) => optionScore(scn, o.letter));
      expect(Math.max(...scores)).toBe(optionScore(scn, sc.recommended));
      for (const o of sc.options) {
        for (const v of Object.values(o.parts)) {
          expect(v).toBeGreaterThanOrEqual(0);
          expect(v).toBeLessThanOrEqual(25);
        }
      }
    });
    // decisões perigosas para pessoas/sistemas
    const byKey = (scn: number, key: string) => SCENARIOS[scn]!.options.find((o) => o.key === key)!;
    expect(byKey(0, "continuar").parts.seguranca).toBe(0);
    expect(byKey(3, "impressao-sem-teste").parts.seguranca).toBe(0);
  });

  it("histórico tem 60 pontos e termina no valor atual", () => {
    const h = history(0, "temp", 70, NO_DECISION);
    expect(h).toHaveLength(60);
    expect(h[59]).toBeCloseTo(metrics(0, baseSev(70), 70).temp, 6);
  });

  it("relógio simulado começa às 08:00 e chega a 08:21 no limite crítico", () => {
    expect(clockLabel(0)).toBe("08:00:00");
    expect(clockLabel(CRIT_T, false)).toBe("08:21");
  });
});
