/**
 * Verificação de origem para a criação de salas (proteção contra páginas de
 * terceiros criando salas pelo navegador do visitante).
 *
 * Aceita a requisição quando o cabeçalho Origin está ausente (clientes que não são
 * navegadores) ou corresponde a: a origem da própria requisição, o Host recebido
 * (proxies/túneis que preservam o Host) ou a origem pública configurada
 * (PUBLIC_APP_URL no Worker).
 */
export function isAllowedOrigin(origin: string | null, requestUrl: string, hostHeader: string | null, configured?: string | null): boolean {
  if (!origin) return true;
  let o: URL;
  try {
    o = new URL(origin);
  } catch {
    return false;
  }
  if (o.protocol !== "http:" && o.protocol !== "https:") return false;
  const req = new URL(requestUrl);
  if (o.origin === req.origin) return true;
  if (hostHeader && o.host.toLowerCase() === hostHeader.trim().toLowerCase()) return true;
  if (configured) {
    try {
      if (new URL(configured).origin === o.origin) return true;
    } catch {
      // configuração inválida: ignora
    }
  }
  return false;
}
