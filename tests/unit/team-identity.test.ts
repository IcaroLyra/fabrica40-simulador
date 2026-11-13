/**
 * BUG-002 — Recarregar uma aba não pode restaurar outra equipe.
 * Simula o armazenamento do navegador: um localStorage por perfil e um
 * sessionStorage por aba.
 */
import { describe, expect, it } from "vitest";
import { deviceTeamsKey, legacyTeamKey, TeamIdentityStore, type KV } from "../../src/lib/teamIdentity";

class MemKV implements KV {
  m = new Map<string, string>();
  getItem(k: string) {
    return this.m.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    this.m.set(k, v);
  }
  removeItem(k: string) {
    this.m.delete(k);
  }
  clone() {
    const c = new MemKV();
    c.m = new Map(this.m);
    return c;
  }
}

const CODE = "F4-TEST";
const tok = (s: string) => `${s}-token-com-tamanho-suficiente`;
let t = 0;
const clock = () => ++t;

/** Uma aba = mesmo localStorage do perfil + sessionStorage próprio. "Recarregar" = novo store com os mesmos objetos. */
function tab(profile: MemKV, session = new MemKV()) {
  return { session, store: () => new TeamIdentityStore(CODE, profile, session, clock) };
}

describe("identidade da equipe por aba (BUG-002)", () => {
  it("Teste A/B: três equipes no mesmo perfil continuam as mesmas após recarregar", () => {
    const profile = new MemKV();
    const alfa = tab(profile);
    const beta = tab(profile);
    const gama = tab(profile);
    alfa.store().remember({ teamId: "a", name: "Alfa", token: tok("a") });
    beta.store().remember({ teamId: "b", name: "Beta", token: tok("b") });
    gama.store().remember({ teamId: "g", name: "Gama", token: tok("g") });

    // recarregar Alfa (última a entrar foi Gama — era aqui que o bug aparecia)
    expect(alfa.store().tabToken()).toBe(tok("a"));
    expect(alfa.store().tabTeamId()).toBe("a");
    expect(beta.store().tabToken()).toBe(tok("b"));
    expect(gama.store().tabToken()).toBe(tok("g"));
    expect(alfa.store().list().map((x) => x.teamId).sort()).toEqual(["a", "b", "g"]);
  });

  it("aba nova no mesmo perfil não assume nenhuma equipe sozinha: pede confirmação", () => {
    const profile = new MemKV();
    tab(profile).store().remember({ teamId: "a", name: "Alfa", token: tok("a") });
    tab(profile).store().remember({ teamId: "g", name: "Gama", token: tok("g") });
    const nova = tab(profile).store();
    const r = nova.resolve();
    expect(r.kind).toBe("choose");
    expect(nova.tabToken()).toBeNull();
    if (r.kind === "choose") expect(r.candidates.map((c) => c.name)).toEqual(["Gama", "Alfa"]);
    expect(nova.select("a")).toBe(true);
    expect(nova.tabToken()).toBe(tok("a"));
    expect(nova.select("inexistente")).toBe(false);
  });

  it("celular com uma equipe: aba fechada e reaberta pede um toque de confirmação", () => {
    const profile = new MemKV();
    tab(profile).store().remember({ teamId: "a", name: "Alfa", token: tok("a") });
    const reaberta = tab(profile).store();
    expect(reaberta.resolve()).toMatchObject({ kind: "choose", candidates: [{ teamId: "a" }] });
  });

  it("Teste D: perfis diferentes não interferem entre si", () => {
    const p1 = new MemKV();
    const p2 = new MemKV();
    tab(p1).store().remember({ teamId: "a", name: "Alfa", token: tok("a") });
    const t2 = tab(p2);
    t2.store().remember({ teamId: "b", name: "Beta", token: tok("b") });
    expect(t2.store().list().map((x) => x.teamId)).toEqual(["b"]);
    expect(tab(p2).store().resolve()).toMatchObject({ kind: "choose", candidates: [{ teamId: "b" }] });
  });

  it("aba duplicada (sessionStorage copiado) continua na MESMA equipe da origem", () => {
    const profile = new MemKV();
    const alfa = tab(profile);
    alfa.store().remember({ teamId: "a", name: "Alfa", token: tok("a") });
    tab(profile).store().remember({ teamId: "g", name: "Gama", token: tok("g") });
    const dup = tab(profile, alfa.session.clone());
    expect(dup.store().tabTeamId()).toBe("a");
    // e pode ser desvinculada explicitamente
    dup.store().release();
    expect(dup.store().resolve().kind).toBe("choose");
    expect(alfa.store().tabTeamId()).toBe("a");
  });

  it("token recusado pelo servidor é descartado sem apagar o token novo da mesma equipe", () => {
    const profile = new MemKV();
    const antiga = tab(profile);
    antiga.store().remember({ teamId: "a", name: "Alfa", token: tok("old") });
    const nova = tab(profile);
    nova.store().remember({ teamId: "a", name: "Alfa", token: tok("new") }); // recuperação oficial
    antiga.store().forgetToken(tok("old"));
    expect(nova.store().tabToken()).toBe(tok("new"));
    nova.store().forgetToken(tok("new"));
    expect(nova.store().resolve().kind).toBe("none");
  });

  it("descarta a chave antiga compartilhada e ignora dados corrompidos", () => {
    const profile = new MemKV();
    profile.setItem(legacyTeamKey(CODE), tok("gama"));
    profile.setItem(deviceTeamsKey(CODE), "{lixo");
    const s = tab(profile).store();
    expect(profile.getItem(legacyTeamKey(CODE))).toBeNull();
    expect(s.resolve().kind).toBe("none");
    profile.setItem(deviceTeamsKey(CODE), JSON.stringify([{ teamId: "", token: "x" }, { teamId: "a", name: "Alfa", token: tok("a"), savedAt: 1 }]));
    expect(s.list().map((x) => x.teamId)).toEqual(["a"]);
  });

  it("funciona sem armazenamento disponível (modo privado restrito)", () => {
    const s = new TeamIdentityStore(CODE, null, null);
    s.remember({ teamId: "a", name: "Alfa", token: tok("a") });
    expect(s.resolve().kind).toBe("none");
  });
});
