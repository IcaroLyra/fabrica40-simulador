import { cloudflare } from "@cloudflare/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { defineConfig, loadEnv } from "vite";
import { resolveCommit } from "./shared/build";

/** Identificação pública do build (ver shared/build.ts). Sem segredos: só versão, SHA curto e horário. */
function buildDefines() {
  const pkg = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8")) as { version?: string };
  const commit = resolveCommit(process.env, () => execSync("git rev-parse HEAD", { stdio: ["ignore", "pipe", "ignore"] }).toString());
  return {
    __APP_VERSION__: JSON.stringify(pkg.version ?? "0.0.0"),
    __APP_COMMIT__: JSON.stringify(commit),
    __APP_BUILT_AT__: JSON.stringify(new Date().toISOString()),
  };
}

export default defineConfig(({ mode }) => {
  // PUBLIC_APP_URL: origem pública anunciada às equipes (link e QR Code). Ver .env.example.
  // Apenas valores PÚBLICOS podem usar o prefixo PUBLIC_ (vão para o navegador).
  const env = loadEnv(mode, process.cwd(), ["VITE_", "PUBLIC_"]);
  let publicHost: string | null = null;
  if (env.PUBLIC_APP_URL) {
    try {
      publicHost = new URL(env.PUBLIC_APP_URL).hostname;
    } catch {
      // a interface informa a configuração inválida (src/lib/publicUrl.ts)
    }
  }
  return {
    envPrefix: ["VITE_", "PUBLIC_"],
    define: buildDefines(),
    plugins: [react(), cloudflare(), tailwindcss()],
    // No servidor de desenvolvimento, aceita o host configurado (ex.: túnel de teste).
    server: publicHost ? { allowedHosts: [publicHost] } : undefined,
    preview: publicHost ? { allowedHosts: [publicHost] } : undefined,
  };
});
