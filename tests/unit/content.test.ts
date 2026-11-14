/**
 * Valida o conteúdo dos cenários (shared/content/*.json) e o padrão das alternativas:
 * tamanhos parecidos e a resposta certa em posições variadas, para que ninguém
 * acerte só pelo formato da alternativa.
 */
import { describe, expect, it } from "vitest";
import { HOME_TECHS, SCENARIOS, optionScore } from "../../shared/scenarios";
import { LETTERS, MACHINE_IDS } from "../../shared/types";

const TONES = ["ok", "warn", "crit", "off", "info"];
const RISKS = ["baixo", "médio", "alto"];

describe("conteúdo dos cenários", () => {
  it("tem 5 cenários com quatro alternativas A, B, C e D em ordem", () => {
    expect(SCENARIOS).toHaveLength(5);
    SCENARIOS.forEach((sc, i) => {
      expect(sc.n).toBe(i + 1);
      expect(sc.options.map((o) => o.letter)).toEqual([...LETTERS]);
      expect(LETTERS).toContain(sc.recommended);
      expect(MACHINE_IDS).toContain(sc.target);
    });
  });

  it("cada alternativa tem identificador único e campos válidos", () => {
    for (const sc of SCENARIOS) {
      const keys = sc.options.map((o) => o.key);
      expect(new Set(keys).size).toBe(LETTERS.length);
      for (const o of sc.options) {
        expect(o.key).toMatch(/^[a-z0-9-]+$/);
        expect(o.text.trim()).not.toBe("");
        expect(o.consequence.trim()).not.toBe("");
        expect(o.fx.trim()).not.toBe("");
        // motivo curto, exibido no telão ao lado de cada alternativa
        expect(o.why.trim()).not.toBe("");
        expect(o.why.length, `${o.key}: motivo longo demais para o telão`).toBeLessThanOrEqual(110);
        expect(RISKS).toContain(o.risk);
        expect(TONES).toContain(o.status.tone);
        for (const v of Object.values(o.parts)) {
          expect(v).toBeGreaterThanOrEqual(0);
          expect(v).toBeLessThanOrEqual(25);
        }
      }
    }
  });

  it("toda pergunta para a turma tem uma resposta esperada", () => {
    for (const sc of SCENARIOS) {
      expect(sc.script.answers, `${sc.short}: uma resposta por pergunta`).toHaveLength(sc.script.questions.length);
      for (const a of sc.script.answers) expect(a.trim()).not.toBe("");
    }
  });

  it("a recomendada é a de maior pontuação", () => {
    SCENARIOS.forEach((sc, scn) => {
      const best = Math.max(...sc.options.map((o) => optionScore(scn, o.letter)));
      expect(optionScore(scn, sc.recommended)).toBe(best);
    });
  });

  it("alternativas têm tamanho parecido e a certa não se destaca por ser mais longa", () => {
    for (const sc of SCENARIOS) {
      const lens = sc.options.map((o) => o.text.length);
      expect(Math.max(...lens) - Math.min(...lens), `${sc.short}: diferença de tamanho`).toBeLessThanOrEqual(10);
      const rec = sc.options.find((o) => o.letter === sc.recommended)!.text.length;
      const others = sc.options.filter((o) => o.letter !== sc.recommended).map((o) => o.text.length);
      expect(rec - Math.max(...others), `${sc.short}: a certa é bem mais longa`).toBeLessThanOrEqual(3);
    }
  });

  it("a resposta certa varia de posição entre os cenários", () => {
    const recs = SCENARIOS.map((sc) => sc.recommended);
    const count = (l: string) => recs.filter((r) => r === l).length;
    for (const l of LETTERS) expect(count(l), `letra ${l} é a certa vezes demais`).toBeLessThanOrEqual(2);
  });

  it("tecnologias da página inicial estão preenchidas", () => {
    expect(HOME_TECHS.length).toBeGreaterThan(0);
    for (const t of HOME_TECHS) {
      expect(t.name.trim()).not.toBe("");
      expect(t.desc.trim()).not.toBe("");
      expect(t.where.trim()).not.toBe("");
    }
  });
});
