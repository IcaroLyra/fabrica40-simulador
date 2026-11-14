/**
 * Identificação da versão publicada (frontend e Worker).
 *
 * Os valores são injetados no build pelo Vite (`define` em vite.config.ts). Contêm
 * apenas dados públicos e não sensíveis: versão do package.json, os 7 primeiros
 * caracteres do commit e o horário do build. Nenhuma variável de ambiente é exposta.
 */
declare const __APP_VERSION__: string;
declare const __APP_COMMIT__: string;
declare const __APP_BUILT_AT__: string;

export interface BuildInfo {
  version: string;
  /** SHA curto (7 caracteres) ou "dev" quando não há commit identificável. */
  commit: string;
  /** ISO 8601 (UTC) do momento do build, ou "" fora de um build. */
  builtAt: string;
}

export const BUILD: BuildInfo = {
  version: typeof __APP_VERSION__ === "string" ? __APP_VERSION__ : "0.0.0",
  commit: typeof __APP_COMMIT__ === "string" ? __APP_COMMIT__ : "dev",
  builtAt: typeof __APP_BUILT_AT__ === "string" ? __APP_BUILT_AT__ : "",
};

const SHA_RE = /^[0-9a-f]{7,40}$/i;

/**
 * Escolhe o commit do build. Ordem: Cloudflare Workers Builds, GitHub Actions,
 * repositório git local. Só aceita SHA hexadecimal (descarta qualquer outro valor)
 * e devolve apenas 7 caracteres.
 */
export function resolveCommit(env: Record<string, string | undefined>, gitHead?: () => string | undefined): string {
  const candidates = [env.WORKERS_CI_COMMIT_SHA, env.GITHUB_SHA];
  for (const c of candidates) {
    const v = c?.trim();
    if (v && SHA_RE.test(v)) return v.slice(0, 7).toLowerCase();
  }
  try {
    const v = gitHead?.()?.trim();
    if (v && SHA_RE.test(v)) return v.slice(0, 7).toLowerCase();
  } catch {
    // sem git disponível
  }
  return "dev";
}

/** Texto curto para exibir na interface: "v1.0.0 · 8635048". */
export function buildLabel(b: BuildInfo = BUILD): string {
  return `v${b.version} · ${b.commit}`;
}
