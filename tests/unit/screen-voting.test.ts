/**
 * FINAL-001 — Rodapé da votação no telão (/telao/:codigo).
 *
 * O texto antigo ("votos ocultos até o encerramento") sugeria que o telão mostraria
 * as escolhas ao encerrar a votação. A regra real: as escolhas individuais só
 * aparecem no telão depois do comando explícito "Revelar decisões" do apresentador.
 */
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CRIT_T } from "../../shared/engine";
import { createRoomState, RoomCore } from "../../shared/room";
import { getScenario } from "../../shared/scenarios";
import { PHASE_ORDER, SPEED_TICK_MS, type Phase } from "../../shared/types";
import { publicView, type PublicView } from "../../shared/views";
import { SCREEN_VOTING_FOOTER, screenVotingFooter } from "../../src/lib/phases";
import { Screen } from "../../src/pages/ScreenPage";

const OLD_TEXT = /até o encerramento/i;

function room() {
  let now = 1_000_000;
  let id = 0;
  const clock = { advance: (ms: number) => (now += ms), get: () => now };
  const core = new RoomCore(createRoomState({ code: "F4-TEST", mode: "live", className: "Turma", presenterHash: "h", now }), {
    now: () => now,
    randomId: () => `t${++id}`,
    randomCode: () => "123456",
  });
  const a = core.join("Equipe Atlas", "ha");
  const b = core.join("Equipe Byte", "hb");
  const c = core.join("Equipe Delta", "hc"); // inicial "D": não colide com as letras A/B/C
  core.command({ type: "startSession" });
  core.command({ type: "start" });
  clock.advance(CRIT_T * SPEED_TICK_MS.normal + 10);
  core.advance();
  expect(core.state.phase).toBe("CRITICAL_PAUSED");
  const online = new Set([a.id, b.id, c.id]);
  return { core, clock, a, b, c, view: () => publicView(core.state, online, clock.get()) };
}

function render(v: PublicView): string {
  return renderToStaticMarkup(createElement(Screen, { v, offset: 0, status: "open", join: null }));
}

/** Texto visível do rodapé da votação (data-testid="voting-footer"), ou null se não houver. */
function footer(html: string): string | null {
  const m = html.match(/data-testid="voting-footer"[^>]*>([\s\S]*?)<\/span>/);
  return m ? m[1]!.replace(/<!-- -->/g, "").replace(/\s+/g, " ").trim() : null;
}

/** Marcadores que só existem quando o telão exibe a escolha individual de uma equipe. */
function exposesPicks(html: string, v: PublicView): boolean {
  return /REVELANDO AS DECISÕES|DECISÕES REVELADAS/.test(html) || v.decisions != null;
}

describe("rodapé da votação no telão (FINAL-001)", () => {
  it("texto por fase: aberta, encerrada e nenhum rodapé de votação após a revelação", () => {
    expect(screenVotingFooter("VOTING_OPEN")).toBe("Os votos ficam ocultos até a revelação.");
    expect(screenVotingFooter("VOTING_CLOSED")).toBe("Votação encerrada. Aguardando o apresentador revelar as decisões.");
    for (const p of PHASE_ORDER.filter((x) => x !== "VOTING_OPEN" && x !== "VOTING_CLOSED")) expect(screenVotingFooter(p as Phase)).toBeNull();
    for (const t of Object.values(SCREEN_VOTING_FOOTER)) expect(t).not.toMatch(OLD_TEXT);
  });

  it("votação aberta: rodapé correto e nenhuma escolha exposta, mesmo com votos registrados", () => {
    const r = room();
    r.core.command({ type: "openVoting" });
    r.core.vote(r.a.id, 0, "C");
    r.core.vote(r.b.id, 0, "C");
    const v = r.view();
    const html = render(v);
    expect(footer(html)).toBe(`A fábrica segue congelada · ${SCREEN_VOTING_FOOTER.open}`);
    expect(html).not.toMatch(OLD_TEXT);
    expect(html).toContain("2 de 3 equipes já votaram");
    expect(exposesPicks(html, v)).toBe(false);
    // a visão pública não carrega a letra votada por ninguém
    expect(JSON.stringify(v)).not.toMatch(/"letter"|"C"/);
  });

  it("votação encerrada: aguarda o apresentador e continua sem expor escolhas", () => {
    const r = room();
    r.core.command({ type: "openVoting" });
    r.core.vote(r.a.id, 0, "A");
    r.core.vote(r.b.id, 0, "B");
    r.core.vote(r.c.id, 0, "C");
    r.core.command({ type: "closeVoting" });
    const v = r.view();
    const html = render(v);
    expect(v.phase).toBe("VOTING_CLOSED");
    expect(footer(html)).toBe(`A fábrica segue congelada · ${SCREEN_VOTING_FOOTER.closed}`);
    expect(html).toContain("VOTAÇÃO ENCERRADA · AGUARDANDO REVELAÇÃO");
    expect(html).not.toMatch(OLD_TEXT);
    expect(html).not.toContain(SCREEN_VOTING_FOOTER.open);
    expect(exposesPicks(html, v)).toBe(false);
    expect(v.decisions).toBeNull();
    expect(JSON.stringify(v)).not.toMatch(/"letter"/);
  });

  it("após o comando de revelar: mostra as decisões, sem rodapé de votação nem mensagem de votos ocultos", () => {
    const r = room();
    r.core.command({ type: "openVoting" });
    r.core.vote(r.a.id, 0, "A");
    r.core.vote(r.b.id, 0, "B");
    r.core.command({ type: "closeVoting" });
    r.core.command({ type: "reveal" });
    const v = r.view();
    const html = render(v);
    expect(v.phase).toBe("RESULTS");
    expect(footer(html)).toBeNull();
    expect(html).not.toMatch(/ocultos|Aguardando o apresentador revelar/);
    expect(html).toMatch(/REVELANDO AS DECISÕES|DECISÕES REVELADAS/);
    expect(v.decisions).toEqual([
      { teamId: r.a.id, letter: "A" },
      { teamId: r.b.id, letter: "B" },
      { teamId: r.c.id, letter: null },
    ]);
  });

  it("nenhuma fase anterior à revelação expõe escolhas no telão", () => {
    const r = room();
    const seen: Phase[] = [];
    const check = () => {
      const v = r.view();
      const html = render(v);
      seen.push(v.phase);
      expect(exposesPicks(html, v)).toBe(false);
      expect(html).not.toMatch(OLD_TEXT);
    };
    check(); // CRITICAL_PAUSED
    r.core.command({ type: "openVoting" });
    check();
    r.core.vote(r.a.id, 0, "B");
    check();
    r.core.command({ type: "closeVoting" });
    check();
    expect(seen).toEqual(["CRITICAL_PAUSED", "VOTING_OPEN", "VOTING_OPEN", "VOTING_CLOSED"]);
    // a pergunta da rodada continua visível durante a votação
    expect(render(r.view())).toContain(getScenario(0).question.replace(/&/g, "&amp;").replace(/"/g, "&quot;").slice(0, 20));
  });
});
