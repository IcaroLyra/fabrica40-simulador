/**
 * BUG-003 — O celular não pode prometer que a votação abre sozinha: quem libera é o apresentador.
 */
import { describe, expect, it } from "vitest";
import { TEAM_STAGE_TEXT, teamStage } from "../../src/lib/phases";
import { PHASE_ORDER } from "../../shared/types";

describe("mensagens de espera das equipes (BUG-003)", () => {
  it("nenhuma mensagem afirma abertura automática da votação", () => {
    for (const { tag, text } of Object.values(TEAM_STAGE_TEXT)) {
      expect(`${tag} ${text}`).not.toMatch(/automaticamente|abre aqui/i);
    }
  });

  it("antes da votação, a espera cita a liberação pelo apresentador", () => {
    for (const st of ["ready", "running", "warning", "manualPause", "paused"] as const) {
      expect(TEAM_STAGE_TEXT[st].text).toContain("A votação aparecerá aqui quando o apresentador liberar.");
    }
  });

  it("diferencia simulação, problema, espera, votação aberta, voto registrado e resultados", () => {
    const f = { voted: false, manualPause: false };
    expect(teamStage("RUNNING", f)).toBe("running");
    expect(teamStage("WARNING", f)).toBe("warning");
    expect(teamStage("RUNNING", { ...f, manualPause: true })).toBe("manualPause");
    expect(teamStage("CRITICAL_PAUSED", f)).toBe("paused");
    expect(teamStage("VOTING_OPEN", f)).toBe("votingOpen");
    expect(teamStage("VOTING_OPEN", { ...f, voted: true })).toBe("voted");
    expect(teamStage("VOTING_CLOSED", f)).toBe("votingClosed");
    const tags = new Set(Object.values(TEAM_STAGE_TEXT).map((x) => x.tag));
    expect(tags.size).toBe(Object.keys(TEAM_STAGE_TEXT).length);
    for (const p of PHASE_ORDER) teamStage(p, f); // cobre todas as fases sem erro
  });
});
