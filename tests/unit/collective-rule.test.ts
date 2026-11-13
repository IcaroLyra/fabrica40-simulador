/**
 * Regra da fábrica principal (telão) após a votação — documentada em docs/APRESENTACAO-PRESENCIAL.md.
 * A fábrica principal aplica a alternativa mais votada; empate ou nenhum voto → sem intervenção.
 * Cada equipe recebe pontos pela própria escolha (sem voto = 0).
 */
import { describe, expect, it } from "vitest";
import { createRoomState, majorityOf, RoomCore } from "../../shared/room";
import { optionScore } from "../../shared/scenarios";

describe("estado global da fábrica após a votação", () => {
  it("maioria simples define a decisão; empate e ausência de votos não definem", () => {
    expect(majorityOf({ a: "A", b: "A", c: "C" })).toBe("A");
    expect(majorityOf({ a: "B", b: null, c: null })).toBe("B");
    expect(majorityOf({ a: "A", b: "B", c: "C" })).toBeNull();
    expect(majorityOf({ a: "A", b: "A", c: "B", d: "B" })).toBeNull();
    expect(majorityOf({ a: null, b: null })).toBeNull();
    expect(majorityOf({})).toBeNull();
  });

  it("consequências individuais, retomada com a mais votada e novo cenário começando do estado normal", () => {
    let now = 1_000;
    let id = 0;
    const core = new RoomCore(createRoomState({ code: "F4-TEST", mode: "live", className: "", presenterHash: "h", now }), {
      now: () => now,
      randomId: () => `t${++id}`,
      randomCode: () => "123456",
    });
    const a = core.join("Alfa", "ha");
    const b = core.join("Beta", "hb");
    const g = core.join("Gama", "hg");
    core.command({ type: "startSession" });
    core.command({ type: "start" });
    core.command({ type: "skipToCritical" });
    now += 60_000;
    core.advance();
    expect(core.state.phase).toBe("CRITICAL_PAUSED");
    core.command({ type: "openVoting" });
    core.vote(a.id, 0, "C");
    core.vote(b.id, 0, "C");
    core.vote(g.id, 0, "A");
    for (const c of ["closeVoting", "reveal", "showConsequences", "showExplanation", "resumeFactory"] as const) core.command({ type: c });
    const round = core.state.rounds["0"]!;
    expect(round.points).toEqual({ [a.id]: optionScore(0, "C"), [b.id]: optionScore(0, "C"), [g.id]: optionScore(0, "A") });
    expect(round.majority).toBe("C");
    expect(core.state.sim.decision).toBe("C");
    core.command({ type: "next" });
    // a rodada seguinte começa em operação normal, sem herdar a decisão anterior
    expect(core.state.scenario).toBe(1);
    expect(core.state.sim.decision).toBeNull();
    expect(core.state.sim.stage).toBe("pre");
    expect(core.state.sim.t0).toBe(0);
  });
});

describe("cobertura dos temas da atividade", () => {
  it("os 8 temas fundamentais estão presentes e o 9º é marcado como complementar", async () => {
    const { HOME_TECHS } = await import("../../shared/scenarios");
    const core = HOME_TECHS.filter((t) => t.core).map((t) => t.name);
    expect(core).toHaveLength(8);
    for (const k of ["nuvem", "Internet das Coisas", "Big Data", "Segurança digital", "Manufatura digital", "Manufatura aditiva", "Integração vertical", "Robótica avançada"]) {
      expect(core.some((n) => n.includes(k)), k).toBe(true);
    }
    expect(HOME_TECHS.filter((t) => !t.core).map((t) => t.name)).toEqual(["Integração de sistemas"]);
  });
});
