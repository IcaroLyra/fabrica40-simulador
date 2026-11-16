/**
 * Identidade das equipes (BUG-002) e revisão defensiva de autorização, contra o
 * servidor real (Worker + Durable Object). Pré-requisito: `npm run dev`.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { optionScore } from "../../shared/scenarios";
import type { Letter } from "../../shared/types";
import type { PresenterView, PublicView, TeamView } from "../../shared/views";
import { BASE, Client, createRoom, serverReachable, WS_BASE } from "./client";

let reachable = true;
const clients: Client[] = [];
beforeAll(async () => {
  reachable = await serverReachable();
  if (!reachable) console.warn(`Servidor indisponível em ${BASE}. Rode "npm run dev" antes de "npm run test:e2e".`);
});
afterAll(() => clients.forEach((c) => c.close()));

async function connect(code: string, role: "presenter" | "screen" | "team" | "follow", token?: string) {
  const c = new Client(code, role, token);
  clients.push(c);
  await c.connect();
  return c;
}

async function joinTeam(code: string, name: string) {
  const c = await connect(code, "team");
  const ack = await c.request({ type: "join", name });
  expect(ack.ok).toBe(true);
  if (ack.ok) c.token = ack.token;
  await c.until(() => (c.view as TeamView).me?.name === name);
  return c;
}

/** Sala com 3 equipes e votação aberta na rodada 1. */
async function roomAtVoting() {
  const { code, presenterToken } = await createRoom();
  const presenter = await connect(code, "presenter", presenterToken);
  const screen = await connect(code, "screen");
  const alfa = await joinTeam(code, "Alfa");
  const beta = await joinTeam(code, "Beta");
  const gama = await joinTeam(code, "Gama");
  expect((await presenter.cmd({ type: "setSpeed", speed: "turbo" })).ok).toBe(true);
  expect((await presenter.cmd({ type: "startSession" }, "LOBBY")).ok).toBe(true);
  expect((await presenter.cmd({ type: "start" }, "READY")).ok).toBe(true);
  expect((await presenter.cmd({ type: "skipToCritical" })).ok).toBe(true);
  await screen.until(() => screen.view!.phase === "CRITICAL_PAUSED", 20_000);
  return { code, presenterToken, presenter, screen, alfa, beta, gama };
}

