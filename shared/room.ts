/**
 * Máquina de estados de uma sala (fonte de verdade da apresentação).
 *
 * Código puro: sem rede, sem armazenamento e sem relógio próprio. O Durable Object
 * (produção) e o modo ensaio (navegador) usam exatamente esta mesma classe.
 * Todas as transições são validadas aqui.
 */
import { CRIT_T, RESUME_TICKS, warnTick } from "./engine";
import { getScenario, optionScore, SCENARIO_COUNT } from "./scenarios";
import { SLIDE_COUNT } from "./slides";
import type { Letter, Phase, RoomMode, Speed } from "./types";
import { LETTERS, phaseIndex, SPEED_TICK_MS } from "./types";

export const MAX_TEAMS = 15;
export const RECONNECT_CODE_TTL_MS = 10 * 60 * 1000;
/** Tentativas erradas toleradas por código de reconexão antes de invalidá-lo. */
export const RECONNECT_MAX_FAILS = 5;
export const ROOM_IDLE_TTL_MS = 48 * 60 * 60 * 1000;

export const TEAM_COLORS = ["#60A5FA", "#A78BFA", "#34D399", "#F472B6", "#FBBF24", "#F87171", "#22D3EE", "#A3E635", "#FB923C", "#C084FC", "#2DD4BF", "#E879F9"];

export interface TeamRecord {
  id: string;
  name: string;
  initial: string;
  color: string;
  /** hash SHA-256 do token da equipe (null para equipes fictícias do ensaio) */
  tokenHash: string | null;
  joinedAt: number;
  fake: boolean;
  reconnect: { code: string; expiresAt: number; fails?: number } | null;
}

export interface SimState {
  /** "pre" = antes da decisão (problema evoluindo); "post" = recuperação com decisão aplicada */
  stage: "pre" | "post";
  t0: number;
  rt0: number;
  /** epoch ms em que o relógio voltou a correr; null = congelado */
  startedAt: number | null;
  tickMs: number;
  speed: Speed;
  manualPause: boolean;
  /** decisão aplicada na fábrica do telão durante a retomada (mais votada) */
  decision: Letter | null;
}

export interface RoundRecord {
  scenario: number;
  votes: Record<string, Letter | null>;
  points: Record<string, number>;
  majority: Letter | null;
}

export interface RoomState {
  v: 1;
  code: string;
  mode: RoomMode;
  className: string;
  createdAt: number;
  presenterHash: string;
  /**
   * Chave do modo "acompanhar" (somente leitura) para o grupo do apresentador.
   * Gerada no servidor e entregue só na visão do apresentador; não dá controle.
   */
  followKey?: string;
  rev: number;
  phase: Phase;
  scenario: number;
  sim: SimState;
  votes: Record<string, { letter: Letter; at: number }>;
  votingOpenedAt: number | null;
  rounds: Record<string, RoundRecord>;
  completed: number[];
  teams: TeamRecord[];
  showQr: boolean;
  /** Índice do slide teórico exibido no telão (0..12) ou null para exibir o simulador/QR Code. */
  slide?: number | null;
  lastActivity: number;
}

export type Command =
  | { type: "startSession" }
  | { type: "setSlide"; slide: number | null }
  | { type: "stepSlide"; delta: 1 | -1 }
  | { type: "selectScenario"; scenario: number }
  | { type: "start" }
  | { type: "pause" }
  | { type: "resume" }
  | { type: "setSpeed"; speed: Speed }
  | { type: "skipToCritical" }
  | { type: "openVoting" }
  | { type: "closeVoting" }
  | { type: "reveal" }
  | { type: "showConsequences" }
  | { type: "showExplanation" }
  | { type: "resumeFactory" }
  | { type: "completeScenario" }
  | { type: "next" }
  | { type: "restartScenario" }
  | { type: "resetSession" }
  | { type: "toggleQr" }
  | { type: "removeTeam"; teamId: string }
  | { type: "issueReconnect"; teamId: string }
  | { type: "addFakeTeams" }
  | { type: "fakeVote"; teamId: string; letter: Letter }
  | { type: "autoFakeVotes" };

export type CommandType = Command["type"];

