/**
 * Limite de equipes no servidor real: 15 entram, a 16ª é recusada e a sala segue funcionando.
 */
import { afterAll, describe, expect, it } from "vitest";
import type { PresenterView, PublicView } from "../../shared/views";
import { Client, createRoom, serverReachable } from "./client";

const NOMES = ["Atlas", "Byte", "Cobalto", "Delta", "Eclipse", "Fênix", "Gama", "Hélio", "Ícaro", "Júpiter", "Kappa", "Lótus", "Meteoro", "Nimbus", "Órion"].map((n) => `Equipe ${n}`);

describe("limite de 15 equipes (servidor real)", () => {
  const clients: Client[] = [];
  afterAll(() => clients.forEach((c) => c.close()));

  it("aceita 15 equipes, recusa a 16ª e mostra todas no telão", async () => {
    if (!(await serverReachable())) {
      console.warn('Servidor indisponível. Rode "npm run dev" antes de "npm run test:e2e".');
      return;
    }
    const { code, presenterToken } = await createRoom();
    const presenter = new Client(code, "presenter", presenterToken);
    const screen = new Client(code, "screen");
    clients.push(presenter, screen);
    await presenter.connect();
    await screen.connect();

    for (const name of NOMES) {
      const t = new Client(code, "team");
      clients.push(t);
      await t.connect();
      const ack = await t.request({ type: "join", name });
      expect(ack.ok, name).toBe(true);
    }

    const extra = new Client(code, "team");
    clients.push(extra);
    await extra.connect();
    const recusada = await extra.request({ type: "join", name: "Equipe Extra" });
    expect(recusada.ok).toBe(false);

    await presenter.until(() => (presenter.view as PresenterView).teams.length === 15);
    await screen.until(() => (screen.view as PublicView).teams.length === 15);
    expect((screen.view as PublicView).teams.map((t) => t.name)).not.toContain("Equipe Extra");
  });
});
