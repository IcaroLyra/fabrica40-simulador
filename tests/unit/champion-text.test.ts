import { describe, expect, it } from "vitest";
import { championText } from "../../src/lib/champion-text";

describe("texto do banner de campeãs", () => {
  it("devolve texto vazio quando não há campeãs", () => {
    expect(championText([])).toBe("");
  });

  it("mantém o nome de uma única campeã", () => {
    expect(championText([{ name: "Equipe Atlas" }])).toBe("Equipe Atlas!");
  });

  it("mantém os nomes e a indicação de empate para duas campeãs", () => {
    expect(championText([{ name: "Equipe Atlas" }, { name: "Equipe Byte" }])).toBe("Equipe Atlas e Equipe Byte (empate)!");
  });

  it.each([3, 15])("resume %i campeãs sem listar os nomes", (count) => {
    const champions = Array.from({ length: count }, (_, i) => ({ name: `Equipe com nome comprido ${i + 1}` }));
    expect(championText(champions)).toBe(`${count} equipes empatadas na liderança!`);
  });
});
