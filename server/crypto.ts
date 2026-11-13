/** Utilitários criptográficos (Web Crypto, disponível no Workers). */

const CODE_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"; // sem 0/O e 1/I

function randomBytes(n: number): Uint8Array {
  const b = new Uint8Array(n);
  crypto.getRandomValues(b);
  return b;
}

function base64url(bytes: Uint8Array): string {
  let s = "";
  for (const x of bytes) s += String.fromCharCode(x);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** Token secreto (256 bits). */
export function randomToken(): string {
  return base64url(randomBytes(32));
}

export function randomId(): string {
  return base64url(randomBytes(9));
}

/** Código de reconexão de 6 dígitos (curta duração, emitido pelo apresentador). */
export function randomCode(): string {
  const b = randomBytes(4);
  const n = ((b[0]! << 24) | (b[1]! << 16) | (b[2]! << 8) | b[3]!) >>> 0;
  return String(n % 1_000_000).padStart(6, "0");
}

/** Código curto da sala: F4-XXXX. */
export function randomRoomCode(): string {
  const b = randomBytes(4);
  let body = "";
  for (const x of b) body += CODE_ALPHABET[x % CODE_ALPHABET.length];
  return `F4-${body}`;
}

export async function sha256(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return base64url(new Uint8Array(digest));
}