export interface RoomDeps {
  now(): number;
  /** gera identificador aleatório (ids de equipe) */
  randomId(): string;
  /** gera código numérico de reconexão (6 dígitos) */
  randomCode(): string;
}

export class RoomError extends Error {
  constructor(
    public readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

function fail(code: string, message: string): never {
  throw new RoomError(code, message);
}

export function createRoomState(args: {
  code: string;
  mode: RoomMode;
  className: string;
  presenterHash: string;
  now: number;
  startWithSlides?: boolean;
}): RoomState {
  return {
    v: 1,
    code: args.code,
    mode: args.mode,
    className: args.className,
    createdAt: args.now,
    presenterHash: args.presenterHash,
    rev: 1,
    phase: "LOBBY",
    scenario: 0,
    sim: freshSim("normal"),
    votes: {},
    votingOpenedAt: null,
    rounds: {},
    completed: [],
    teams: [],
    showQr: true,
    slide: args.startWithSlides ? 0 : null,
    lastActivity: args.now,
  };
}

function freshSim(speed: Speed): SimState {
  return { stage: "pre", t0: 0, rt0: 0, startedAt: null, tickMs: SPEED_TICK_MS[speed], speed, manualPause: false, decision: null };
}

/** Relógio da simulação: mesmo cálculo no servidor e nos clientes. */
export function simClock(sim: SimState, now: number): { t: number; rt: number } {
  const el = sim.startedAt == null ? 0 : Math.max(0, (now - sim.startedAt) / sim.tickMs);
  if (sim.stage === "pre") return { t: Math.min(CRIT_T, sim.t0 + el), rt: 0 };
  const rt = Math.min(RESUME_TICKS, sim.rt0 + el);
  return { t: CRIT_T + rt, rt };
}

export function isAtLeast(phase: Phase, ref: Phase): boolean {
  return phaseIndex(phase) >= phaseIndex(ref);
}

/** Decisão mais votada; empate → null (o telão mostra que houve empate). */
export function majorityOf(votes: Record<string, Letter | null>): Letter | null {
  const count: Record<Letter, number> = { A: 0, B: 0, C: 0, D: 0 };
  for (const v of Object.values(votes)) if (v) count[v]++;
  const max = Math.max(...LETTERS.map((l) => count[l]));
  if (max === 0) return null;
  const top = LETTERS.filter((l) => count[l] === max);
  return top.length === 1 ? (top[0] ?? null) : null;
}

export interface RankingEntry {
  teamId: string;
  total: number;
  pos: number;
  tied: boolean;
}

export function teamTotals(state: RoomState): Record<string, number> {
  const totals: Record<string, number> = {};
  for (const t of state.teams) totals[t.id] = 0;
  for (const r of Object.values(state.rounds)) {
    for (const [id, pts] of Object.entries(r.points)) if (id in totals) totals[id] = (totals[id] ?? 0) + pts;
  }
  return totals;
}

/** Ranking com empates: equipes com a mesma pontuação dividem a posição. */
export function ranking(state: RoomState): RankingEntry[] {
  const totals = teamTotals(state);
  const list = state.teams.map((t) => ({ teamId: t.id, name: t.name, total: totals[t.id] ?? 0 }));
  list.sort((a, b) => b.total - a.total || a.name.localeCompare(b.name, "pt-BR"));
  return list.map((e) => {
    const better = list.filter((o) => o.total > e.total).length;
    const same = list.filter((o) => o.total === e.total).length;
    return { teamId: e.teamId, total: e.total, pos: better + 1, tied: same > 1 };
  });
}

const NAME_RE = /^[\p{L}\p{N} .'\-_]+$/u;

export function normalizeTeamName(raw: string): string {
  return raw.replace(/\s+/g, " ").trim();
}

export function validateTeamName(raw: string): string {
  const name = normalizeTeamName(raw);
  if (name.length < 2 || name.length > 24) fail("invalid_name", "O nome da equipe deve ter entre 2 e 24 caracteres.");
  if (!NAME_RE.test(name)) fail("invalid_name", "Use apenas letras, números, espaços e - _ . '");
  return name;
}

const FAKE_TEAMS = ["Equipe Atlas", "Equipe Byte", "Equipe Cobalto"];
/** Padrões de votos do ensaio (determinísticos, vindos do protótipo). */
const FAKE_PATTERNS: Letter[][] = [
  ["D", "C", "D"],
  ["B", "A", "B"],
  ["C", "C", "B"],
  ["A", "C", "A"],
  ["D", "D", "C"],
];

export class RoomCore {
  constructor(
    public state: RoomState,
    private readonly deps: RoomDeps,
  ) {}

  private bump(): void {
    this.state.rev++;
    this.state.lastActivity = this.deps.now();
  }

  private clock() {
    return simClock(this.state.sim, this.deps.now());
  }

  /** Aplica transições automáticas vencidas (alerta preventivo, pausa crítica, fim da retomada). */
  advance(): boolean {
    const s = this.state;
    const now = this.deps.now();
    let changed = false;
    for (let guard = 0; guard < 4; guard++) {
      const { t, rt } = simClock(s.sim, now);
      if (s.phase === "RUNNING" && s.sim.startedAt != null && t >= warnTick(s.scenario) && t < CRIT_T) {
        s.phase = "WARNING";
        changed = true;
        continue;
      }
      if ((s.phase === "RUNNING" || s.phase === "WARNING") && t >= CRIT_T) {
        s.sim = { ...s.sim, t0: CRIT_T, startedAt: null, manualPause: false };
        s.phase = "CRITICAL_PAUSED";
        changed = true;
        continue;
      }
      if (s.phase === "EXPLANATION" && s.sim.stage === "post" && s.sim.startedAt != null && rt >= RESUME_TICKS) {
        s.sim = { ...s.sim, rt0: RESUME_TICKS, startedAt: null, manualPause: false };
        changed = true;
        continue;
      }
      if (s.phase === "RESUMING" && rt >= RESUME_TICKS) {
        this.completeScenario();
        changed = true;
        continue;
      }
      break;
    }
    if (changed) this.bump();
    return changed;
  }

  /** Próximo instante em que o servidor precisa acordar (alarme). */
  nextDeadline(): number | null {
    const s = this.state;
    const sim = s.sim;
    if (sim.startedAt == null) return null;
    if (s.phase === "RUNNING" || s.phase === "WARNING") {
      const target = s.phase === "RUNNING" ? Math.min(warnTick(s.scenario), CRIT_T) : CRIT_T;
      return sim.startedAt + Math.max(0, target - sim.t0) * sim.tickMs;
    }
    if (s.phase === "RESUMING" || (s.phase === "EXPLANATION" && sim.stage === "post")) return sim.startedAt + Math.max(0, RESUME_TICKS - sim.rt0) * sim.tickMs;
    return null;
  }

  private freeze(): void {
    const { t, rt } = this.clock();
    this.state.sim = { ...this.state.sim, t0: this.state.sim.stage === "pre" ? t : this.state.sim.t0, rt0: rt, startedAt: null };
  }

  private requirePhase(...phases: Phase[]): void {
    if (!phases.includes(this.state.phase)) {
      fail("invalid_transition", `Ação indisponível na etapa atual (${this.state.phase}).`);
    }
  }

  private closeVotingIfComplete(): void {
    const s = this.state;
    if (s.phase === "VOTING_OPEN" && s.teams.length > 0 && s.teams.every((team) => s.votes[team.id] != null)) {
      s.phase = "VOTING_CLOSED";
    }
  }

  private completeScenario(): void {
    const s = this.state;
    if (!s.completed.includes(s.scenario)) s.completed.push(s.scenario);
    if (s.completed.length === SCENARIO_COUNT) {
      this.finishSession();
      return;
    }
    s.sim = { ...s.sim, rt0: RESUME_TICKS, startedAt: null, manualPause: false };
    s.phase = "SCENARIO_COMPLETED";
  }

  private finishSession(): void {
    const s = this.state;
    s.phase = "SESSION_COMPLETED";
    s.sim = { ...s.sim, rt0: RESUME_TICKS, startedAt: null, manualPause: false };
    s.votes = {};
  }

  private resetRound(scenario: number): void {
    const s = this.state;
    s.scenario = scenario;
    s.phase = "READY";
    s.sim = freshSim(s.sim.speed);
    s.votes = {};
    s.votingOpenedAt = null;
  }

  private requireRehearsal(): void {
    if (this.state.mode !== "rehearsal") fail("forbidden", "Disponível apenas no modo ensaio.");
  }

  /** Executa um comando do apresentador. Lança RoomError se inválido. */
  command(cmd: Command): void {
    this.advance();
    const s = this.state;
    const now = this.deps.now();
    switch (cmd.type) {
      case "startSession":
        this.requirePhase("LOBBY");
        s.slide = null;
        this.resetRound(0);
        break;
      case "setSlide": {
        if (cmd.slide !== null && (!Number.isInteger(cmd.slide) || cmd.slide < 0 || cmd.slide >= SLIDE_COUNT)) {
          fail("invalid", "Slide inválido.");
        }
        s.slide = cmd.slide;
        break;
      }
      case "stepSlide": {
        // Relativo ao slide atual do servidor: cliques rápidos (ou painel e celular ao mesmo tempo) não se anulam.
        if (cmd.delta !== 1 && cmd.delta !== -1) fail("invalid", "Passo de slide inválido.");
        if (s.slide == null) fail("invalid_transition", "Os slides não estão no telão.");
        s.slide = Math.min(SLIDE_COUNT - 1, Math.max(0, s.slide + cmd.delta));
        break;
      }
      case "selectScenario": {
        if (!Number.isInteger(cmd.scenario) || cmd.scenario < 0 || cmd.scenario >= SCENARIO_COUNT) fail("invalid", "Cenário inválido.");
        if (s.phase === "LOBBY" || s.phase === "SESSION_COMPLETED") fail("invalid_transition", "Inicie a apresentação antes de escolher um cenário.");
        if (s.phase === "VOTING_OPEN") fail("invalid_transition", "Encerre a votação antes de trocar de cenário.");
        // Re-selecionar um cenário já concluído o refaz do zero (como restartScenario): evita pontos
        // antigos que somem ao iniciar a rodada ou reaparecem ao trocar de cenário.
        delete s.rounds[String(cmd.scenario)];
        s.completed = s.completed.filter((i) => i !== cmd.scenario);
        this.resetRound(cmd.scenario);
        break;
      }
      case "start":
        this.requirePhase("READY");
        s.sim = { ...freshSim(s.sim.speed), startedAt: now };
        s.phase = "RUNNING";
        break;
      case "pause":
        this.requirePhase("RUNNING", "WARNING", "RESUMING");
        if (s.sim.manualPause) fail("invalid_transition", "A simulação já está pausada.");
        this.freeze();
        s.sim.manualPause = true;
        break;
      case "resume":
        this.requirePhase("RUNNING", "WARNING", "RESUMING");
        if (!s.sim.manualPause) fail("invalid_transition", "A simulação não está pausada.");
        s.sim = { ...s.sim, manualPause: false, startedAt: now };
        break;
      case "setSpeed": {
        const running = s.sim.startedAt != null;
        if (running) this.freeze();
        s.sim = { ...s.sim, speed: cmd.speed, tickMs: SPEED_TICK_MS[cmd.speed], startedAt: running ? now : null };
        break;
      }
      case "skipToCritical": {
        this.requirePhase("READY", "RUNNING", "WARNING");
        const { t } = this.clock();
        const target = Math.max(t, CRIT_T - 6);
        if (s.phase === "READY") s.phase = "RUNNING";
        s.sim = { ...s.sim, stage: "pre", t0: target, startedAt: now, manualPause: false };
        break;
      }
      case "openVoting":
        this.requirePhase("CRITICAL_PAUSED");
        s.phase = "VOTING_OPEN";
        s.votes = {};
        s.votingOpenedAt = now;
        break;
      case "closeVoting":
        this.requirePhase("VOTING_OPEN");
        s.phase = "VOTING_CLOSED";
        break;
      case "reveal":
        this.requirePhase("VOTING_CLOSED");
        s.phase = "RESULTS";
        break;
      case "showConsequences": {
        this.requirePhase("RESULTS");
        const votes: Record<string, Letter | null> = {};
        const points: Record<string, number> = {};
        for (const t of s.teams) {
          const v = s.votes[t.id]?.letter ?? null;
          votes[t.id] = v;
          points[t.id] = v ? optionScore(s.scenario, v) : 0;
        }
        s.rounds[String(s.scenario)] = { scenario: s.scenario, votes, points, majority: majorityOf(votes) };
        s.phase = "CONSEQUENCES";
        break;
      }
      case "showExplanation": {
        this.requirePhase("CONSEQUENCES");
        // A fábrica começa a se recuperar com a decisão mais votada enquanto o telão mostra a explicação.
        const round = s.rounds[String(s.scenario)];
        s.sim = { ...s.sim, stage: "post", t0: CRIT_T, rt0: 0, startedAt: now, manualPause: false, decision: round?.majority ?? null };
        s.phase = "EXPLANATION";
        break;
      }
      case "resumeFactory": {
        // Compatibilidade: leva a recuperação (já iniciada na explicação) para a tela da fábrica.
        this.requirePhase("EXPLANATION");
        const round = s.rounds[String(s.scenario)];
        const rt = s.sim.stage === "post" ? this.clock().rt : 0;
        s.sim = { ...s.sim, stage: "post", t0: CRIT_T, rt0: rt, startedAt: now, manualPause: false, decision: round?.majority ?? null };
        s.phase = "RESUMING";
        break;
      }
      case "completeScenario":
        this.requirePhase("EXPLANATION", "RESUMING");
        this.completeScenario();
        break;
      case "next": {
        this.requirePhase("EXPLANATION", "RESUMING", "SCENARIO_COMPLETED");
        if (!s.completed.includes(s.scenario)) s.completed.push(s.scenario);
        const pending = [...Array(SCENARIO_COUNT).keys()].filter((i) => !s.completed.includes(i));
        const after = pending.find((i) => i > s.scenario) ?? pending[0];
        if (after === undefined) {
          this.finishSession();
        } else {
          this.resetRound(after);
        }
        break;
      }
      case "restartScenario":
        if (s.phase === "LOBBY" || s.phase === "SESSION_COMPLETED") fail("invalid_transition", "Nenhum cenário em andamento.");
        delete s.rounds[String(s.scenario)];
        s.completed = s.completed.filter((i) => i !== s.scenario);
        this.resetRound(s.scenario);
        break;
      case "resetSession":
        s.rounds = {};
        s.completed = [];
        s.votes = {};
        s.votingOpenedAt = null;
        s.scenario = 0;
        s.phase = "LOBBY";
        s.sim = freshSim(s.sim.speed);
        s.showQr = true;
        s.slide = null;
        break;
      case "toggleQr":
        s.showQr = !s.showQr;
        break;
      case "removeTeam": {
        const idx = s.teams.findIndex((t) => t.id === cmd.teamId);
        if (idx < 0) fail("not_found", "Equipe não encontrada.");
        s.teams.splice(idx, 1);
        delete s.votes[cmd.teamId];
        this.closeVotingIfComplete();
        break;
      }
      case "issueReconnect": {
        const team = s.teams.find((t) => t.id === cmd.teamId);
        if (!team) fail("not_found", "Equipe não encontrada.");
        if (team.fake) fail("invalid", "Equipes fictícias não usam celular.");
        team.reconnect = { code: this.deps.randomCode(), expiresAt: now + RECONNECT_CODE_TTL_MS };
        break;
      }
      case "addFakeTeams": {
        this.requireRehearsal();
        for (const name of FAKE_TEAMS) {
          if (s.teams.some((t) => t.name.toLowerCase() === name.toLowerCase())) continue;
          if (s.teams.length >= MAX_TEAMS) break;
          this.addTeam(name, null, true);
        }
        break;
      }
      case "fakeVote": {
        this.requireRehearsal();
        const team = s.teams.find((t) => t.id === cmd.teamId);
        if (!team?.fake) fail("not_found", "Equipe fictícia não encontrada.");
        this.vote(team.id, s.scenario, cmd.letter);
        return; // vote() já incrementa a revisão
      }
      case "autoFakeVotes": {
        this.requireRehearsal();
        this.requirePhase("VOTING_OPEN");
        const pattern = FAKE_PATTERNS[s.scenario] ?? ["A", "B", "C"];
        s.teams
          .filter((t) => t.fake && !s.votes[t.id])
          .forEach((t, i) => {
            s.votes[t.id] = { letter: pattern[i % pattern.length] ?? "A", at: now };
          });
        this.closeVotingIfComplete();
        break;
      }
      default: {
        const never: never = cmd;
        fail("invalid", `Comando desconhecido: ${JSON.stringify(never)}`);
      }
    }
    this.bump();
  }

  private addTeam(name: string, tokenHash: string | null, fake: boolean): TeamRecord {
    const s = this.state;
    const usedColors = new Set(s.teams.map((t) => t.color));
    const color = TEAM_COLORS.find((c) => !usedColors.has(c)) ?? TEAM_COLORS[s.teams.length % TEAM_COLORS.length] ?? "#60A5FA";
    const team: TeamRecord = {
      id: this.deps.randomId(),
      name,
      initial: (name.replace(/^equipe\s+/i, "").charAt(0) || name.charAt(0)).toUpperCase(),
      color,
      tokenHash,
      joinedAt: this.deps.now(),
      fake,
      reconnect: null,
    };
    s.teams.push(team);
    return team;
  }

  /** Entrada de uma nova equipe. O token já chega com hash (gerado pelo servidor). */
  join(rawName: string, tokenHash: string): TeamRecord {
    this.advance();
    const s = this.state;
    if (s.phase === "SESSION_COMPLETED") fail("closed", "A apresentação já foi encerrada.");
    const name = validateTeamName(rawName);
    if (s.teams.some((t) => t.name.toLocaleLowerCase("pt-BR") === name.toLocaleLowerCase("pt-BR"))) {
      fail("name_taken", "Já existe uma equipe com esse nome. Se for a sua, peça ao apresentador um código de reconexão.");
    }
    if (s.teams.length >= MAX_TEAMS) fail("full", `A sala já tem ${MAX_TEAMS} equipes.`);
    const team = this.addTeam(name, tokenHash, false);
    this.bump();
    return team;
  }

  /** Recupera uma equipe em outro celular com o código emitido pelo apresentador. */
  reclaim(rawName: string, code: string, newTokenHash: string): TeamRecord {
    const s = this.state;
    const name = normalizeTeamName(rawName).toLocaleLowerCase("pt-BR");
    const team = s.teams.find((t) => t.name.toLocaleLowerCase("pt-BR") === name);
    const now = this.deps.now();
    if (!team || team.fake || !team.reconnect || team.reconnect.expiresAt < now || team.reconnect.code !== code.trim()) {
      // Limita tentativas: após RECONNECT_MAX_FAILS erros, o código deixa de valer (evita força bruta).
      if (team?.reconnect && team.reconnect.expiresAt >= now) {
        team.reconnect.fails = (team.reconnect.fails ?? 0) + 1;
        if (team.reconnect.fails >= RECONNECT_MAX_FAILS) team.reconnect = null;
        this.bump();
      }
      fail("reclaim_failed", "Código de reconexão inválido ou expirado. Peça um novo código ao apresentador.");
    }
    team.tokenHash = newTokenHash;
    team.reconnect = null;
    this.bump();
    return team;
  }

  findTeamByTokenHash(hash: string): TeamRecord | undefined {
    return this.state.teams.find((t) => t.tokenHash != null && t.tokenHash === hash);
  }

  /** Voto de uma equipe. Retorna "accepted" ou "duplicate" (mesma escolha reenviada). */
  vote(teamId: string, scenario: number, letter: Letter): "accepted" | "duplicate" {
    this.advance();
    const s = this.state;
    if (!LETTERS.includes(letter)) fail("invalid", "Alternativa inválida.");
    if (!s.teams.some((t) => t.id === teamId)) fail("not_found", "Equipe não encontrada nesta sala.");
    const prev = s.votes[teamId];
    if (s.phase === "VOTING_CLOSED" && scenario === s.scenario && prev?.letter === letter) return "duplicate";
    if (s.phase !== "VOTING_OPEN") fail("voting_closed", "A votação não está aberta.");
    if (scenario !== s.scenario) fail("stale_round", "Este voto pertence a outra rodada.");
    if (prev) {
      if (prev.letter === letter) return "duplicate";
      fail("already_voted", "Sua equipe já votou nesta rodada. O voto não pode ser alterado.");
    }
    s.votes[teamId] = { letter, at: this.deps.now() };
    this.closeVotingIfComplete();
    this.bump();
    return "accepted";
  }

  scenarioDef() {
    return getScenario(this.state.scenario);
  }
}
