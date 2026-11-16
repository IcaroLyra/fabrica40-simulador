import { describe, expect, it } from "vitest";
import { CRIT_T, RESUME_TICKS, warnTick } from "../../shared/engine";
import { createRoomState, RoomCore, RoomError, simClock, type Command } from "../../shared/room";
import { optionScore, SCENARIOS } from "../../shared/scenarios";
import { SPEED_TICK_MS } from "../../shared/types";
import { presenterView, publicView, teamView } from "../../shared/views";

function setup(mode: "live" | "rehearsal" = "live") {
  let now = 1_000_000;
  let id = 0;
  const clock = { advance: (ms: number) => (now += ms), get: () => now };
  const core = new RoomCore(createRoomState({ code: "F4-TEST", mode, className: "Turma", presenterHash: "h", now }), {
    now: () => now,
    randomId: () => `t${++id}`,
    randomCode: () => "123456",
  });
  return { core, clock };
}

const tick = SPEED_TICK_MS.normal;

function cmd(core: RoomCore, c: Command) {
  core.command(c);
}

function runToCritical(core: RoomCore, clock: { advance(ms: number): number }) {
  cmd(core, { type: "start" });
  clock.advance(CRIT_T * tick + 10);
  core.advance();
}

describe("máquina de estados da sala", () => {
  it("segue o fluxo completo com pausa automática no limite crítico", () => {
    const { core, clock } = setup();
    const a = core.join("Equipe Atlas", "ha");
    const b = core.join("Equipe Byte", "hb");
    expect(core.state.phase).toBe("LOBBY");
    cmd(core, { type: "startSession" });
    expect(core.state.phase).toBe("READY");
    cmd(core, { type: "start" });
    expect(core.state.phase).toBe("RUNNING");

    // alerta preventivo
    clock.advance(Math.ceil(warnTick(0)) * tick + 5);
    core.advance();
    expect(core.state.phase).toBe("WARNING");

    // pausa automática
    clock.advance(CRIT_T * tick);
    core.advance();
    expect(core.state.phase).toBe("CRITICAL_PAUSED");
    expect(simClock(core.state.sim, clock.get()).t).toBe(CRIT_T);

    // indicadores congelados durante a pausa
    clock.advance(60_000);
    expect(simClock(core.state.sim, clock.get()).t).toBe(CRIT_T);

    cmd(core, { type: "openVoting" });
    expect(core.vote(a.id, 0, "A")).toBe("accepted");
    expect(core.state.phase).toBe("VOTING_OPEN");
    expect(core.vote(b.id, 0, "C")).toBe("accepted");
    expect(core.state.phase).toBe("VOTING_CLOSED");
    expect(core.vote(b.id, 0, "C")).toBe("duplicate");
    cmd(core, { type: "reveal" });
    cmd(core, { type: "showConsequences" });
    expect(core.state.rounds["0"]?.points[a.id]).toBe(optionScore(0, "A"));
    expect(core.state.rounds["0"]?.points[b.id]).toBe(optionScore(0, "C"));
    cmd(core, { type: "showExplanation" });
    cmd(core, { type: "resumeFactory" });
    expect(core.state.phase).toBe("RESUMING");
    expect(core.state.sim.decision).toBeNull(); // empate A x C
    clock.advance(RESUME_TICKS * tick + 10);
    core.advance();
    expect(core.state.phase).toBe("SCENARIO_COMPLETED");
    cmd(core, { type: "next" });
    expect(core.state.phase).toBe("READY");
    expect(core.state.scenario).toBe(1);
  });

  it("rejeita transições inválidas (ex.: revelar antes de encerrar a votação)", () => {
    const { core, clock } = setup();
    core.join("Equipe Atlas", "ha");
    cmd(core, { type: "startSession" });
    expect(() => cmd(core, { type: "reveal" })).toThrow(RoomError);
    expect(() => cmd(core, { type: "openVoting" })).toThrow(RoomError);
    runToCritical(core, clock);
    cmd(core, { type: "openVoting" });
    expect(() => cmd(core, { type: "reveal" })).toThrow(/indisponível/);
    expect(() => cmd(core, { type: "showConsequences" })).toThrow(RoomError);
  });

  it("aceita um voto por equipe, ignora reenvio idêntico e rejeita alteração, atraso e rodada errada", () => {
    const { core, clock } = setup();
    const a = core.join("Equipe Atlas", "ha");
    core.join("Equipe Byte", "hb");
    cmd(core, { type: "startSession" });
    expect(() => core.vote(a.id, 0, "A")).toThrow(/não está aberta/);
    runToCritical(core, clock);
    cmd(core, { type: "openVoting" });
    expect(() => core.vote(a.id, 3, "A")).toThrow(/outra rodada/);
    expect(core.vote(a.id, 0, "B")).toBe("accepted");
    expect(core.vote(a.id, 0, "B")).toBe("duplicate");
    expect(() => core.vote(a.id, 0, "A")).toThrow(/já votou/);
    expect(() => core.vote("intruso", 0, "A")).toThrow(/não encontrada/);
    cmd(core, { type: "closeVoting" });
    expect(() => core.vote(a.id, 0, "C")).toThrow(/não está aberta/);
    expect(core.state.votes[a.id]?.letter).toBe("B");
  });

  it("encerra após remover a última equipe pendente e mantém a votação aberta sem equipes", () => {
    const { core, clock } = setup();
    const a = core.join("Equipe Atlas", "ha");
    const b = core.join("Equipe Byte", "hb");
    cmd(core, { type: "startSession" });
    runToCritical(core, clock);
    cmd(core, { type: "openVoting" });
    core.vote(a.id, 0, "A");
    cmd(core, { type: "removeTeam", teamId: b.id });
    expect(core.state.phase).toBe("VOTING_CLOSED");

    cmd(core, { type: "restartScenario" });
    runToCritical(core, clock);
    cmd(core, { type: "openVoting" });
    cmd(core, { type: "removeTeam", teamId: a.id });
    expect(core.state.phase).toBe("VOTING_OPEN");
  });

  it("não revela escolhas antes da autorização em nenhuma visão pública", () => {
    const { core, clock } = setup();
    const a = core.join("Equipe Atlas", "ha");
    const b = core.join("Equipe Byte", "hb");
    cmd(core, { type: "startSession" });
    runToCritical(core, clock);
    cmd(core, { type: "openVoting" });
    core.vote(a.id, 0, "C");
    const online = new Set([a.id, b.id]);
    const now = clock.get();

    const pub = publicView(core.state, online, now);
    const pres = presenterView(core.state, online, now);
    const teamB = teamView(core.state, online, now, b.id);
    const teamA = teamView(core.state, online, now, a.id);
    for (const v of [pub, pres, teamB]) {
      expect(v.decisions).toBeNull();
      expect(JSON.stringify(v)).not.toContain('"C"');
    }
    expect(pres.privateVotes).toBeNull();
    expect(pub.votedCount).toBe(1);
    expect(teamA.me?.vote).toBe("C"); // a equipe vê o próprio voto
    expect(teamB.me?.vote).toBeNull();

    cmd(core, { type: "closeVoting" });
    expect(publicView(core.state, online, now).decisions).toBeNull();
    expect(presenterView(core.state, online, now).privateVotes).toEqual({ [a.id]: "C" });

    cmd(core, { type: "reveal" });
    expect(publicView(core.state, online, now).decisions).toEqual([
      { teamId: a.id, letter: "C" },
      { teamId: b.id, letter: null },
    ]);
    // pontos só aparecem nas consequências
    expect(publicView(core.state, online, now).results).toBeNull();
    expect(publicView(core.state, online, now).teams.every((t) => t.total === 0)).toBe(true);
    cmd(core, { type: "showConsequences" });
    expect(publicView(core.state, online, now).results?.find((r) => r.teamId === a.id)?.points).toBe(optionScore(0, "C"));
  });

  it("nunca expõe tokens nas visões", () => {
    const { core } = setup();
    core.join("Equipe Atlas", "segredo-hash-equipe");
    const json = JSON.stringify(presenterView(core.state, new Set(), 0)) + JSON.stringify(publicView(core.state, new Set(), 0));
    expect(json).not.toContain("segredo-hash-equipe");
    expect(json).not.toContain("presenterHash");
  });

  it("pausa manual congela e retomada continua de onde parou", () => {
    const { core, clock } = setup();
    cmd(core, { type: "startSession" });
    cmd(core, { type: "start" });
    clock.advance(10 * tick);
    cmd(core, { type: "pause" });
    const frozen = simClock(core.state.sim, clock.get()).t;
    clock.advance(100 * tick);
    core.advance();
    expect(simClock(core.state.sim, clock.get()).t).toBe(frozen);
    expect(core.state.phase).toBe("RUNNING");
    expect(core.nextDeadline()).toBeNull();
    cmd(core, { type: "resume" });
    clock.advance(5 * tick);
    expect(simClock(core.state.sim, clock.get()).t).toBeCloseTo(frozen + 5, 5);
  });

  it("reiniciar o cenário descarta votos e pontos da rodada", () => {
    const { core, clock } = setup();
    const a = core.join("Equipe Atlas", "ha");
    cmd(core, { type: "startSession" });
    runToCritical(core, clock);
    cmd(core, { type: "openVoting" });
    core.vote(a.id, 0, "A");
    cmd(core, { type: "reveal" });
    cmd(core, { type: "showConsequences" });
    cmd(core, { type: "restartScenario" });
    expect(core.state.phase).toBe("READY");
    expect(core.state.rounds["0"]).toBeUndefined();
    expect(core.state.votes).toEqual({});
  });

  it("a explicação já recupera a fábrica com a decisão mais votada e o placar vem em seguida", () => {
    const { core, clock } = setup();
    const a = core.join("Equipe Atlas", "ha");
    cmd(core, { type: "startSession" });
    runToCritical(core, clock);
    cmd(core, { type: "openVoting" });
    core.vote(a.id, 0, "B");
    cmd(core, { type: "reveal" });
    cmd(core, { type: "showConsequences" });
    cmd(core, { type: "showExplanation" });
    expect(core.state.phase).toBe("EXPLANATION");
    expect(core.state.sim.stage).toBe("post");
    expect(core.state.sim.decision).toBe("B");
    expect(core.state.sim.startedAt).not.toBeNull();
    expect(core.nextDeadline()).not.toBeNull();
    clock.advance(RESUME_TICKS * core.state.sim.tickMs + 10);
    core.advance();
    // a recuperação termina, mas a explicação continua no telão até o apresentador avançar
    expect(core.state.phase).toBe("EXPLANATION");
    expect(core.state.sim.startedAt).toBeNull();
    expect(simClock(core.state.sim, clock.get()).rt).toBe(RESUME_TICKS);
    cmd(core, { type: "completeScenario" });
    expect(core.state.phase).toBe("SCENARIO_COMPLETED");
  });

  it("ranking trata empates de forma justa", () => {
    const { core, clock } = setup();
    const a = core.join("Equipe Atlas", "ha");
    const b = core.join("Equipe Byte", "hb");
    const c = core.join("Equipe Cobalto", "hc");
    cmd(core, { type: "startSession" });
    runToCritical(core, clock);
    cmd(core, { type: "openVoting" });
    // cenário 1: a recomendada tem a maior pontuação; outra alternativa rende menos
    const best = SCENARIOS[0]!.recommended;
    const worse = SCENARIOS[0]!.options.find((o) => o.letter !== best)!.letter;
    core.vote(a.id, 0, best);
    core.vote(b.id, 0, worse);
    core.vote(c.id, 0, best);
    cmd(core, { type: "reveal" });
    cmd(core, { type: "showConsequences" });
    const teams = publicView(core.state, new Set(), clock.get()).teams;
    const byId = Object.fromEntries(teams.map((t) => [t.id, t]));
    expect(byId[a.id]!.pos).toBe(1);
    expect(byId[c.id]!.pos).toBe(1);
    expect(byId[a.id]!.tied).toBe(true);
    expect(byId[b.id]!.pos).toBe(3);
  });

  it("valida nomes e impede assumir outra equipe sem código do apresentador", () => {
    const { core } = setup();
    const a = core.join("Equipe Atlas", "ha");
    expect(() => core.join("equipe atlas", "hx")).toThrow(/Já existe/);
    expect(() => core.join("x", "hx")).toThrow(/entre 2 e 24/);
    expect(() => core.join("<script>", "hx")).toThrow(RoomError);
    expect(() => core.reclaim("Equipe Atlas", "123456", "novo")).toThrow(/inválido/);
    cmd(core, { type: "issueReconnect", teamId: a.id });
    expect(() => core.reclaim("Equipe Atlas", "000000", "novo")).toThrow(/inválido/);
    const t = core.reclaim("Equipe Atlas", "123456", "novo");
    expect(t.id).toBe(a.id);
    expect(core.findTeamByTokenHash("ha")).toBeUndefined();
    expect(core.findTeamByTokenHash("novo")?.id).toBe(a.id);
    // código é de uso único
    expect(() => core.reclaim("Equipe Atlas", "123456", "outro")).toThrow(/inválido/);
  });

  it("comandos de ensaio são bloqueados em salas reais", () => {
    const { core } = setup("live");
    expect(() => cmd(core, { type: "addFakeTeams" })).toThrow(/ensaio/);
    const r = setup("rehearsal");
    cmd(r.core, { type: "addFakeTeams" });
    expect(r.core.state.teams).toHaveLength(3);
  });

  it("apresentação completa de 5 rodadas termina no ranking final", () => {
    const { core, clock } = setup("rehearsal");
    cmd(core, { type: "addFakeTeams" });
    cmd(core, { type: "startSession" });
    for (let r = 0; r < 5; r++) {
      expect(core.state.scenario).toBe(r);
      runToCritical(core, clock);
      cmd(core, { type: "openVoting" });
      cmd(core, { type: "autoFakeVotes" });
      expect(core.state.phase).toBe("VOTING_CLOSED");
      cmd(core, { type: "reveal" });
      cmd(core, { type: "showConsequences" });
      cmd(core, { type: "showExplanation" });
      cmd(core, { type: "completeScenario" });
      if (r < 4) cmd(core, { type: "next" });
    }
    expect(core.state.phase).toBe("SESSION_COMPLETED");
    const v = publicView(core.state, new Set(), clock.get());
    expect(v.history).toHaveLength(5);
    expect(v.teams[0]!.total).toBeGreaterThan(0);
    cmd(core, { type: "resetSession" });
    expect(core.state.phase).toBe("LOBBY");
    expect(core.state.teams).toHaveLength(3);
    expect(Object.keys(core.state.rounds)).toHaveLength(0);
  });
});