describe("identidade das equipes (BUG-002)", () => {
  it("Testes A/B: cada equipe recupera o próprio voto ao recarregar durante a votação", async () => {
    if (!reachable) return;
    const { code, presenter, screen, alfa, beta, gama } = await roomAtVoting();
    expect((await presenter.cmd({ type: "openVoting" }, "CRITICAL_PAUSED")).ok).toBe(true);
    const picks: [Client, string, Letter][] = [
      [alfa, "Alfa", "A"],
      [beta, "Beta", "B"],
    ];
    for (const [c, , l] of picks) expect((await c.request({ type: "vote", scenario: 0, letter: l })).ok).toBe(true);
    await screen.until(() => (screen.view as PublicView).votedCount === 2);

    // "recarregar" = nova conexão com o token daquela aba (Gama foi a última a entrar)
    for (const [c, name, l] of picks) {
      c.close();
      const again = await connect(code, "team", c.token);
      const me = (again.view as TeamView).me;
      expect(me?.name).toBe(name);
      expect(me?.vote).toBe(l);
      // reenviar o mesmo voto não altera o total; trocar é rejeitado
      const dup = await again.request({ type: "vote", scenario: 0, letter: l });
      expect(dup.ok && dup.result).toBe("duplicate");
      expect((await again.request({ type: "vote", scenario: 0, letter: l === "A" ? "B" : "A" })).ok).toBe(false);
    }
    expect((screen.view as PublicView).votedCount).toBe(2);
    expect(screen.view!.phase).toBe("VOTING_OPEN");
    // escolhas continuam ocultas para o telão e o apresentador
    expect(screen.view!.decisions).toBeNull();
    expect((presenter.view as PresenterView).privateVotes).toBeNull();

    expect((await gama.request({ type: "vote", scenario: 0, letter: "C" })).ok).toBe(true);
    await screen.until(() => screen.view!.phase === "VOTING_CLOSED");
    expect(screen.view!.decisions).toBeNull();
  });

  it("Teste C: recuperação oficial preserva equipe e pontos e invalida o aparelho antigo", async () => {
    if (!reachable) return;
    const { code, presenter, screen, alfa, beta } = await roomAtVoting();
    expect((await presenter.cmd({ type: "openVoting" }, "CRITICAL_PAUSED")).ok).toBe(true);
    expect((await alfa.request({ type: "vote", scenario: 0, letter: "A" })).ok).toBe(true);
    // Gama não vota
    expect((await beta.request({ type: "vote", scenario: 0, letter: "B" })).ok).toBe(true);
    expect((await presenter.cmd({ type: "closeVoting" }, "VOTING_OPEN")).ok).toBe(true);
    expect((await presenter.cmd({ type: "reveal" }, "VOTING_CLOSED")).ok).toBe(true);
    expect((await presenter.cmd({ type: "showConsequences" }, "RESULTS")).ok).toBe(true);
    await screen.until(() => screen.view!.results != null);
    const totals = Object.fromEntries(screen.view!.teams.map((t) => [t.name, t.total]));
    expect(totals).toEqual({ Alfa: optionScore(0, "A"), Beta: optionScore(0, "B"), Gama: 0 });

    const alfaId = (alfa.view as TeamView).me!.id;
    expect((await presenter.cmd({ type: "issueReconnect", teamId: alfaId })).ok).toBe(true);
    await presenter.until(() => !!(presenter.view as PresenterView).reconnect[alfaId]);
    const rcode = (presenter.view as PresenterView).reconnect[alfaId]!.code;
    // o código nunca aparece para telão ou equipes
    expect(JSON.stringify(screen.view)).not.toContain(rcode);
    expect(JSON.stringify(beta.view)).not.toContain(rcode);

    const novo = await connect(code, "team");
    const ack = await novo.request({ type: "reclaim", name: "alfa", code: rcode });
    expect(ack.ok).toBe(true);
    if (ack.ok) novo.token = ack.token;
    await novo.until(() => (novo.view as TeamView).me?.id === alfaId);
    expect(novo.view!.teams.find((t) => t.id === alfaId)?.total).toBe(optionScore(0, "A"));
    // celular antigo perdeu o acesso
    await alfa.until(() => alfa.msgs.some((m) => m.type === "error" && m.code === "token_invalid"));
    const velho = await connect(code, "team", alfa.token);
    expect((velho.view as TeamView).me).toBeNull();
    expect(velho.msgs.some((m) => m.type === "error" && m.code === "token_invalid")).toBe(true);
    // o código é de uso único
    const outro = await connect(code, "team");
    expect((await outro.request({ type: "reclaim", name: "Alfa", code: rcode })).ok).toBe(false);
  });

  it("Teste E: token inválido, voto em nome de outra equipe e força bruta no código são recusados", async () => {
    if (!reachable) return;
    const { code, presenter, screen, alfa, beta } = await roomAtVoting();
    expect((await presenter.cmd({ type: "openVoting" }, "CRITICAL_PAUSED")).ok).toBe(true);

    const falso = await connect(code, "team", "token-inventado-com-tamanho-suficiente");
    expect((falso.view as TeamView).me).toBeNull();
    expect(falso.msgs.some((m) => m.type === "error" && m.code === "token_invalid")).toBe(true);
    expect((await falso.request({ type: "vote", scenario: 0, letter: "A" })).ok).toBe(false);

    // campo extra "teamId" é ignorado: o voto vale para a equipe autenticada na conexão
    const betaId = (beta.view as TeamView).me!.id;
    expect((await alfa.request({ type: "vote", scenario: 0, letter: "C", teamId: betaId })).ok).toBe(true);
    await beta.until(() => (beta.view as TeamView).votedCount === 1);
    expect((beta.view as TeamView).me?.vote).toBeNull();
    expect((alfa.view as TeamView).me?.vote).toBe("C");

    // nome de outra equipe não basta para assumir a identidade
    expect((await falso.request({ type: "join", name: "Beta" })).ok).toBe(false);
    expect((await falso.request({ type: "reclaim", name: "Beta", code: "000000" })).ok).toBe(false);

    // 5 tentativas erradas invalidam o código emitido
    expect((await presenter.cmd({ type: "issueReconnect", teamId: betaId })).ok).toBe(true);
    await presenter.until(() => !!(presenter.view as PresenterView).reconnect[betaId]);
    const real = (presenter.view as PresenterView).reconnect[betaId]!.code;
    const wrong = real === "999999" ? "999998" : "999999";
    for (let i = 0; i < 5; i++) expect((await falso.request({ type: "reclaim", name: "Beta", code: wrong })).ok).toBe(false);
    expect((await falso.request({ type: "reclaim", name: "Beta", code: real })).ok).toBe(false);
    await presenter.until(() => !(presenter.view as PresenterView).reconnect[betaId]);
    expect((screen.view as PublicView).votedCount).toBe(1);
  });
});

