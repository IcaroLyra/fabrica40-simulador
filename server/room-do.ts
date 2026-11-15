/**
 * Durable Object — uma instância por sala.
 *
 * Responsável por: estado da apresentação, equipes, votos, pontuação, alarmes da
 * simulação (pausa automática mesmo sem ninguém conectado), persistência (SQLite
 * do Durable Object) e sincronização dos clientes via WebSocket Hibernation API.
 */
import { DurableObject } from "cloudflare:workers";
import { clientMessageSchema, type ClientMessage, type ServerMessage } from "../shared/protocol";
import { createRoomState, RoomCore, RoomError, ROOM_IDLE_TTL_MS, type RoomState } from "../shared/room";
import type { RoomMode } from "../shared/types";
import { presenterView, publicView, teamView } from "../shared/views";
import { randomCode, randomId, randomToken, sha256 } from "./crypto";

export interface Env {
  ROOMS: DurableObjectNamespace<RoomDurableObject>;
  /** Origem pública opcional (wrangler vars) aceita na criação de salas. */
  PUBLIC_APP_URL?: string;
}

interface Attachment {
  role: "presenter" | "screen" | "team" | "follow" | null;
  teamId: string | null;
}

const STORAGE_KEY = "room";
const MAX_MESSAGE_BYTES = 4096;
const BUCKET_CAPACITY = 30;
const BUCKET_REFILL_PER_SEC = 3;
/**
 * O apresentador autenticado avança várias etapas em sequência (pela Central ou pelo
 * celular); o limite apertado vale para equipes, telão e conexões ainda não identificadas.
 */
const PRESENTER_BUCKET_CAPACITY = 120;
const PRESENTER_REFILL_PER_SEC = 10;

