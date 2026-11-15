/** Constantes leves usadas pelo cliente (sem dependências de validação). */
export const PROTOCOL_VERSION = 1;

export const ROOM_CODE_RE = /^F4-[0-9A-HJ-NP-Z]{4}$/;

export function normalizeRoomCode(raw: string): string {
  const up = raw.toUpperCase();
  const c = up.replace(/[^0-9A-Z]/g, "");
  // O prefixo só é removido quando está explícito (F4-XXXX) ou quando sobra mais que o sufixo de
  // 4 caracteres; "F4AB" é um sufixo válido que apenas começa com F4 (sala F4-F4AB).
  const hasPrefix = c.startsWith("F4") && (/^\s*F4[\s\-_]/.test(up) || c.length > 4);
  const body = hasPrefix ? c.slice(2) : c;
  return `F4-${body.slice(0, 4)}`;
}
