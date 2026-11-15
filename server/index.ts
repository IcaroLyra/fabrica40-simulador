/**
 * Worker principal: API HTTP mínima + roteamento WebSocket para o Durable Object da sala.
 * Os arquivos estáticos (React) são servidos pelo Workers Static Assets.
 */
import { BUILD } from "../shared/build";
import { normalizeRoomCode, ROOM_CODE_RE } from "../shared/protocol";
import { randomRoomCode, randomToken, sha256 } from "./crypto";
import { isAllowedOrigin } from "./origin";
import type { Env } from "./room-do";

export { RoomDurableObject } from "./room-do";

const JSON_HEADERS = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });
}

function roomStub(env: Env, code: string) {
  return env.ROOMS.get(env.ROOMS.idFromName(code));
}

async function createRoom(request: Request, env: Env): Promise<Response> {
  let body: unknown = {};
  try {
    body = await request.json();
  } catch {
    // corpo opcional
  }
  const b = (body ?? {}) as { className?: unknown; mode?: unknown; startWithSlides?: unknown };
  const className = typeof b.className === "string" ? b.className.replace(/\s+/g, " ").trim().slice(0, 60) : "";
  const mode = b.mode === "rehearsal" ? "rehearsal" : "live";
  const startWithSlides = b.startWithSlides === true;
  const token = randomToken();
  const presenterHash = await sha256(token);
  for (let attempt = 0; attempt < 6; attempt++) {
    const code = randomRoomCode();
    const ok = await roomStub(env, code).init({ code, mode, className, presenterHash, startWithSlides });
    if (ok) return json({ code, presenterToken: token, mode, className, startWithSlides }, 201);
  }
  return json({ error: "Não foi possível gerar um código de sala. Tente novamente." }, 503);
}

export default {
  async fetch(request, env): Promise<Response> {
    const url = new URL(request.url);
    const parts = url.pathname.split("/").filter(Boolean); // ["api", "rooms", code, "ws"]
    if (parts[0] !== "api") return new Response("Não encontrado", { status: 404 });

    if (parts[1] === "health") return json({ ok: true });
    // Versão implantada (pública, sem segredos): confere qual commit está no ar.
    if (parts[1] === "version" && parts.length === 2) return json(BUILD);

    if (parts[1] === "rooms" && parts.length === 2 && request.method === "POST") {
      // Proteção básica: só aceita chamadas da própria origem.
      if (!isAllowedOrigin(request.headers.get("Origin"), request.url, request.headers.get("Host"), env.PUBLIC_APP_URL)) {
        return json({ error: "Origem não permitida." }, 403);
      }
      return createRoom(request, env);
    }

    if (parts[1] === "rooms" && parts[2]) {
      let decoded: string;
      try {
        decoded = decodeURIComponent(parts[2]);
      } catch {
        return json({ error: "Código de sala inválido." }, 400);
      }
      const code = normalizeRoomCode(decoded);
      if (!ROOM_CODE_RE.test(code)) return json({ error: "Código de sala inválido." }, 400);
      const stub = roomStub(env, code);
      if (parts.length === 3 && request.method === "GET") {
        const info = await stub.info();
        return info ? json({ code, ...info }) : json({ error: "Sala não encontrada." }, 404);
      }
      if (parts.length === 4 && parts[3] === "ws") {
        if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") return json({ error: "Esperado WebSocket." }, 426);
        return stub.fetch(request);
      }
    }
    return json({ error: "Rota não encontrada." }, 404);
  },
} satisfies ExportedHandler<Env>;
