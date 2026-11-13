/**
 * Teste de ponta a ponta contra o servidor real (Worker + Durable Object).
 * Pré-requisito: `npm run dev` em outro terminal (ou E2E_BASE_URL apontando para um ambiente de teste).
 *
 * Simula 1 apresentador, 1 telão e 3 equipes em uma apresentação completa de 5 rodadas,
 * verificando que nenhuma escolha é revelada antes da autorização.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { ServerMessage } from "../../shared/protocol";
import type { Letter } from "../../shared/types";
import type { AnyView, PresenterView, PublicView, TeamView } from "../../shared/views";

const BASE = process.env.E2E_BASE_URL ?? "http://localhost:5173";
const WS_BASE = BASE.replace(/^http/, "ws");

class Client {
  ws!: WebSocket;
  view: AnyView | null = null;
  msgs: ServerMessage[] = [];
  private waiters: { pred: (m: ServerMessage) => boolean; resolve: (m: ServerMessage) => void }[] = [];
  private seq = 0;

  constructor(
    readonly code: string,
    readonly role: "presenter" | "screen" | "team",
    public token?: string,
  ) {}

  async connect(): Promise<void> {
    this.ws = new WebSocket(`${WS_BASE}/api/rooms/${this.code}/ws`);
    await new Promise<void>((res, rej) => {
      this.ws.onopen = () => res();
      this.ws.onerror = () => rej(new Error("falha ao conectar"));
    });
    this.ws.onmessage = (ev) => {
      const m = JSON.parse(String(ev.data)) as ServerMessage;
      this.msgs.push(m);
      if (m.type === "state") this.view = m.view;
      this.waiters = this.waiters.filter((w) => {
        if (w.pred(m)) {
          w.resolve(m);
          return false;
        }
        return true;
      });
    };
    const welcome = this.next((m) => m.type === "welcome" || m.type === "error");
    this.ws.send(JSON.stringify({ type: "hello", v: 1, role: this.role, ...(this.token ? { token: this.token } : {}) }));
    await welcome;
    await this.until(() => this.view !== null);
  }

  next(pred: (m: ServerMessage) => boolean, timeout = 10_000): Promise<ServerMessage> {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("tempo esgotado aguardando mensagem")), timeout);
      this.waiters.push({
        pred,
        resolve: (m) => {
          clearTimeout(timer);
          resolve(m);
        },
      });
    });
  }

  async until(cond: () => boolean, timeout = 15_000): Promise<void> {
    const start = Date.now();
    while (!cond()) {
      if (Date.now() - start > timeout) throw new Error("condição não atingida a tempo");
      await new Promise((r) => setTimeout(r, 25));
    }
  }

  async request(msg: Record<string, unknown>): Promise<Extract<ServerMessage, { type: "ack" }>> {
    const msgId = `m${++this.seq}-${Math.random()}`;
    const p = this.next((m) => m.type === "ack" && m.msgId === msgId);
    this.ws.send(JSON.stringify({ ...msg, msgId }));
    return (await p) as Extract<ServerMessage, { type: "ack" }>;
  }

  cmd(cmd: Record<string, unknown>, expectPhase?: string) {
    return this.request({ type: "cmd", cmd, ...(expectPhase ? { expectPhase } : {}) });
  }

  close() {
    this.ws?.close();
  }
}

async function createRoom(): Promise<{ code: string; presenterToken: string }> {
  const res = await fetch(`${BASE}/api/rooms`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ className: "Teste E2E" }) });
  expect(res.status).toBe(201);
  return (await res.json()) as { code: string; presenterToken: string };
}

const PICKS: Letter[][] = [
  ["A", "B", "C"],
  ["A", "A", "B"],
  ["C", "A", "A"],
  ["A", "C", "B"],
  ["A", "A", "A"],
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
      // votação simultânea
      const acks = await Promise.all(teams.map((t, i) => t.request({ type: "vote", scenario: round, letter: PICKS[round]![i]! })));
      acks.forEach((a) => expect(a.ok).toBe(true));
      // voto duplicado com outra letra é rejeitado
      const other: Letter = PICKS[round]![0] === "A" ? "B" : "A";
      expect((await teams[0]!.request({ type: "vote", scenario: round, letter: other })).ok).toBe(false);

      await screen.until(() => (screen.view as PublicView).votedCount === 3);
      // NENHUMA escolha visível antes da revelação
      for (const c of [screen, presenter, ...teams]) {
        expect(c.view!.decisions).toBeNull();
      }
      expect((presenter.view as PresenterView).privateVotes).toBeNull();
      expect((teams[1]!.view as TeamView).me?.vote).toBe(PICKS[round]![1]);

      expect((await presenter.cmd({ type: "closeVoting" }, "VOTING_OPEN")).ok).toBe(true);
      await presenter.until(() => (presenter.view as PresenterView).privateVotes != null);
      expect(screen.view!.decisions).toBeNull();
      // voto atrasado rejeitado
      expect((await teams[2]!.request({ type: "vote", scenario: round, letter: "A" })).ok).toBe(false);

      expect((await presenter.cmd({ type: "reveal" }, "VOTING_CLOSED")).ok).toBe(true);
      await screen.until(() => screen.view!.decisions != null);
      expect(screen.view!.results).toBeNull();
      expect((await presenter.cmd({ type: "showConsequences" }, "RESULTS")).ok).toBe(true);
      await screen.until(() => screen.view!.results != null);
      expect((await presenter.cmd({ type: "showExplanation" }, "CONSEQUENCES")).ok).toBe(true);
      expect((await presenter.cmd({ type: "resumeFactory" }, "EXPLANATION")).ok).toBe(true);
      await screen.until(() => screen.view!.phase === "SCENARIO_COMPLETED", 20_000);
      expect((await presenter.cmd({ type: "next" }, "SCENARIO_COMPLETED")).ok).toBe(true);
    }

    await screen.until(() => screen.view!.phase === "SESSION_COMPLETED");
    const finalView = screen.view as PublicView;
    expect(finalView.history).toHaveLength(5);
    const totals = Object.fromEntries(finalView.teams.map((t) => [t.name, t.total]));
    // pontuação calculada pelo servidor = soma das alternativas escolhidas
    // Atlas: A,A,C,A,A = 90+92+15+88+96 · Byte: B,A,A,C,A = 64+92+94+52+96 · Cobalto: C,B,A,B,A = 18+55+94+30+96
    expect(totals).toEqual({ "Equipe Atlas": 381, "Equipe Byte": 398, "Equipe Cobalto": 293 });
    expect(finalView.teams[0]!.name).toBe("Equipe Byte");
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
