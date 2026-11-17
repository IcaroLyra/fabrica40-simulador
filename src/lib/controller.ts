/**
 * Controladores de sala usados pelas telas:
 *  - useLiveRoom: sala real (WebSocket + Durable Object)
 *  - useRehearsalRoom: modo ensaio, motor local no navegador (não toca salas reais)
 *  - useMirrorRoom: telão/monitor do ensaio em outra janela (BroadcastChannel)
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { createRoomState, RoomCore, RoomError, type Command } from "../../shared/room";
import type { Letter, Phase } from "../../shared/types";
import { presenterView, publicView, type AnyView, type PresenterView, type PublicView, type TeamView } from "../../shared/views";
import { RoomConnection, type Ack, type ConnStatus } from "./connection";
import { followKey, load, presenterKey } from "./storage";
import { teamIdentity, type StoredTeam, type TabIdentity } from "./teamIdentity";

export interface CommandResult {
  ok: boolean;
  message?: string;
}

export interface PresenterController {
  kind: "live" | "rehearsal";
  view: PresenterView | null;
  status: ConnStatus;
  latency: number | null;
  offset: number;
  error: string | null;
  command(cmd: Command, expectPhase?: Phase): Promise<CommandResult>;
  /** Ensaio: o telao (outra janela) pede avanco por seta/mouse; a Central registra o tratador aqui. */
  onStepRef?: { current: ((dir: 1 | -1) => void) | null };
}

function ackResult(a: Ack): CommandResult {
  return a.ok ? { ok: true } : { ok: false, message: a.message };
}

// ───────────────────────────── Sala real ─────────────────────────────

export function useLiveRoom<V extends AnyView>(code: string, role: "presenter" | "screen" | "team" | "follow") {
  const [view, setView] = useState<V | null>(null);
  const [status, setStatus] = useState<ConnStatus>("connecting");
  const [offset, setOffset] = useState(0);
  const [latency, setLatency] = useState<number | null>(null);
  const [error, setError] = useState<{ code: string; message: string } | null>(null);
  const [teamId, setTeamId] = useState<string | null>(null);
  const connRef = useRef<RoomConnection | null>(null);

  useEffect(() => {
    const ids = role === "team" ? teamIdentity(code) : null;
    // Token efetivamente apresentado na última identificação (para descartar só ele se for recusado).
    let sentToken: string | null = null;
    const getToken = () => {
      if (role === "presenter") return load(presenterKey(code));
      if (role === "follow") return load(followKey(code));
      if (ids) {
        sentToken = ids.tabToken();
        return sentToken;
      }
      return null;
    };
    const conn = new RoomConnection(code, role, getToken, {
      onView: (v, off) => {
        setView(v as V);
        setOffset((prev) => (Math.abs(prev - off) > 250 ? off : prev));
      },
      onStatus: setStatus,
      onWelcome: (id) => {
        if (ids) {
          const expected = ids.tabTeamId();
          // Defesa extra: o servidor reconheceu outra equipe que não a desta aba → não assume nenhuma.
          if (id && expected && id !== expected) {
            ids.release();
            setTeamId(null);
            conn.rehello();
            return;
          }
        }
        setTeamId(id);
      },
      onError: (c, m) => {
        if (c === "token_invalid" && ids) {
          if (sentToken) ids.forgetToken(sentToken);
          ids.release();
          sentToken = null;
          setTeamId(null);
        }
        setError({ code: c, message: m });
      },
      onLatency: setLatency,
    });
    connRef.current = conn;
    conn.start();
    return () => conn.dispose();
  }, [code, role]);

  const request = useCallback(async (msg: Parameters<RoomConnection["request"]>[0]) => {
    const conn = connRef.current;
    if (!conn) return { type: "ack", msgId: "", ok: false, code: "offline", message: "Sem conexão." } as Ack;
    return conn.request(msg);
  }, []);

  const rehello = useCallback(() => connRef.current?.rehello(), []);
  const clearError = useCallback(() => setError(null), []);

  return { view, status, offset, latency, error, teamId, setTeamId, request, rehello, clearError };
}

export function useLivePresenter(code: string): PresenterController {
  const room = useLiveRoom<PresenterView>(code, "presenter");
  const { request } = room;
  const command = useCallback(
    async (cmd: Command, expectPhase?: Phase) => ackResult(await request({ type: "cmd", cmd, ...(expectPhase ? { expectPhase } : {}) })),
    [request],
  );
  return {
    kind: "live",
    view: room.view,
    status: room.status,
    latency: room.latency,
    offset: room.offset,
    error: room.error?.message ?? null,
    command,
  };
}

