/**
 * Cliente WebSocket de teste e utilitários compartilhados pelos testes de ponta a ponta.
 */
import { expect } from "vitest";
import type { ServerMessage } from "../../shared/protocol";
import type { AnyView } from "../../shared/views";

export const BASE = process.env.E2E_BASE_URL ?? "http://localhost:5173";
export const WS_BASE = BASE.replace(/^http/, "ws");

export class Client {
  ws!: WebSocket;
  view: AnyView | null = null;
  msgs: ServerMessage[] = [];
  private waiters: { pred: (m: ServerMessage) => boolean; resolve: (m: ServerMessage) => void }[] = [];
  private seq = 0;

  constructor(
    readonly code: string,
    readonly role: "presenter" | "screen" | "team" | "follow",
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
    const first = await welcome;
    // conexão recusada (credencial ou link inválido): falha na hora, sem esperar um estado que não virá
    if (first.type === "error" && (first.code === "forbidden" || first.code === "invalid")) throw new Error(`conexão recusada: ${first.message}`);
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
    // limite de mensagens ou mensagem inválida (sem msgId) também encerram a espera, para o teste mostrar o motivo real
    const p = this.next((m) => (m.type === "ack" && m.msgId === msgId) || (m.type === "error" && (m.code === "rate_limited" || m.code === "invalid")));
    this.ws.send(JSON.stringify({ ...msg, msgId }));
    const m = await p;
    if (m.type === "error") throw new Error(`servidor recusou ${String(msg.type)}${msg.type === "cmd" ? `:${String((msg.cmd as { type?: string })?.type)}` : ""}: ${m.code} — ${m.message}`);
    return m as Extract<ServerMessage, { type: "ack" }>;
  }

  cmd(cmd: Record<string, unknown>, expectPhase?: string) {
    return this.request({ type: "cmd", cmd, ...(expectPhase ? { expectPhase } : {}) });
  }

  close() {
    this.ws?.close();
  }
}

export async function createRoom(): Promise<{ code: string; presenterToken: string }> {
  const res = await fetch(`${BASE}/api/rooms`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ className: "Teste E2E" }) });
  expect(res.status).toBe(201);
  return (await res.json()) as { code: string; presenterToken: string };
}


export async function serverReachable(): Promise<boolean> {
  try {
    return (await fetch(`${BASE}/api/health`)).ok;
  } catch {
    return false;
  }
}