export class RoomDurableObject extends DurableObject<Env> {
  private room: RoomState | null = null;
  private buckets = new WeakMap<WebSocket, { tokens: number; last: number; presenter?: boolean }>();

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => {
      this.room = (await ctx.storage.get<RoomState>(STORAGE_KEY)) ?? null;
      // salas criadas antes do modo acompanhar ganham a chave na primeira carga
      if (this.room && !this.room.followKey) {
        this.room.followKey = randomToken();
        await ctx.storage.put(STORAGE_KEY, this.room);
      }
    });
  }

  private core(): RoomCore {
    if (!this.room) throw new RoomError("not_found", "Sala não encontrada.");
    return new RoomCore(this.room, { now: () => Date.now(), randomId, randomCode });
  }

  /** RPC: inicializa a sala. Retorna false se o código já estiver em uso. */
  async init(args: { code: string; mode: RoomMode; className: string; presenterHash: string; startWithSlides?: boolean }): Promise<boolean> {
    if (this.room) return false;
    this.room = createRoomState({ ...args, now: Date.now() });
    this.room.followKey = randomToken();
    await this.persist();
    return true;
  }

  /** RPC: informações públicas mínimas (tela de entrada do celular). */
  async info(): Promise<{ className: string; mode: RoomMode; phase: string; teams: number } | null> {
    if (!this.room) return null;
    return { className: this.room.className, mode: this.room.mode, phase: this.room.phase, teams: this.room.teams.length };
  }

  override async fetch(request: Request): Promise<Response> {
    if (!this.room) return new Response("Sala não encontrada", { status: 404 });
    if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") return new Response("Esperado WebSocket", { status: 426 });
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair) as [WebSocket, WebSocket];
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ role: null, teamId: null } satisfies Attachment);
    return new Response(null, { status: 101, webSocket: client });
  }

  override async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer): Promise<void> {
    if (typeof raw !== "string" || raw.length > MAX_MESSAGE_BYTES) {
      this.send(ws, { type: "error", code: "invalid", message: "Mensagem inválida." });
      return;
    }
    if (!this.allow(ws)) {
      this.send(ws, { type: "error", code: "rate_limited", message: "Muitas mensagens em pouco tempo. Aguarde um instante." });
      return;
    }
    let parsed: ClientMessage;
    try {
      const res = clientMessageSchema.safeParse(JSON.parse(raw));
      if (!res.success) {
        this.send(ws, { type: "error", code: "invalid", message: "Mensagem com formato inválido." });
        // conexão ainda não identificada com identificação malformada (ex.: link adulterado): encerra
        // em vez de deixar a página esperando um estado que nunca virá
        if (!(ws.deserializeAttachment() as Attachment | null)?.role) ws.close(4003, "Identificação inválida");
        return;
      }
      parsed = res.data;
    } catch {
      this.send(ws, { type: "error", code: "invalid", message: "JSON inválido." });
      return;
    }

    if (!this.room) {
      this.send(ws, { type: "error", code: "not_found", message: "Sala não encontrada." });
      ws.close(4004, "Sala não encontrada");
      return;
    }

    const att = (ws.deserializeAttachment() as Attachment | null) ?? { role: null, teamId: null };

    if (parsed.type === "ping") {
      this.send(ws, { type: "pong", t: parsed.t, serverNow: Date.now() });
      return;
    }

    if (parsed.type === "hello") {
      await this.handleHello(ws, parsed);
      return;
    }

    if (!att.role) {
      this.send(ws, { type: "error", code: "unauthenticated", message: "Envie a identificação (hello) primeiro." });
      return;
    }

    const core = this.core();
    try {
      switch (parsed.type) {
        case "cmd": {
          if (att.role !== "presenter") throw new RoomError("forbidden", "Somente o apresentador pode controlar a sessão.");
          core.advance();
          if (parsed.expectPhase && parsed.expectPhase !== core.state.phase) {
            throw new RoomError("stale", "A etapa mudou antes do clique. Confira a tela e tente novamente.");
          }
          core.command(parsed.cmd);
          if (parsed.cmd.type === "removeTeam") this.disconnectTeam(parsed.cmd.teamId, "Equipe removida pelo apresentador");
          this.send(ws, { type: "ack", msgId: parsed.msgId, ok: true });
          break;
        }
        case "join": {
          if (att.role !== "team") throw new RoomError("forbidden", "Conexão não é de equipe.");
          if (att.teamId) throw new RoomError("already_joined", "Este celular já está identificado como equipe.");
          const token = randomToken();
          const team = core.join(parsed.name, await sha256(token));
          ws.serializeAttachment({ role: "team", teamId: team.id } satisfies Attachment);
          this.send(ws, { type: "ack", msgId: parsed.msgId, ok: true, teamId: team.id, token });
          break;
        }
        case "reclaim": {
          if (att.role !== "team") throw new RoomError("forbidden", "Conexão não é de equipe.");
          const token = randomToken();
          const team = core.reclaim(parsed.name, parsed.code, await sha256(token));
          // O celular antigo perde o acesso imediatamente.
          this.disconnectTeam(team.id, "Equipe reconectada em outro dispositivo", ws);
          ws.serializeAttachment({ role: "team", teamId: team.id } satisfies Attachment);
          this.send(ws, { type: "ack", msgId: parsed.msgId, ok: true, teamId: team.id, token });
          break;
        }
        case "vote": {
          if (att.role !== "team" || !att.teamId) throw new RoomError("forbidden", "Entre na sala como equipe para votar.");
          const result = core.vote(att.teamId, parsed.scenario, parsed.letter);
          this.send(ws, { type: "ack", msgId: parsed.msgId, ok: true, result });
          break;
        }
      }
    } catch (err) {
      if (err instanceof RoomError) {
        this.send(ws, { type: "ack", msgId: parsed.msgId, ok: false, code: err.code, message: err.message });
        // Tentativas de reconexão erradas alteram o estado (contador/invalidação): persiste.
        if (err.code === "reclaim_failed") await this.commit();
        return;
      }
      console.error("Erro inesperado na sala", err);
      this.send(ws, { type: "ack", msgId: parsed.msgId, ok: false, code: "internal", message: "Erro interno. Tente novamente." });
      return;
    }
    await this.commit();
  }

  private async handleHello(ws: WebSocket, msg: Extract<ClientMessage, { type: "hello" }>): Promise<void> {
    const room = this.room!;
    let att: Attachment;
    if (msg.role === "presenter") {
      if (!msg.token || (await sha256(msg.token)) !== room.presenterHash) {
        this.send(ws, { type: "error", code: "forbidden", message: "Credencial do apresentador inválida para esta sala." });
        ws.close(4003, "Não autorizado");
        return;
      }
      att = { role: "presenter", teamId: null };
    } else if (msg.role === "follow") {
      // modo acompanhar: vê só a visão pública; qualquer comando é recusado (não é "presenter")
      if (!msg.token || !room.followKey || msg.token !== room.followKey) {
        this.send(ws, { type: "error", code: "forbidden", message: "Link de acompanhamento inválido para esta sala." });
        ws.close(4003, "Não autorizado");
        return;
      }
      att = { role: "follow", teamId: null };
    } else if (msg.role === "team") {
      let teamId: string | null = null;
      if (msg.token) {
        const team = this.core().findTeamByTokenHash(await sha256(msg.token));
        if (team) teamId = team.id;
        else this.send(ws, { type: "error", code: "token_invalid", message: "Sua identificação de equipe não é mais válida nesta sala." });
      }
      att = { role: "team", teamId };
    } else {
      att = { role: "screen", teamId: null };
    }
    ws.serializeAttachment(att);
    this.send(ws, { type: "welcome", role: att.role!, teamId: att.teamId, serverNow: Date.now() });
    // Aplica transições vencidas e atualiza todos (inclusive status online).
    this.core().advance();
    await this.commit();
  }

  override async webSocketClose(): Promise<void> {
    // Atualiza o status "online" das equipes para os demais.
    this.broadcast();
  }

  override async webSocketError(): Promise<void> {
    this.broadcast();
  }

  override async alarm(): Promise<void> {
    if (!this.room) return;
    const now = Date.now();
    const sockets = this.ctx.getWebSockets();
    if (now - this.room.lastActivity > ROOM_IDLE_TTL_MS) {
      // Sala temporária abandonada: remove todos os dados. Abas esquecidas abertas são encerradas,
      // senão o alarme reagendado ficaria no passado e dispararia em loop.
      for (const ws of sockets) {
        try {
          ws.close(4004, "Sala expirada");
        } catch {
          // já encerrado
        }
      }
      await this.ctx.storage.deleteAll();
      this.room = null;
      return;
    }
    this.core().advance();
    await this.commit();
  }

  private async commit(): Promise<void> {
    await this.persist();
    await this.schedule();
    this.broadcast();
  }

  private async persist(): Promise<void> {
    if (this.room) await this.ctx.storage.put(STORAGE_KEY, this.room);
  }

  private async schedule(): Promise<void> {
    if (!this.room) return;
    const deadline = this.core().nextDeadline();
    const expiry = this.room.lastActivity + ROOM_IDLE_TTL_MS + 1000;
    const at = deadline != null ? Math.min(deadline + 30, expiry) : expiry;
    await this.ctx.storage.setAlarm(at);
  }

  private onlineTeams(): Set<string> {
    const set = new Set<string>();
    for (const ws of this.ctx.getWebSockets()) {
      if (ws.readyState !== WebSocket.OPEN) continue; // conexão encerrando não conta como online
      const a = ws.deserializeAttachment() as Attachment | null;
      if (a?.role === "team" && a.teamId) set.add(a.teamId);
    }
    return set;
  }

  private broadcast(): void {
    if (!this.room) return;
    const now = Date.now();
    const online = this.onlineTeams();
    let publicJson: string | null = null;
    let presenterJson: string | null = null;
    const teamJson = new Map<string, string>();
    for (const ws of this.ctx.getWebSockets()) {
      const a = ws.deserializeAttachment() as Attachment | null;
      if (!a?.role) continue;
      let payload: string;
      if (a.role === "presenter") {
        presenterJson ??= JSON.stringify({ type: "state", view: presenterView(this.room, online, now) } satisfies ServerMessage);
        payload = presenterJson;
      } else if (a.role === "team") {
        const key = a.teamId ?? "";
        let j = teamJson.get(key);
        if (!j) {
          j = JSON.stringify({ type: "state", view: teamView(this.room, online, now, a.teamId) } satisfies ServerMessage);
          teamJson.set(key, j);
        }
        payload = j;
      } else {
        publicJson ??= JSON.stringify({ type: "state", view: publicView(this.room, online, now) } satisfies ServerMessage);
        payload = publicJson;
      }
      try {
        ws.send(payload);
      } catch {
        // conexão encerrada; será limpa pelo runtime
      }
    }
  }

  private disconnectTeam(teamId: string, reason: string, except?: WebSocket): void {
    for (const ws of this.ctx.getWebSockets()) {
      if (ws === except) continue;
      const a = ws.deserializeAttachment() as Attachment | null;
      if (a?.role === "team" && a.teamId === teamId) {
        ws.serializeAttachment({ role: "team", teamId: null } satisfies Attachment);
        this.send(ws, { type: "error", code: "token_invalid", message: reason });
      }
    }
  }

  private send(ws: WebSocket, msg: ServerMessage): void {
    try {
      ws.send(JSON.stringify(msg));
    } catch {
      // ignorado
    }
  }

  /** Limite simples de mensagens por conexão (token bucket). */
  private allow(ws: WebSocket): boolean {
    const now = Date.now();
    const presenter = (ws.deserializeAttachment() as Attachment | null)?.role === "presenter";
    const capacity = presenter ? PRESENTER_BUCKET_CAPACITY : BUCKET_CAPACITY;
    const refill = presenter ? PRESENTER_REFILL_PER_SEC : BUCKET_REFILL_PER_SEC;
    const b = this.buckets.get(ws) ?? { tokens: capacity, last: now, presenter };
    // ao se autenticar como apresentador, a conexão passa a usar a capacidade maior
    if (presenter && !b.presenter) {
      b.tokens = capacity;
      b.presenter = true;
    }
    b.tokens = Math.min(capacity, b.tokens + ((now - b.last) / 1000) * refill);
    b.last = now;
    if (b.tokens < 1) {
      this.buckets.set(ws, b);
      return false;
    }
    b.tokens -= 1;
    this.buckets.set(ws, b);
    return true;
  }
}
