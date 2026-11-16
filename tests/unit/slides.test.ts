import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { commandSchema } from "../../shared/protocol";
import { createRoomState, RoomCore, RoomError } from "../../shared/room";
import { SLIDE_COUNT, SLIDES } from "../../shared/slides";
import { publicView } from "../../shared/views";
import { SlideView } from "../../src/components/SlideView";
import { Screen } from "../../src/pages/ScreenPage";

function makeRoom(startWithSlides = false) {
  let now = 1_000_000;
  let id = 0;
  return {
    now: () => now,
    core: new RoomCore(createRoomState({ code: "F4-SLID", mode: "live", className: "AIT-ELM-02", presenterHash: "h", now, startWithSlides }), {
      now: () => now,
      randomId: () => `t${++id}`,
      randomCode: () => "123456",
    }),
  };
}

describe("apresentação de slides integrada ao telão", () => {
  it("inicia no slide 0 quando startWithSlides=true e limpa ao ir para a parte prática ou iniciar sessão", () => {
    const { core, now } = makeRoom(true);
    expect(core.state.phase).toBe("LOBBY");
    expect(core.state.slide).toBe(0);

    core.command({ type: "setSlide", slide: 12 });
    expect(publicView(core.state, new Set(), now()).slide).toBe(12);

    core.command({ type: "setSlide", slide: null });
    expect(publicView(core.state, new Set(), now()).slide).toBeNull();

    // mesmo que um slide esteja aberto, startSession leva direto ao simulador
    core.command({ type: "setSlide", slide: 4 });
    core.command({ type: "startSession" });
    expect(core.state.phase).toBe("READY");
    expect(core.state.slide).toBeNull();
  });

  it("rejeita índices de slide inválidos no RoomCore e no schema Zod", () => {
    const { core } = makeRoom(false);
    expect(() => core.command({ type: "setSlide", slide: -1 })).toThrow(RoomError);
    expect(() => core.command({ type: "setSlide", slide: SLIDE_COUNT })).toThrow(RoomError);
    expect(() => core.command({ type: "setSlide", slide: 1.5 })).toThrow(RoomError);

    expect(commandSchema.safeParse({ type: "setSlide", slide: 0 }).success).toBe(true);
    expect(commandSchema.safeParse({ type: "setSlide", slide: null }).success).toBe(true);
    expect(commandSchema.safeParse({ type: "setSlide", slide: SLIDE_COUNT }).success).toBe(false);
    expect(commandSchema.safeParse({ type: "setSlide", slide: -1 }).success).toBe(false);
  });

  it("stepSlide avança a partir do slide do servidor: cliques rápidos não se perdem", () => {
    const { core } = makeRoom(true);
    // dois cliques enviados antes de a tela receber a atualização
    core.command({ type: "stepSlide", delta: 1 });
    core.command({ type: "stepSlide", delta: 1 });
    expect(core.state.slide).toBe(2);
    core.command({ type: "stepSlide", delta: -1 });
    expect(core.state.slide).toBe(1);

    // limites: não passa do primeiro nem do último
    core.command({ type: "setSlide", slide: 0 });
    core.command({ type: "stepSlide", delta: -1 });
    expect(core.state.slide).toBe(0);
    core.command({ type: "setSlide", slide: SLIDE_COUNT - 1 });
    core.command({ type: "stepSlide", delta: 1 });
    expect(core.state.slide).toBe(SLIDE_COUNT - 1);

    // sem slides no telão, o passo é recusado em vez de reabrir os slides
    core.command({ type: "setSlide", slide: null });
    expect(() => core.command({ type: "stepSlide", delta: 1 })).toThrow(RoomError);
    expect(core.state.slide).toBeNull();

    expect(commandSchema.safeParse({ type: "stepSlide", delta: 1 }).success).toBe(true);
    expect(commandSchema.safeParse({ type: "stepSlide", delta: 2 }).success).toBe(false);
  });

  it("renderiza todas as 14 folhas sem erro e alterna com a tela prática do telão", () => {
    expect(SLIDES).toHaveLength(14);
    for (const s of SLIDES) {
      const html = renderToStaticMarkup(createElement(SlideView, { slide: s.index }));
      expect(html.toUpperCase()).toContain(s.title.toUpperCase().split(" ")[0]!);
    }

    const { core, now } = makeRoom(true);
    const onSlide = renderToStaticMarkup(createElement(Screen, { v: publicView(core.state, new Set(), now()), offset: 0, status: "open", join: null }));
    // o slide 0 é a entrada na sala (QR Code); a capa vem logo depois
    expect(onSlide).toContain("ENTRE");
    expect(onSlide).not.toContain("Como jogar");
    const live = renderToStaticMarkup(
      createElement(Screen, { v: publicView(core.state, new Set(), now()), offset: 0, status: "open", join: { url: "http://192.168.0.2:5173/entrar/F4-TEST", host: "192.168.0.2:5173", loopback: false } }),
    );
    expect(live).toContain(core.state.code);
    core.command({ type: "setSlide", slide: 1 });
    const cover = renderToStaticMarkup(createElement(Screen, { v: publicView(core.state, new Set(), now()), offset: 0, status: "open", join: null }));
    expect(cover).toContain("SENAI · ELETROMECÂNICA · AIT-ELM-02");

    core.command({ type: "setSlide", slide: null });
    const onLobby = renderToStaticMarkup(createElement(Screen, { v: publicView(core.state, new Set(), now()), offset: 0, status: "open", join: null }));
    expect(onLobby).toContain("Como jogar");
    expect(onLobby).toContain("Como funciona a pontuação");
    expect(onLobby).toContain("84 pontos");
  });
});
