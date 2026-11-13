/**
 * Conexão WebSocket com a sala: reconexão automática com backoff exponencial,
 * identificação (hello), confirmações (ack) por msgId e medição de latência.
 */
import { PROTOCOL_VERSION } from "../../shared/codes";
import type { ClientMessage, ServerMessage } from "../../shared/protocol";
import type { AnyView } from "../../shared/views";

export type ConnStatus = "connecting" | "open" | "reconnecting" | "offline" | "denied" | "not_found";

export type Ack = Extract<ServerMessage, { type: "ack" }>;
type Outgoing = ClientMessage extends infer M ? (M extends { msgId: string } ? Omit<M, "msgId"> : never) : never;

export interface ConnectionHandlers {
  onView(view: AnyView, offset: number): void;
  onStatus(status: ConnStatus): void;
  onWelcome?(teamId: string | null): void;
  onError?(code: string, message: string): void;
  onLatency?(ms: number): void;
}

export class RoomConnection {
  private ws: WebSocket | null = null;
  private attempts = 0;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private pingTimer: ReturnType<typeof setInterval> | null = null;
  private disposed = false;
  private pending = new Map<string, { resolve: (a: Ack) => void; timer: ReturnType<typeof setTimeout> }>();
  offset = 0;

  constructor(
    private readonly code: string,
    private readonly role: "presenter" | "screen" | "team",
    private readonly getToken: () => string | null,
    private readonly h: ConnectionHandlers,
  ) {}

  start(): void {
    this.open();
    window.addEventListener("online", this.onOnline);
  }

  dispose(): void {
    this.disposed = true;
    window.removeEventListener("online", this.onOnline);
    if (this.timer) clearTimeout(this.timer);
    if (this.pingTimer) clearInterval(this.pingTimer);
    for (const p of this.pending.values()) clearTimeout(p.timer);
    this.pending.clear();
    this.ws?.close(1000, "fim");
  }

  /** Reenvia a identificação (ex.: depois de obter um token de equipe). */
  rehello(): void {
    this.sendRaw(this.hello());
  }

  private onOnline = () => {
    if (!this.ws || this.ws.readyState > 1) {
      this.attempts = 0;
      this.open();
    }
  };

  private hello(): ClientMessage {
    const token = this.getToken();
    return { type: "hello", v: PROTOCOL_VERSION, role: this.role, ...(token ? { token } : {}) };
  }

  private open(): void {
    if (this.disposed) return;
    this.h.onStatus(this.attempts === 0 ? "connecting" : "reconnecting");
    const proto = location.protocol === "https:" ? "wss:" : "ws:";
    const ws = new WebSocket(`${proto}//${location.host}/api/rooms/${encodeURIComponent(this.code)}/ws`);
    this.ws = ws;
    ws.onopen = () => {
      this.attempts = 0;
      this.sendRaw(this.hello());
      this.h.onStatus("open");
      this.ping();
      if (this.pingTimer) clearInterval(this.pingTimer);
      this.pingTimer = setInterval(() => this.ping(), 10_000);
    };
    ws.onmessage = (ev) => this.onMessage(ev.data);
    ws.onclose = (ev) => {
      if (this.pingTimer) clearInterval(this.pingTimer);
      if (this.disposed) return;
      if (ev.code === 4003) return this.h.onStatus("denied");
      if (ev.code === 4004) return this.h.onStatus("not_found");
      this.scheduleReconnect();
    };
    ws.onerror = () => {
      /* o onclose cuida da reconexão */
    };
  }

  private scheduleReconnect(): void {
    this.h.onStatus(navigator.onLine === false ? "offline" : "reconnecting");
    const base = Math.min(10_000, 500 * 2 ** this.attempts);
    const delay = base / 2 + Math.random() * (base / 2);
    this.attempts++;
    this.timer = setTimeout(() => this.open(), delay);
  }

  private ping(): void {
    this.sendRaw({ type: "ping", t: Date.now() });
  }

  private onMessage(data: unknown): void {
    if (typeof data !== "string") return;
    let msg: ServerMessage;
    try {
      msg = JSON.parse(data) as ServerMessage;
    } catch {
      return;
    }
    switch (msg.type) {
      case "state":
        this.offset = msg.view.serverNow - Date.now();
        this.h.onView(msg.view, this.offset);
        break;
      case "welcome":
        this.offset = msg.serverNow - Date.now();
        this.h.onWelcome?.(msg.teamId);
        break;
      case "ack": {
        const p = this.pending.get(msg.msgId);
        if (p) {
          clearTimeout(p.timer);
          this.pending.delete(msg.msgId);
          p.resolve(msg);
        }
        break;
      }
      case "error":
        this.h.onError?.(msg.code, msg.message);
        break;
      case "pong":
        this.h.onLatency?.(Date.now() - msg.t);
        break;
    }
  }

  private sendRaw(msg: ClientMessage): boolean {
    if (this.ws?.readyState !== WebSocket.OPEN) return false;
    this.ws.send(JSON.stringify(msg));
    return true;
  }

  /** Envia uma mensagem que exige confirmação do servidor. */
  request(msg: Outgoing, timeoutMs = 8000): Promise<Ack> {
    const msgId = crypto.randomUUID();
    return new Promise((resolve) => {
      const full = { ...msg, msgId } as ClientMessage;
      if (!this.sendRaw(full)) {
        resolve({ type: "ack", msgId, ok: false, code: "offline", message: "Sem conexão com o servidor. Aguarde a reconexão." });
        return;
      }
      const timer = setTimeout(() => {
        this.pending.delete(msgId);
        resolve({ type: "ack", msgId, ok: false, code: "timeout", message: "O servidor não respondeu. Verifique a conexão e tente novamente." });
      }, timeoutMs);
      this.pending.set(msgId, { resolve, timer });
    });
  }
}
