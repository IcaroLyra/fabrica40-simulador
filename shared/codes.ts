/** Constantes leves usadas pelo cliente (sem dependências de validação). */
export const PROTOCOL_VERSION = 1;

export const ROOM_CODE_RE = /^F4-[0-9A-HJ-NP-Z]{4}$/;

export function normalizeRoomCode(raw: string): string {
  const c = raw.toUpperCase().replace(/[^0-9A-Z]/g, "");
  const body = c.startsWith("F4") ? c.slice(2) : c;
  return `F4-${body.slice(0, 4)}`;
}