describe("autorização e sigilo (revisão defensiva)", () => {
  it("modo acompanhar: com a chave vê só a visão pública e não controla; chave errada é recusada", async () => {
    if (!reachable) return;
    const { code, presenter, screen } = await roomAtVoting();
    const key = (presenter.view as PresenterView).followKey;
    expect(typeof key).toBe("string");
    // a chave só existe na visão do apresentador
    expect(JSON.stringify(screen.view)).not.toContain(key!);

    const grupo = await connect(code, "follow", key!);
    expect(grupo.view!.role).toBe("screen");
    expect(JSON.stringify(grupo.view)).not.toContain(key!);
    expect((grupo.view as PresenterView).privateVotes).toBeUndefined();
    // não pula etapas: comandos são recusados pelo servidor
    const tentativa = await grupo.cmd({ type: "openVoting" }, "CRITICAL_PAUSED");
    expect(tentativa.ok).toBe(false);
    expect(presenter.view!.phase).toBe("CRITICAL_PAUSED");
    // acompanha as mudanças feitas pelo apresentador
    expect((await presenter.cmd({ type: "openVoting" }, "CRITICAL_PAUSED")).ok).toBe(true);
    await grupo.until(() => grupo.view!.phase === "VOTING_OPEN");

    // chave errada (no formato certo), malformada ou ausente: conexão recusada
    const falso = new Client(code, "follow", "x".repeat(key!.length));
    clients.push(falso);
    await expect(falso.connect()).rejects.toThrow(/inválido/);
    const malformado = new Client(code, "follow", "curta");
    clients.push(malformado);
    await expect(malformado.connect()).rejects.toThrow(/inválid/);
    const semChave = new Client(code, "follow");
    clients.push(semChave);
    await expect(semChave.connect()).rejects.toThrow();
  });

  it("somente o apresentador autenticado controla a sala (telão, monitor público e equipes não)", async () => {
    if (!reachable) return;
    const { code, presenterToken, presenter, screen, alfa } = await roomAtVoting();
    const other = await createRoom();
    // credencial de outra sala não serve
    const intruso = new Client(code, "presenter", other.presenterToken);
    clients.push(intruso);
    await expect(intruso.connect()).rejects.toThrow();
    expect(intruso.msgs.some((m) => m.type === "error" && m.code === "forbidden")).toBe(true);

    const cmds = [
      { type: "openVoting" },
      { type: "closeVoting" },
      { type: "reveal" },
      { type: "showConsequences" },
      { type: "resetSession" },
      { type: "issueReconnect", teamId: (alfa.view as TeamView).me!.id },
      { type: "removeTeam", teamId: (alfa.view as TeamView).me!.id },
      { type: "skipToCritical" },
    ];
    for (const c of [screen, alfa]) {
      for (const cmd of cmds) {
        const ack = await c.cmd(cmd);
        expect(ack.ok, `${c.role} ${cmd.type}`).toBe(false);
        if (!ack.ok) expect(ack.code).toBe("forbidden");
      }
    }
    expect(screen.view!.phase).toBe("CRITICAL_PAUSED");

    // conexão sem identificação (hello) não vota nem comanda
    const raw = new WebSocket(`${WS_BASE}/api/rooms/${code}/ws`);
    await new Promise<void>((res) => (raw.onopen = () => res()));
    const replies: { code?: string }[] = [];
    raw.onmessage = (ev) => replies.push(JSON.parse(String(ev.data)) as { code?: string });
    raw.send(JSON.stringify({ type: "cmd", msgId: "x1", cmd: { type: "openVoting" } }));
    raw.send(JSON.stringify({ type: "vote", msgId: "x2", scenario: 0, letter: "A" }));
    await new Promise((r) => setTimeout(r, 400));
    expect(replies.filter((r) => r.code === "unauthenticated")).toHaveLength(2);
    raw.close();

    // apresentador recarrega durante a pausa e continua controlando
    presenter.close();
    const p2 = await connect(code, "presenter", presenterToken);
    expect(p2.view!.phase).toBe("CRITICAL_PAUSED");
    expect((await p2.cmd({ type: "openVoting" }, "CRITICAL_PAUSED")).ok).toBe(true);
    // telão recarrega durante a rodada e acompanha a etapa atual
    screen.close();
    const s2 = await connect(code, "screen");
    expect(s2.view!.phase).toBe("VOTING_OPEN");
  });

  it("nenhum segredo ou escolha vaza nas visões públicas; votos fora da votação são recusados", async () => {
    if (!reachable) return;
    const { presenterToken, presenter, screen, alfa, beta, gama } = await roomAtVoting();
    expect((await presenter.cmd({ type: "openVoting" }, "CRITICAL_PAUSED")).ok).toBe(true);
    await alfa.request({ type: "vote", scenario: 0, letter: "A" });
    await beta.request({ type: "vote", scenario: 0, letter: "B" });
    await screen.until(() => (screen.view as PublicView).votedCount === 2);
    for (const c of [screen, alfa, beta, gama]) {
      const json = JSON.stringify(c.view);
      for (const secret of [presenterToken, alfa.token!, beta.token!, gama.token!]) expect(json).not.toContain(secret);
      expect(json).not.toMatch(/tokenHash|presenterHash/);
      expect(c.view!.decisions).toBeNull();
      expect(c.view!.results).toBeNull();
    }
    expect((gama.view as TeamView).me?.vote).toBeNull();
    // voto para outra rodada
    expect((await gama.request({ type: "vote", scenario: 1, letter: "A" })).ok).toBe(false);
    expect((await presenter.cmd({ type: "closeVoting" }, "VOTING_OPEN")).ok).toBe(true);
    const late = await gama.request({ type: "vote", scenario: 0, letter: "C" });
    expect(late.ok).toBe(false);
    if (!late.ok) expect(late.code).toBe("voting_closed");
    // após encerrar: apresentador vê, telão ainda não
    await presenter.until(() => (presenter.view as PresenterView).privateVotes != null);
    expect(screen.view!.decisions).toBeNull();
  });

  it("criação de sala recusa origem de terceiros e código inválido recebe erro claro", async () => {
    if (!reachable) return;
    const evil = await fetch(`${BASE}/api/rooms`, { method: "POST", headers: { "content-type": "application/json", Origin: "https://malicioso.exemplo" }, body: "{}" });
    expect(evil.status).toBe(403);
    const ok = await fetch(`${BASE}/api/rooms`, { method: "POST", headers: { "content-type": "application/json", Origin: BASE }, body: "{}" });
    expect(ok.status).toBe(201);
    const missing = await fetch(`${BASE}/api/rooms/F4-ZZZZ`);
    expect(missing.status).toBe(404);
    expect(((await missing.json()) as { error: string }).error).toMatch(/não encontrada/);
  });
});