export function useLiveTeam(code: string) {
  const room = useLiveRoom<TeamView>(code, "team");
  const { request, rehello, setTeamId, clearError } = room;
  const ids = useRef(teamIdentity(code));
  useEffect(() => {
    ids.current = teamIdentity(code);
  }, [code]);
  const [identity, setIdentity] = useState<TabIdentity>(() => ids.current.resolve());
  const refresh = useCallback(() => setIdentity(ids.current.resolve()), []);

  // Mantém o nome salvo igual ao do servidor e reavalia a identidade quando ela muda.
  const meId = room.view && "me" in room.view ? room.view.me?.id : undefined;
  const meName = room.view && "me" in room.view ? room.view.me?.name : undefined;
  useEffect(() => {
    if (meId && meName) ids.current.rename(meId, meName);
  }, [meId, meName]);
  useEffect(() => {
    refresh();
  }, [room.teamId, room.error, refresh]);

  const adopt = useCallback(
    (a: Ack, name: string) => {
      if (a.ok && a.token && a.teamId) {
        ids.current.remember({ teamId: a.teamId, name, token: a.token });
        clearError();
        setTeamId(a.teamId);
        refresh();
        rehello();
      }
    },
    [refresh, rehello, setTeamId, clearError],
  );
  const join = useCallback(
    async (name: string): Promise<CommandResult> => {
      const a = await request({ type: "join", name });
      adopt(a, name.replace(/\s+/g, " ").trim());
      return ackResult(a);
    },
    [request, adopt],
  );
  const reclaim = useCallback(
    async (name: string, reconnectCode: string): Promise<CommandResult> => {
      const a = await request({ type: "reclaim", name, code: reconnectCode });
      adopt(a, name.replace(/\s+/g, " ").trim());
      return ackResult(a);
    },
    [request, adopt],
  );
  /** Escolha explícita de uma equipe já salva neste aparelho (aba nova ou ambígua). */
  const continueAs = useCallback(
    (t: StoredTeam) => {
      if (ids.current.select(t.teamId)) {
        clearError();
        refresh();
        rehello();
      }
    },
    [refresh, rehello, clearError],
  );
  /** Esta aba deixa de representar a equipe (a identidade continua salva no aparelho). */
  const leaveTab = useCallback(() => {
    ids.current.release();
    clearError();
    setTeamId(null);
    refresh();
    rehello();
  }, [refresh, rehello, setTeamId, clearError]);
  const vote = useCallback(
    async (scenario: number, letter: Letter): Promise<CommandResult> => ackResult(await request({ type: "vote", scenario, letter })),
    [request],
  );
  return { ...room, identity, join, reclaim, continueAs, leaveTab, vote };
}

// ───────────────────────────── Modo ensaio ─────────────────────────────

export const REHEARSAL_CHANNEL = "f40-ensaio";
const REHEARSAL_CODE = "ENSAIO";

function rid(): string {
  return Math.random().toString(36).slice(2, 10);
}

export function useRehearsalRoom(startWithSlides = true): PresenterController {
  const coreRef = useRef<RoomCore | null>(null);
  if (!coreRef.current) {
    const state = createRoomState({ code: REHEARSAL_CODE, mode: "rehearsal", className: "Modo ensaio", presenterHash: "", now: Date.now(), startWithSlides });
    coreRef.current = new RoomCore(state, {
      now: () => Date.now(),
      randomId: rid,
      randomCode: () => String(Math.floor(Math.random() * 1e6)).padStart(6, "0"),
    });
    coreRef.current.command({ type: "addFakeTeams" });
  }
  const [view, setView] = useState<PresenterView | null>(null);
  const channelRef = useRef<BroadcastChannel | null>(null);
  const onStepRef = useRef<((dir: 1 | -1) => void) | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const publish = useCallback(() => {
    const core = coreRef.current!;
    const now = Date.now();
    const online = new Set(core.state.teams.map((t) => t.id));
    setView(presenterView(core.state, online, now));
    try {
      channelRef.current?.postMessage({ type: "view", view: publicView(core.state, online, now) });
    } catch {
      // canal fechado (desmontagem) — ignorado
    }
    if (timer.current) clearTimeout(timer.current);
    const deadline = core.nextDeadline();
    if (deadline != null) {
      timer.current = setTimeout(() => {
        core.advance();
        publish();
      }, Math.max(0, deadline - now) + 20);
    }
  }, []);

  useEffect(() => {
    const channel = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel(REHEARSAL_CHANNEL) : null;
    channelRef.current = channel;
    publish();
    if (channel) {
      channel.onmessage = (ev: MessageEvent) => {
        const t = (ev.data as { type?: string })?.type;
        if (t === "hello") publish();
        else if (t === "step") onStepRef.current?.((ev.data as { dir: 1 | -1 }).dir);
      };
    }
    return () => {
      channelRef.current = null;
      channel?.close();
      if (timer.current) clearTimeout(timer.current);
    };
  }, [publish]);

  const command = useCallback(
    async (cmd: Command, expectPhase?: Phase): Promise<CommandResult> => {
      const core = coreRef.current!;
      try {
        core.advance();
        if (expectPhase && expectPhase !== core.state.phase) throw new RoomError("stale", "A etapa mudou antes do clique. Confira a tela e tente novamente.");
        core.command(cmd);
        publish();
        return { ok: true };
      } catch (e) {
        publish();
        return { ok: false, message: e instanceof Error ? e.message : String(e) };
      }
    },
    [publish],
  );

  return { kind: "rehearsal", view, status: "open", latency: 0, offset: 0, error: null, command, onStepRef };
}

/** Telão/monitor do ensaio em outra janela do mesmo navegador. */
export function useMirrorRoom(): { view: PublicView | null; step(dir: 1 | -1): void } {
  const [view, setView] = useState<PublicView | null>(null);
  const chRef = useRef<BroadcastChannel | null>(null);
  const step = useCallback((dir: 1 | -1) => chRef.current?.postMessage({ type: "step", dir }), []);
  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;
    const ch = new BroadcastChannel(REHEARSAL_CHANNEL);
    chRef.current = ch;
    ch.onmessage = (ev: MessageEvent) => {
      const d = ev.data as { type?: string; view?: PublicView };
      if (d?.type === "view" && d.view) setView(d.view);
    };
    ch.postMessage({ type: "hello" });
    return () => {
      chRef.current = null;
      ch.close();
    };
  }, []);
  return { view, step };
}
