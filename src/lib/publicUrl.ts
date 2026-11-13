/**
 * Origem pública da aplicação — ponto ÚNICO de geração de URLs absolutas enviadas
 * aos participantes (link de entrada, QR Code, link do telão).
 *
 * Regras:
 *  1. Se `PUBLIC_APP_URL` estiver configurada (variável de build do Vite, ver
 *     `.env.example`), ela é usada — desde que seja uma URL http(s) válida, sem
 *     caminho, consulta ou credenciais.
 *  2. Caso contrário, usa a origem em que o painel foi aberto (`location.origin`).
 *  3. Se a origem resultante for de loopback (localhost, 127.x, ::1, 0.0.0.0),
 *     a interface avisa que o endereço só funciona neste computador e NÃO exibe
 *     o QR Code como se fosse utilizável por celulares.
 *
 * API e WebSocket continuam relativos à página (`location.host`): o celular que
 * abriu o link público conversa com o mesmo servidor que serviu a página.
 */

export interface PublicOrigin {
  /** Origem usada nos links (ex.: "https://fabrica.exemplo.com.br"). */
  origin: string;
  /** De onde veio a origem. */
  source: "config" | "current";
  /** true quando a origem só é alcançável a partir deste computador. */
  loopback: boolean;
  /** Mensagem quando PUBLIC_APP_URL existe mas foi rejeitada (a origem atual é usada). */
  configError: string | null;
}

const LOOPBACK_NAMES = new Set(["localhost", "0.0.0.0", "[::]", "[::1]", "::1", "::"]);

/** Endereços que, abertos em outro aparelho, apontam para o próprio aparelho. */
export function isLoopbackHost(hostname: string): boolean {
  const h = hostname.trim().toLowerCase().replace(/\.$/, "");
  if (LOOPBACK_NAMES.has(h)) return true;
  if (h.endsWith(".localhost")) return true;
  if (/^127\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(h)) return true;
  if (/^\[?::ffff:127\./.test(h)) return true;
  return false;
}

/** Valida PUBLIC_APP_URL. Retorna a origem normalizada ou uma mensagem de erro. */
export function parsePublicAppUrl(raw: string): { origin: string } | { error: string } {
  const value = raw.trim();
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return { error: `PUBLIC_APP_URL não é uma URL válida: "${value}".` };
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return { error: "PUBLIC_APP_URL deve começar com http:// ou https://." };
  if (url.username || url.password) return { error: "PUBLIC_APP_URL não pode conter usuário ou senha." };
  if ((url.pathname && url.pathname !== "/") || url.search || url.hash) {
    return { error: "PUBLIC_APP_URL deve conter apenas a origem (ex.: https://fabrica.exemplo.com), sem caminho." };
  }
  return { origin: url.origin };
}

/** Resolve a origem pública a partir da configuração e da origem atual da página. */
export function resolvePublicOrigin(configured: string | undefined | null, current: string): PublicOrigin {
  let configError: string | null = null;
  if (configured && configured.trim()) {
    const parsed = parsePublicAppUrl(configured);
    if ("origin" in parsed) {
      return { origin: parsed.origin, source: "config", loopback: isLoopbackHost(new URL(parsed.origin).hostname), configError: null };
    }
    configError = parsed.error;
  }
  let hostname = "";
  try {
    hostname = new URL(current).hostname;
  } catch {
    hostname = "";
  }
  return { origin: current.replace(/\/+$/, ""), source: "current", loopback: hostname === "" || isLoopbackHost(hostname), configError };
}

/** Link de entrada das equipes — o mesmo valor vai para o texto e para o QR Code. */
export function joinUrl(origin: string, code: string): string {
  return `${origin}/entrar/${encodeURIComponent(code)}`;
}

/** Link do telão (aberto pelo apresentador em outra janela). */
export function screenUrl(origin: string, code: string): string {
  return `${origin}/telao/${encodeURIComponent(code)}`;
}

/** Texto curto exibido abaixo do código (ex.: "192.168.0.10:5173/entrar"). */
export function displayHost(origin: string): string {
  return `${origin.replace(/^https?:\/\//, "")}/entrar`;
}

/** Origem pública no navegador (usa a variável de build PUBLIC_APP_URL quando existir). */
export function getPublicOrigin(): PublicOrigin {
  const configured = (import.meta.env as Record<string, string | undefined>).PUBLIC_APP_URL;
  return resolvePublicOrigin(configured, typeof location !== "undefined" ? location.origin : "");
}
