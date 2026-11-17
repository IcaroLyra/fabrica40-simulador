/**
 * Avanço por seta/mouse (src/lib/advance.ts): o que cada passo executa e quando é ignorado.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CRIT_T } from "../../shared/engine";
import { createRoomState, RoomCore, type Command } from "../../shared/room";
import { SLIDE_COUNT } from "../../shared/slides";
import { SPEED_TICK_MS, type Phase } from "../../shared/types";
import { presenterView, type PresenterView } from "../../shared/views";
import { stepPresenter } from "../../src/lib/advance";

function view(setup?: (core: RoomCore) => void): PresenterView {
  let id = 0;
  const now = 1_000_000;
  const core = new RoomCore(createRoomState({ code: "F4-TEST", mode: "live", className: "Turma", presenterHash: "h", now }), {
    now: () => now,
    randomId: () => `t${++id}`,
    randomCode: () => "123456",
  });
  const t = core.join("Equipe Atlas", "ha");
  setup?.(core);
  return presenterView(core.state, new Set([t.id]), now);
}

let modal: unknown = null;
beforeEach(() => {
  modal = null;
  vi.stubGlobal("document", { querySelector: () => modal });
  vi.stubGlobal("confirm", () => true);
});
afterEach(() => vi.unstubAllGlobals());

function run() {
  return vi.fn(async (_cmd: Command, _expect?: Phase) => true);
}

describe("stepPresenter com slides no telão", () => {
  it("avança um slide", () => {
    const v = view((c) => c.command({ type: "setSlide", slide: 3 }));
    const r = run();
    expect(stepPresenter(1, v, r, 0)).toBe(true);
    expect(r).toHaveBeenCalledWith({ type: "stepSlide", delta: 1 });
  });

  it("volta um slide", () => {
    const v = view((c) => c.command({ type: "setSlide", slide: 3 }));
    const r = run();
    expect(stepPresenter(-1, v, r, 0)).toBe(true);
    expect(r).toHaveBeenCalledWith({ type: "stepSlide", delta: -1 });
  });

  it("no primeiro slide, voltar é ignorado (devolve false e não envia nada)", () => {
    const v = view((c) => c.command({ type: "setSlide", slide: 0 }));
    const r = run();
    expect(stepPresenter(-1, v, r, 0)).toBe(false);
    expect(r).not.toHaveBeenCalled();
  });

  it("no último slide, avançar tira os slides do telão", () => {
    const v = view((c) => c.command({ type: "setSlide", slide: SLIDE_COUNT - 1 }));
    const r = run();
    expect(stepPresenter(1, v, r, 0)).toBe(true);
    expect(r).toHaveBeenCalledWith({ type: "setSlide", slide: null });
  });
});

describe("stepPresenter no jogo", () => {
  it("avança executando a ação recomendada com a fase esperada", () => {
    const v = view((c) => c.command({ type: "startSession" }));
    expect(v.phase).toBe("READY");
    const r = run();
    expect(stepPresenter(1, v, r, 0)).toBe(true);
    expect(r).toHaveBeenCalledTimes(1);
    expect(r).toHaveBeenCalledWith({ type: "start" }, "READY");
  });

  it("voltar no jogo é ignorado", () => {
    const v = view((c) => c.command({ type: "startSession" }));
    const r = run();
    expect(stepPresenter(-1, v, r, 0)).toBe(false);
    expect(r).not.toHaveBeenCalled();
  });

  it("não age com um diálogo aberto", () => {
    modal = {};
    const slides = view((c) => c.command({ type: "setSlide", slide: 2 }));
    const game = view((c) => c.command({ type: "startSession" }));
    const r = run();
    expect(stepPresenter(1, slides, r, 0)).toBe(false);
    expect(stepPresenter(1, game, r, 0)).toBe(false);
    expect(r).not.toHaveBeenCalled();
  });

  function votacao(todosVotaram: boolean): PresenterView {
    let now = 1_000_000;
    let id = 0;
    const core = new RoomCore(createRoomState({ code: "F4-TEST", mode: "live", className: "Turma", presenterHash: "h", now }), {
      now: () => now,
      randomId: () => `t${++id}`,
      randomCode: () => "123456",
    });
    const a = core.join("Equipe Atlas", "ha");
    const b = core.join("Equipe Byte", "hb");
    core.command({ type: "startSession" });
    core.command({ type: "start" });
    now += CRIT_T * SPEED_TICK_MS.normal + 10;
    core.advance();
    core.command({ type: "openVoting" });
    core.vote(a.id, 0, "A");
    if (todosVotaram) core.vote(b.id, 0, "B");
    return presenterView(core.state, new Set(), now);
  }

  it("com a votação aberta, o passo não executa nada (não encerra a votação antes da hora)", () => {
    const v = votacao(false);
    expect(v.phase).toBe("VOTING_OPEN");
    const r = run();
    expect(stepPresenter(1, v, r, 0)).toBe(false);
    expect(r).not.toHaveBeenCalled();
  });

  it("com a votação encerrada, o passo revela as decisões, exigindo a fase VOTING_CLOSED", () => {
    const v = votacao(true);
    expect(v.phase).toBe("VOTING_CLOSED");
    const r = run();
    expect(stepPresenter(1, v, r, 0)).toBe(true);
    expect(r).toHaveBeenCalledWith({ type: "reveal" }, "VOTING_CLOSED");
  });
});
