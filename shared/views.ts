/**
 * Projeções do estado da sala para cada papel.
 *
 * Regra central: nenhuma escolha de equipe aparece em uma visão pública antes da
 * etapa RESULTS (revelação autorizada pelo apresentador). O apresentador só vê as
 * escolhas depois de encerrar a votação. Tokens e códigos nunca saem daqui, exceto
 * o código de reconexão, que vai apenas para o apresentador.
 */
import { optionScore } from "./scenarios";
import type { Letter, Phase, RoomMode, ScoreParts } from "./types";
import { getOption } from "./scenarios";
import { isAtLeast, type RoomState, type SimState } from "./room";

export interface TeamPublic {
  id: string;
  name: string;
  initial: string;
  color: string;
  online: boolean;
  fake: boolean;
  voted: boolean;
  total: number;
  pos: number;
  tied: boolean;
}

export interface TeamResult {
  teamId: string;
  letter: Letter | null;
  points: number;
  parts: ScoreParts | null;
}

export interface HistoryRound {
  scenario: number;
  picks: Record<string, Letter | null>;
  points: Record<string, number>;
  majority: Letter | null;
}

export interface PublicView {
  role: "screen" | "presenter" | "team";
  code: string;
  mode: RoomMode;
  className: string;
  phase: Phase;
  rev: number;
  scenario: number;
  completed: number[];
  showQr: boolean;
  slide: number | null;
  sim: SimState;
  serverNow: number;
  teams: TeamPublic[];
  votedCount: number;
  votingOpenedAt: number | null;
  /** Escolhas da rodada atual — só a partir de RESULTS. */
  decisions: { teamId: string; letter: Letter | null }[] | null;
  /** Pontos da rodada atual — só a partir de CONSEQUENCES. */
  results: TeamResult[] | null;
  /** Rodadas já pontuadas (para placar e ranking final). */
  history: HistoryRound[];
}

export interface PresenterView extends PublicView {
  role: "presenter";
  /** Escolhas visíveis ao apresentador depois do encerramento da votação. */
  privateVotes: Record<string, Letter> | null;
  reconnect: Record<string, { code: string; expiresAt: number }>;
  /** Chave do link "acompanhar" (somente leitura) para o grupo; null se ainda não gerada. */
  followKey: string | null;
}

export interface TeamView extends PublicView {
  role: "team";
  me: { id: string; name: string; color: string; vote: Letter | null } | null;
}

export type AnyView = PublicView | PresenterView | TeamView;

function baseView(state: RoomState, online: Set<string>, now: number, role: PublicView["role"]): PublicView {
  const currentScored = state.rounds[String(state.scenario)];
  const showDecisions = isAtLeast(state.phase, "RESULTS") && state.phase !== "SESSION_COMPLETED";
  const showResults = isAtLeast(state.phase, "CONSEQUENCES") && state.phase !== "SESSION_COMPLETED" && !!currentScored;

  // Rodada atual só entra no histórico depois das consequências.
  const history: HistoryRound[] = Object.values(state.rounds)
    .filter((r) => r.scenario !== state.scenario || showResults || state.phase === "SESSION_COMPLETED" || state.phase === "READY" || state.phase === "LOBBY")
    .sort((a, b) => a.scenario - b.scenario)
    .map((r) => ({ scenario: r.scenario, picks: { ...r.votes }, points: { ...r.points }, majority: r.majority }));

  // Pontuação exibida: só de rodadas já reveladas.
  const visibleTotals: Record<string, number> = {};
  for (const t of state.teams) visibleTotals[t.id] = 0;
  for (const r of history) for (const [id, p] of Object.entries(r.points)) if (id in visibleTotals) visibleTotals[id] = (visibleTotals[id] ?? 0) + p;
  const sorted = [...state.teams].sort((a, b) => (visibleTotals[b.id] ?? 0) - (visibleTotals[a.id] ?? 0) || a.name.localeCompare(b.name, "pt-BR"));

  const teams: TeamPublic[] = sorted.map((t) => {
    const total = visibleTotals[t.id] ?? 0;
    const better = sorted.filter((o) => (visibleTotals[o.id] ?? 0) > total).length;
    const same = sorted.filter((o) => (visibleTotals[o.id] ?? 0) === total).length;
    return {
      id: t.id,
      name: t.name,
      initial: t.initial,
      color: t.color,
      online: t.fake || online.has(t.id),
      fake: t.fake,
      voted: state.phase === "VOTING_OPEN" || state.phase === "VOTING_CLOSED" || isAtLeast(state.phase, "RESULTS") ? !!state.votes[t.id] : false,
      total,
      pos: better + 1,
      tied: same > 1,
    };
  });

  const decisions = showDecisions
    ? state.teams.map((t) => ({ teamId: t.id, letter: state.votes[t.id]?.letter ?? currentScored?.votes[t.id] ?? null }))
    : null;

  const results: TeamResult[] | null = showResults
    ? state.teams.map((t) => {
        const letter = currentScored?.votes[t.id] ?? null;
        return {
          teamId: t.id,
          letter,
          points: currentScored?.points[t.id] ?? 0,
          parts: letter ? { ...getOption(state.scenario, letter).parts } : null,
        };
      })
    : null;

  return {
    role,
    code: state.code,
    mode: state.mode,
    className: state.className,
    phase: state.phase,
    rev: state.rev,
    scenario: state.scenario,
    completed: [...state.completed],
    showQr: state.showQr,
    slide: state.slide ?? null,
    sim: { ...state.sim },
    serverNow: now,
    teams,
    votedCount: Object.keys(state.votes).filter((id) => state.teams.some((t) => t.id === id)).length,
    votingOpenedAt: state.votingOpenedAt,
    decisions,
    results,
    history,
  };
}

export function publicView(state: RoomState, online: Set<string>, now: number): PublicView {
  return baseView(state, online, now, "screen");
}

export function presenterView(state: RoomState, online: Set<string>, now: number): PresenterView {
  const base = baseView(state, online, now, "presenter");
  const canSee = isAtLeast(state.phase, "VOTING_CLOSED") && state.phase !== "SESSION_COMPLETED";
  const privateVotes: Record<string, Letter> | null = canSee
    ? Object.fromEntries(Object.entries(state.votes).map(([id, v]) => [id, v.letter]))
    : null;
  const reconnect: Record<string, { code: string; expiresAt: number }> = {};
  for (const t of state.teams) if (t.reconnect && t.reconnect.expiresAt > now) reconnect[t.id] = { code: t.reconnect.code, expiresAt: t.reconnect.expiresAt };
  return { ...base, role: "presenter", privateVotes, reconnect, followKey: state.followKey ?? null };
}

export function teamView(state: RoomState, online: Set<string>, now: number, teamId: string | null): TeamView {
  const base = baseView(state, online, now, "team");
  const t = teamId ? state.teams.find((x) => x.id === teamId) : undefined;
  return {
    ...base,
    role: "team",
    me: t ? { id: t.id, name: t.name, color: t.color, vote: state.votes[t.id]?.letter ?? null } : null,
  };
}

/** Pontos da alternativa (atalho para interfaces). */
export { optionScore };
