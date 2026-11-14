/** Acesso seguro ao localStorage (pode falhar em modo privado). */
export function load(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function save(key: string, value: string | null): void {
  try {
    if (value == null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // ignorado
  }
}

export const presenterKey = (code: string) => `f40:presenter:${code}`;
export const teamKey = (code: string) => `f40:team:${code}`;
export const followKey = (code: string) => `f40:follow:${code}`;
export const notesKey = (code: string, scn: number) => `f40:notes:${code}:${scn}`;
export const LAST_TEAM_ROOM = "f40:lastTeamRoom";
export const LAST_PRESENTER_ROOM = "f40:lastPresenterRoom";
