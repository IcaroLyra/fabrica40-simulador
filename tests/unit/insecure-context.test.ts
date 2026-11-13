/**
 * Celulares acessam pelo IP da rede em HTTP (contexto NÃO seguro), onde
 * crypto.randomUUID() não existe. Sem isso, entrar, votar e comandar falhavam.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { newMsgId } from "../../src/lib/connection";

afterEach(() => vi.unstubAllGlobals());

describe("identificador de mensagens fora de contexto seguro", () => {
  it("funciona sem crypto.randomUUID (http://192.168.x.x)", () => {
    const real = globalThis.crypto;
    vi.stubGlobal("crypto", { getRandomValues: (a: Uint8Array) => real.getRandomValues(a) });
    const ids = new Set(Array.from({ length: 200 }, () => newMsgId()));
    expect(ids.size).toBe(200);
    for (const id of ids) expect(id).toMatch(/^[0-9a-f]{32}$/);
  });

  it("funciona até sem Web Crypto e respeita o limite do protocolo (≤ 64)", () => {
    vi.stubGlobal("crypto", undefined);
    const id = newMsgId();
    expect(id.length).toBeGreaterThan(0);
    expect(id.length).toBeLessThanOrEqual(64);
  });

  it("usa randomUUID quando disponível", () => {
    expect(newMsgId()).toMatch(/^[0-9a-f-]{36}$/);
  });
});
