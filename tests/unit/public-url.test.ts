/**
 * BUG-001 — Links e QR Code das equipes não podem anunciar localhost como se fosse
 * acessível pelos celulares. Testa a resolução centralizada da origem pública,
 * a validação de PUBLIC_APP_URL, a decodificação real do QR Code e a verificação
 * de origem do servidor.
 */
import jsQR from "jsqr";
import { encode } from "uqr";
import { describe, expect, it } from "vitest";
import { isAllowedOrigin } from "../../server/origin";
import { displayHost, isLoopbackHost, joinUrl, parsePublicAppUrl, resolvePublicOrigin, screenUrl } from "../../src/lib/publicUrl";

/** Renderiza o QR como o componente QrCode (mesma lib e parâmetros) e decodifica com jsQR. */
function decodeQr(value: string): string | null {
  const qr = encode(value, { ecc: "M", border: 1 });
  const scale = 8;
  const quiet = 4;
  const n = qr.size + quiet * 2;
  const w = n * scale;
  const px = new Uint8ClampedArray(w * w * 4).fill(255);
  qr.data.forEach((row, y) =>
    row.forEach((on, x) => {
      if (!on) return;
      for (let dy = 0; dy < scale; dy++)
        for (let dx = 0; dx < scale; dx++) {
          const i = (((y + quiet) * scale + dy) * w + (x + quiet) * scale + dx) * 4;
          px[i] = px[i + 1] = px[i + 2] = 0;
        }
    }),
  );
  return jsQR(px, w, w)?.data ?? null;
}

describe("origem pública (BUG-001)", () => {
  it("reconhece endereços de loopback", () => {
    for (const h of ["localhost", "LOCALHOST", "127.0.0.1", "127.1.2.3", "[::1]", "::1", "0.0.0.0", "app.localhost"]) {
      expect(isLoopbackHost(h), h).toBe(true);
    }
    for (const h of ["192.168.0.10", "10.0.0.5", "fabrica40.exemplo.com", "fabrica40-simulador.conta.workers.dev"]) {
      expect(isLoopbackHost(h), h).toBe(false);
    }
  });

  it("sem configuração, usa a origem atual e sinaliza localhost", () => {
    const r = resolvePublicOrigin(undefined, "http://localhost:5173");
    expect(r).toEqual({ origin: "http://localhost:5173", source: "current", loopback: true, configError: null });
    const lan = resolvePublicOrigin("", "http://192.168.0.10:5173");
    expect(lan.loopback).toBe(false);
    expect(lan.origin).toBe("http://192.168.0.10:5173");
  });

  it("PUBLIC_APP_URL válida tem prioridade sobre localhost", () => {
    const r = resolvePublicOrigin("https://fabrica.exemplo.com/", "http://localhost:5173");
    expect(r).toEqual({ origin: "https://fabrica.exemplo.com", source: "config", loopback: false, configError: null });
  });

  it("rejeita configurações inválidas e mantém o acesso local funcionando", () => {
    for (const bad of ["fabrica.exemplo.com", "ftp://x.com", "https://x.com/entrar", "https://u:p@x.com", "https://x.com/?a=1"]) {
      expect("error" in parsePublicAppUrl(bad), bad).toBe(true);
    }
    const r = resolvePublicOrigin("nao-e-url", "http://localhost:5173");
    expect(r.source).toBe("current");
    expect(r.loopback).toBe(true);
    expect(r.configError).toMatch(/PUBLIC_APP_URL/);
  });

  it("PUBLIC_APP_URL apontando para localhost continua sinalizada como local", () => {
    expect(resolvePublicOrigin("http://127.0.0.1:5173", "http://192.168.0.10:5173").loopback).toBe(true);
  });

  it("link, texto e QR Code apontam para o mesmo endereço e preservam o código da sala", () => {
    const pub = resolvePublicOrigin("http://192.168.0.10:5173", "http://localhost:5173");
    const url = joinUrl(pub.origin, "F4-7K29");
    expect(url).toBe("http://192.168.0.10:5173/entrar/F4-7K29");
    expect(displayHost(pub.origin)).toBe("192.168.0.10:5173/entrar");
    expect(screenUrl(pub.origin, "F4-7K29")).toBe("http://192.168.0.10:5173/telao/F4-7K29");
    expect(decodeQr(url)).toBe(url);
    const prod = joinUrl(resolvePublicOrigin("https://fabrica40-simulador.conta.workers.dev", "https://fabrica40-simulador.conta.workers.dev").origin, "F4-AB2C");
    expect(decodeQr(prod)).toBe("https://fabrica40-simulador.conta.workers.dev/entrar/F4-AB2C");
  });
});

describe("verificação de origem na criação de sala", () => {
  const req = "http://localhost:5173/api/rooms";
  it("aceita a própria origem, o Host recebido e a origem configurada", () => {
    expect(isAllowedOrigin(null, req, "localhost:5173")).toBe(true);
    expect(isAllowedOrigin("http://localhost:5173", req, "localhost:5173")).toBe(true);
    expect(isAllowedOrigin("http://192.168.0.10:5173", "http://192.168.0.10:5173/api/rooms", "192.168.0.10:5173")).toBe(true);
    expect(isAllowedOrigin("https://teste.exemplo.com", req, "teste.exemplo.com")).toBe(true);
    expect(isAllowedOrigin("https://fabrica.exemplo.com", req, "localhost:5173", "https://fabrica.exemplo.com")).toBe(true);
  });
  it("recusa páginas de terceiros", () => {
    expect(isAllowedOrigin("https://malicioso.exemplo", req, "localhost:5173")).toBe(false);
    expect(isAllowedOrigin("null", req, "localhost:5173")).toBe(false);
    expect(isAllowedOrigin("https://malicioso.exemplo", req, "localhost:5173", "https://fabrica.exemplo.com")).toBe(false);
  });
});
