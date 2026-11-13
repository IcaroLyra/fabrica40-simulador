/**
 * Identidade da equipe no navegador (BUG-002).
 *
 * Antes: um único token por sala em localStorage ("f40:team:<sala>"), compartilhado
 * por todas as abas do perfil. A última equipe que entrava sobrescrevia as demais e,
 * ao recarregar, outra aba voltava com a identidade (voto e pontos) da última equipe.
 *
 * Agora:
 *  - localStorage guarda a LISTA de equipes deste aparelho/perfil para a sala
 *    (teamId → token), sem sobrescrever umas às outras;
 *  - sessionStorage (por aba) guarda QUAL equipe esta aba representa — sobrevive ao
 *    recarregamento da aba e não é visto por outras abas;
 *  - sem indicação da aba (aba nova, navegador reaberto), NUNCA escolhe sozinho:
 *    a tela pede confirmação explícita ("Continuar como …").
 *
 * Mesmo se o navegador copiar o sessionStorage para uma aba duplicada, a cópia aponta
 * para a mesma equipe da aba de origem — nunca para uma equipe diferente. O servidor
 * só reconhece uma equipe por token secreto (256 bits), nunca pelo nome.
 */

export interface StoredTeam {
  teamId: string;
  name: string;
  token: string;
  savedAt: number;
}

export type TabIdentity = { kind: "tab"; team: StoredTeam } | { kind: "choose"; candidates: StoredTeam[] } | { kind: "none" };

/** Subconjunto da API Storage (permite testar sem navegador). */
export interface KV {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export const deviceTeamsKey = (code: string) => `f40:teams:${code}`;
export const tabTeamKey = (code: string) => `f40:tab-team:${code}`;
/** Chave antiga (um token por sala, compartilhado entre abas) — removida na leitura. */
export const legacyTeamKey = (code: string) => `f40:team:${code}`;

function safeGet(kv: KV | null, key: string): string | null {
  try {
    return kv?.getItem(key) ?? null;
  } catch {
    return null;
  }
}
function safeSet(kv: KV | null, key: string, value: string | null): void {
  try {
    if (!kv) return;
    if (value == null) kv.removeItem(key);
    else kv.setItem(key, value);
  } catch {
    // armazenamento indisponível (modo privado, cota) — ignorado
  }
}

function isStored(x: unknown): x is StoredTeam {
  const o = x as StoredTeam;
  return !!o && typeof o.teamId === "string" && o.teamId.length > 0 && typeof o.token === "string" && o.token.length >= 16 && typeof o.name === "string";
}

export class TeamIdentityStore {
  constructor(
    private readonly code: string,
    private readonly local: KV | null,
    private readonly session: KV | null,
    private readonly now: () => number = () => Date.now(),
  ) {
    // Migração: o formato antigo não informa a qual equipe o token pertence e era
    // exatamente a origem da troca de identidade. É descartado.
    if (safeGet(local, legacyTeamKey(code)) != null) safeSet(local, legacyTeamKey(code), null);
  }

  /** Equipes já identificadas neste aparelho/perfil para esta sala. */
  list(): StoredTeam[] {
    const raw = safeGet(this.local, deviceTeamsKey(this.code));
    if (!raw) return [];
    try {
      const arr = JSON.parse(raw) as unknown;
      return Array.isArray(arr) ? arr.filter(isStored) : [];
    } catch {
      return [];
    }
  }

  private write(list: StoredTeam[]): void {
    safeSet(this.local, deviceTeamsKey(this.code), list.length ? JSON.stringify(list) : null);
  }

  /** Qual equipe esta aba representa (ou se é preciso perguntar). */
  resolve(): TabIdentity {
    const list = this.list();
    const tabId = safeGet(this.session, tabTeamKey(this.code));
    if (tabId) {
      const team = list.find((t) => t.teamId === tabId);
      if (team) return { kind: "tab", team };
      // A aba apontava para uma equipe cujo token não existe mais aqui.
      safeSet(this.session, tabTeamKey(this.code), null);
    }
    if (list.length === 0) return { kind: "none" };
    return { kind: "choose", candidates: [...list].sort((a, b) => b.savedAt - a.savedAt) };
  }

  /** Token que esta aba deve apresentar ao servidor (null = não identificada). */
  tabToken(): string | null {
    const r = this.resolve();
    return r.kind === "tab" ? r.team.token : null;
  }

  tabTeamId(): string | null {
    const r = this.resolve();
    return r.kind === "tab" ? r.team.teamId : null;
  }

  /** Registra a equipe recém-identificada (entrada ou recuperação) e vincula a esta aba. */
  remember(team: { teamId: string; name: string; token: string }): void {
    const list = this.list().filter((t) => t.teamId !== team.teamId);
    list.push({ ...team, savedAt: this.now() });
    this.write(list);
    safeSet(this.session, tabTeamKey(this.code), team.teamId);
  }

  /** Atualiza o nome exibido (vindo do servidor) sem trocar o token. */
  rename(teamId: string, name: string): void {
    const list = this.list();
    const t = list.find((x) => x.teamId === teamId);
    if (t && t.name !== name) {
      t.name = name;
      this.write(list);
    }
  }

  /** Vincula esta aba a uma equipe já salva no aparelho (escolha explícita). */
  select(teamId: string): boolean {
    if (!this.list().some((t) => t.teamId === teamId)) return false;
    safeSet(this.session, tabTeamKey(this.code), teamId);
    return true;
  }

  /** Desvincula esta aba (a identidade continua salva no aparelho). */
  release(): void {
    safeSet(this.session, tabTeamKey(this.code), null);
  }

  /**
   * Remove um token que o servidor recusou. Compara o TOKEN (não só a equipe): se a
   * equipe foi recuperada em outra aba com um token novo, o novo é preservado.
   */
  forgetToken(token: string): void {
    const list = this.list();
    const gone = list.filter((t) => t.token === token);
    if (!gone.length) return;
    this.write(list.filter((t) => t.token !== token));
    const tabId = safeGet(this.session, tabTeamKey(this.code));
    if (tabId && gone.some((g) => g.teamId === tabId) && !this.list().some((t) => t.teamId === tabId)) {
      safeSet(this.session, tabTeamKey(this.code), null);
    }
  }
}

function browserKV(kind: "local" | "session"): KV | null {
  try {
    return kind === "local" ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
}

export function teamIdentity(code: string): TeamIdentityStore {
  return new TeamIdentityStore(code, browserKV("local"), browserKV("session"));
}
