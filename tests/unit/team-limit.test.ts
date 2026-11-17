import { describe, expect, it } from "vitest";
import { createRoomState, MAX_TEAMS, RoomCore, RoomError } from "../../shared/room";

describe("limite de equipes por sala", () => {
  it("aceita até 15 equipes e recusa a seguinte", () => {
    let id = 0;
    const core = new RoomCore(createRoomState({ code: "F4-TEST", mode: "live", className: "Turma", presenterHash: "h", now: 1_000_000 }), {
      now: () => 1_000_000,
      randomId: () => `t${++id}`,
      randomCode: () => "123456",
    });
    expect(MAX_TEAMS).toBe(15);
    for (let i = 1; i <= MAX_TEAMS; i++) core.join(`Equipe ${i}`, `h${i}`);
    expect(core.state.teams).toHaveLength(15);
    expect(() => core.join("Equipe 16", "h16")).toThrow(RoomError);
    expect(() => core.join("Equipe 16", "h16")).toThrow(/15 equipes/);
  });
});
