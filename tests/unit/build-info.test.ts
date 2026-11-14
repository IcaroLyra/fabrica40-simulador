/** Identificação da versão publicada: SHA curto, sem expor nenhum outro valor do ambiente. */
import { describe, expect, it } from "vitest";
import { BUILD, buildLabel, resolveCommit } from "../../shared/build";

const SHA = "8635048a1b2c3d4e5f60718293a4b5c6d7e8f901";

describe("identificação da versão (build)", () => {
  it("usa o commit do Cloudflare Workers Builds, depois o do GitHub Actions, depois o git local", () => {
    expect(resolveCommit({ WORKERS_CI_COMMIT_SHA: SHA, GITHUB_SHA: "f".repeat(40) })).toBe("8635048");
    expect(resolveCommit({ GITHUB_SHA: SHA })).toBe("8635048");
    expect(resolveCommit({}, () => `${SHA}\n`)).toBe("8635048");
    expect(resolveCommit({})).toBe("dev");
  });

  it("descarta valores que não são SHA (nunca repassa texto arbitrário do ambiente)", () => {
    expect(resolveCommit({ WORKERS_CI_COMMIT_SHA: "ghp_tokenSecreto123", GITHUB_SHA: "minha-branch" })).toBe("dev");
    expect(resolveCommit({ WORKERS_CI_COMMIT_SHA: "abc" })).toBe("dev"); // curto demais
    expect(
      resolveCommit({}, () => {
        throw new Error("git ausente");
      }),
    ).toBe("dev");
  });

  it("fora de um build (testes) usa valores neutros e o rótulo é curto", () => {
    expect(BUILD.commit).toBe("dev");
    expect(buildLabel({ version: "1.0.0", commit: "8635048", builtAt: "" })).toBe("v1.0.0 · 8635048");
    expect(Object.keys(BUILD).sort()).toEqual(["builtAt", "commit", "version"]);
  });
});
