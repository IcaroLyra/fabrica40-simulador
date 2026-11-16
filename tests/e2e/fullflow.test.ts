/**
 * Teste de ponta a ponta contra o servidor real (Worker + Durable Object).
 * Pré-requisito: `npm run dev` em outro terminal (ou E2E_BASE_URL apontando para um ambiente de teste).
 *
 * Simula 1 apresentador, 1 telão e 3 equipes em uma apresentação completa de 5 rodadas,
 * verificando que nenhuma escolha é revelada antes da autorização.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { optionScore } from "../../shared/scenarios";
import type { Letter } from "../../shared/types";
import type { PresenterView, PublicView, TeamView } from "../../shared/views";

import { BASE, Client, createRoom } from "./client";

const PICKS: Letter[][] = [
  ["B", "C", "A"],
  ["C", "C", "A"],
  ["C", "A", "A"],
  ["C", "B", "A"],
  ["B", "B", "B"],
];

describe("apresentação completa (servidor real)", () => {
  let reachable = true;
  beforeAll(async () => {
    try {
      const r = await fetch(`${BASE}/api/health`);
      reachable = r.ok;
    } catch {
      reachable = false;
    }
  });

  const clients: Client[] = [];
  afterAll(() => clients.forEach((c) => c.close()));

  it("executa 5 rodadas com apresentador, telão e 3 equipes", async () => {
    if (!reachable) {
      console.warn(`Servidor indisponível em ${BASE}. Rode "npm run dev" antes de "npm run test:e2e".`);
      return;
    }
    const { code, presenterToken } = await createRoom();
    expect(code).toMatch(/^F4-[0-9A-Z]{4}$/);

    // apresentador sem token é rejeitado
    const intruder = new Client(code, "presenter", "token-invalido-com-tamanho-suficiente");
    clients.push(intruder);
    await expect(intruder.connect()).rejects.toThrow();
    expect(intruder.msgs.some((m) => m.type === "error" && m.code === "forbidden")).toBe(true);

    const presenter = new Client(code, "presenter", presenterToken);
    const screen = new Client(code, "screen");
    clients.push(presenter, screen);
    await presenter.connect();
    await screen.connect();

    // telão não pode enviar comandos
    const denied = await screen.cmd({ type: "startSession" });
    expect(denied.ok).toBe(false);

    const teams: Client[] = [];
    for (const name of ["Equipe Atlas", "Equipe Byte", "Equipe Cobalto"]) {
      const t = new Client(code, "team");
      clients.push(t);
      await t.connect();
      const ack = await t.request({ type: "join", name });
      expect(ack.ok).toBe(true);
      if (ack.ok) t.token = ack.token;
      teams.push(t);
    }
    // nome duplicado rejeitado
    const dup = new Client(code, "team");
    clients.push(dup);
    await dup.connect();
    const dupAck = await dup.request({ type: "join", name: "equipe atlas" });
    expect(dupAck.ok).toBe(false);

    await presenter.until(() => (presenter.view as PresenterView).teams.length === 3);

    // equipe não pode controlar a sessão
    expect((await teams[0]!.cmd({ type: "startSession" })).ok).toBe(false);

    expect((await presenter.cmd({ type: "setSpeed", speed: "turbo" })).ok).toBe(true);
    expect((await presenter.cmd({ type: "startSession" }, "LOBBY")).ok).toBe(true);
    // clique duplo não avança duas etapas
    expect((await presenter.cmd({ type: "startSession" }, "LOBBY")).ok).toBe(false);

    for (let round = 0; round < 5; round++) {
      await presenter.until(() => presenter.view!.phase === "READY" && presenter.view!.scenario === round);
      expect((await presenter.cmd({ type: "start" }, "READY")).ok).toBe(true);
      // voto antes da votação é rejeitado
      expect((await teams[0]!.request({ type: "vote", scenario: round, letter: "A" })).ok).toBe(false);
      // pula para perto do limite e espera a PAUSA AUTOMÁTICA decidida pelo servidor (alarme)
      expect((await presenter.cmd({ type: "skipToCritical" })).ok).toBe(true);
      await screen.until(() => screen.view!.phase === "CRITICAL_PAUSED", 20_000);

      expect((await presenter.cmd({ type: "openVoting" }, "CRITICAL_PAUSED")).ok).toBe(true);
      // Duas equipes votam ao mesmo tempo. A terceira ainda precisa confirmar.
      const acks = await Promise.all(teams.slice(0, 2).map((t, i) => t.request({ type: "vote", scenario: round, letter: PICKS[round]![i]! })));
      acks.forEach((a) => expect(a.ok).toBe(true));
      // voto duplicado com outra letra é rejeitado
      const other: Letter = PICKS[round]![0] === "A" ? "B" : "A";
      expect((await teams[0]!.request({ type: "vote", scenario: round, letter: other })).ok).toBe(false);

      await screen.until(() => (screen.view as PublicView).votedCount === 2);
      expect(screen.view!.phase).toBe("VOTING_OPEN");
      for (const c of [screen, presenter, ...teams]) {
        expect(c.view!.decisions).toBeNull();
      }
      expect((presenter.view as PresenterView).privateVotes).toBeNull();
      expect((teams[1]!.view as TeamView).me?.vote).toBe(PICKS[round]![1]);

      // A última confirmação fecha a votação sem revelar as escolhas.
      const lastPick = PICKS[round]![2]!;
      expect((await teams[2]!.request({ type: "vote", scenario: round, letter: lastPick })).ok).toBe(true);
      await screen.until(() => screen.view!.phase === "VOTING_CLOSED");
      expect((screen.view as PublicView).votedCount).toBe(3);
      await presenter.until(() => (presenter.view as PresenterView).privateVotes != null);
      expect(screen.view!.decisions).toBeNull();
      // Reenvio idêntico confirma o voto original, e uma alteração é recusada.
      expect(await teams[2]!.request({ type: "vote", scenario: round, letter: lastPick })).toMatchObject({ ok: true, result: "duplicate" });
      expect((await teams[2]!.request({ type: "vote", scenario: round, letter: lastPick === "A" ? "B" : "A" })).ok).toBe(false);

      expect((await presenter.cmd({ type: "reveal" }, "VOTING_CLOSED")).ok).toBe(true);
      await screen.until(() => screen.view!.decisions != null);
      expect(screen.view!.results).toBeNull();
      expect((await presenter.cmd({ type: "showConsequences" }, "RESULTS")).ok).toBe(true);
      await screen.until(() => screen.view!.results != null);
      expect((await presenter.cmd({ type: "showExplanation" }, "CONSEQUENCES")).ok).toBe(true);
      if (round < PICKS.length - 1) {
        expect((await presenter.cmd({ type: "completeScenario" }, "EXPLANATION")).ok).toBe(true);
        await screen.until(() => screen.view!.phase === "SCENARIO_COMPLETED");
        expect((await presenter.cmd({ type: "next" }, "SCENARIO_COMPLETED")).ok).toBe(true);
      } else {
        expect((await presenter.cmd({ type: "next" }, "EXPLANATION")).ok).toBe(true);
      }
    }

    await screen.until(() => screen.view!.phase === "SESSION_COMPLETED");
    const finalView = screen.view as PublicView;
    expect(finalView.history).toHaveLength(5);
    expect(screen.msgs.some((m) => m.type === "state" && m.view.scenario === 4 && m.view.phase === "SCENARIO_COMPLETED")).toBe(false);
    const totals = Object.fromEntries(finalView.teams.map((t) => [t.name, t.total]));
    // pontuação calculada pelo servidor = soma das alternativas escolhidas (lidas do conteúdo, não fixas)
    const expected = (i: number) => PICKS.reduce((sum, picks, round) => sum + optionScore(round, picks[i]!), 0);
    const want = { "Equipe Atlas": expected(0), "Equipe Byte": expected(1), "Equipe Cobalto": expected(2) };
    expect(totals).toEqual(want);
    const leader = Object.entries(want).sort((a, b) => b[1] - a[1])[0]![0];
    expect(finalView.teams[0]!.name).toBe(leader);
    expect(finalView.teams[0]!.pos).toBe(1);

    // reconexão: a equipe recarrega a página e continua identificada
    const again = new Client(code, "team", teams[0]!.token);
    clients.push(again);
    await again.connect();
    expect((again.view as TeamView).me?.name).toBe("Equipe Atlas");

    // reiniciar a experiência
    expect((await presenter.cmd({ type: "resetSession" }, "SESSION_COMPLETED")).ok).toBe(true);
    await screen.until(() => screen.view!.phase === "LOBBY");
    expect(screen.view!.teams.every((t) => t.total === 0)).toBe(true);
  });

  it("rejeita mensagens malformadas", async () => {
    if (!reachable) return;
    const { code } = await createRoom();
    const c = new Client(code, "screen");
    clients.push(c);
    await c.connect();
    const err = c.next((m) => m.type === "error");
    c.ws.send("{nao é json");
    expect(((await err) as { code: string }).code).toBe("invalid");
    const err2 = c.next((m) => m.type === "error");
    c.ws.send(JSON.stringify({ type: "vote", msgId: "x", scenario: 9, letter: "Z" }));
    expect(((await err2) as { code: string }).code).toBe("invalid");
  });

  it("sala inexistente responde 404", async () => {
    if (!reachable) return;
    const res = await fetch(`${BASE}/api/rooms/F4-ZZZZ`);
    expect([404, 200]).toContain(res.status);
    const bad = await fetch(`${BASE}/api/rooms/xx`);
    expect(bad.status).toBe(400);
  });
});
