/**
 * Protocolo WebSocket (versão 1). Toda mensagem recebida é validada com zod
 * antes de chegar à máquina de estados.
 */
import { z } from "zod";
import type { AnyView } from "./views";

import { PROTOCOL_VERSION } from "./codes";
import { SLIDE_COUNT } from "./slides";
export { PROTOCOL_VERSION, ROOM_CODE_RE, normalizeRoomCode } from "./codes";

const letter = z.enum(["A", "B", "C", "D"]);
const msgId = z.string().min(1).max(64);

export const commandSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("startSession") }),
  z.object({ type: z.literal("setSlide"), slide: z.number().int().min(0).max(SLIDE_COUNT - 1).nullable() }),
  z.object({ type: z.literal("stepSlide"), delta: z.union([z.literal(1), z.literal(-1)]) }),
  z.object({ type: z.literal("selectScenario"), scenario: z.number().int().min(0).max(4) }),
  z.object({ type: z.literal("start") }),
  z.object({ type: z.literal("pause") }),
  z.object({ type: z.literal("resume") }),
  z.object({ type: z.literal("setSpeed"), speed: z.enum(["lenta", "normal", "rapida", "turbo"]) }),
  z.object({ type: z.literal("skipToCritical") }),
  z.object({ type: z.literal("openVoting") }),
  z.object({ type: z.literal("closeVoting") }),
  z.object({ type: z.literal("reveal") }),
  z.object({ type: z.literal("showConsequences") }),
  z.object({ type: z.literal("showExplanation") }),
  z.object({ type: z.literal("resumeFactory") }),
  z.object({ type: z.literal("completeScenario") }),
  z.object({ type: z.literal("next") }),
  z.object({ type: z.literal("restartScenario") }),
  z.object({ type: z.literal("resetSession") }),
  z.object({ type: z.literal("toggleQr") }),
  z.object({ type: z.literal("removeTeam"), teamId: z.string().min(1).max(64) }),
  z.object({ type: z.literal("issueReconnect"), teamId: z.string().min(1).max(64) }),
  z.object({ type: z.literal("addFakeTeams") }),
  z.object({ type: z.literal("fakeVote"), teamId: z.string().min(1).max(64), letter }),
  z.object({ type: z.literal("autoFakeVotes") }),
]);

const phaseEnum = z.enum([
  "LOBBY",
  "READY",
  "RUNNING",
  "WARNING",
  "CRITICAL_PAUSED",
  "VOTING_OPEN",
  "VOTING_CLOSED",
  "RESULTS",
  "CONSEQUENCES",
  "EXPLANATION",
  "RESUMING",
  "SCENARIO_COMPLETED",
  "SESSION_COMPLETED",
]);

export const clientMessageSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("hello"),
    v: z.literal(PROTOCOL_VERSION),
    role: z.enum(["presenter", "screen", "team", "follow"]),
    token: z.string().min(16).max(128).optional(),
  }),
  z.object({ type: z.literal("join"), msgId, name: z.string().min(1).max(64) }),
  z.object({ type: z.literal("reclaim"), msgId, name: z.string().min(1).max(64), code: z.string().regex(/^\d{6}$/) }),
  z.object({ type: z.literal("vote"), msgId, scenario: z.number().int().min(0).max(4), letter }),
  z.object({
    type: z.literal("cmd"),
    msgId,
    /** Etapa que o apresentador via ao clicar — evita cliques duplos avançarem duas etapas. */
    expectPhase: phaseEnum.optional(),
    cmd: commandSchema,
  }),
  z.object({ type: z.literal("ping"), t: z.number() }),
]);

export type ClientMessage = z.infer<typeof clientMessageSchema>;

export type ServerMessage =
  | { type: "welcome"; role: "presenter" | "screen" | "team" | "follow"; teamId: string | null; serverNow: number }
  | { type: "state"; view: AnyView }
  | { type: "ack"; msgId: string; ok: true; result?: string; teamId?: string; token?: string }
  | { type: "ack"; msgId: string; ok: false; code: string; message: string }
  | { type: "error"; code: string; message: string }
  | { type: "pong"; t: number; serverNow: number };

