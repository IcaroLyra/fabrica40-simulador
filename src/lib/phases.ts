import type { Phase } from "../../shared/types";
import type { SimSnapshot } from "./sim";

export interface StageInfo {
  label: string;
  color: string;
  hint: string;
  screen: string;
  screenTitle: string;
}

export function stageInfo(phase: Phase, manualPause: boolean, last: boolean): StageInfo {
  if (manualPause && (phase === "RUNNING" || phase === "WARNING" || phase === "RESUMING")) {
    return {
      label: "Pausada manualmente",
      color: "#94A3B8",
      hint: "Você congelou a simulação. Clique em Retomar quando quiser continuar.",
      screen: "Fábrica congelada",
      screenTitle: "Fábrica congelada",
    };
  }
  const map: Record<Phase, StageInfo> = {
    LOBBY: { label: "Sala aberta", color: "#3B82F6", hint: "Explique as regras enquanto as equipes entram pelo código ou QR Code.", screen: "Como jogar e entrar na sala", screenTitle: "Como jogar" },
    READY: { label: "Pronta para iniciar", color: "#3B82F6", hint: "A fábrica está operando em condições normais. Inicie quando a turma estiver pronta.", screen: "Fábrica em operação normal", screenTitle: "Fábrica · operação normal" },
    RUNNING: { label: "Executando", color: "#22C55E", hint: "Os indicadores evoluem automaticamente. A simulação vai pausar sozinha no limite crítico.", screen: "Fábrica ao vivo · indicadores mudando", screenTitle: "Fábrica ao vivo" },
    WARNING: { label: "Executando · alerta preventivo", color: "#F59E0B", hint: "O alerta preventivo apareceu. A fábrica continua operando até o limite crítico.", screen: "Fábrica ao vivo · alerta preventivo", screenTitle: "Fábrica ao vivo" },
    CRITICAL_PAUSED: { label: "Pausada · alerta crítico", color: "#EF4444", hint: "O limite crítico foi atingido e a fábrica está parada até sua autorização. Explique a situação e abra a votação.", screen: "Alerta crítico em destaque", screenTitle: "Alerta crítico" },
    VOTING_OPEN: { label: "Votação aberta", color: "#3B82F6", hint: "Os celulares mostram as alternativas. A votação fecha quando todas as equipes confirmarem.", screen: "Votação aberta · sem resultados", screenTitle: "Votação aberta" },
    VOTING_CLOSED: { label: "Votação encerrada", color: "#A78BFA", hint: "Os votos estão travados. Você já vê as decisões no painel; o telão ainda não.", screen: "Votação encerrada · aguardando revelação", screenTitle: "Votação encerrada" },
    RESULTS: { label: "Decisões reveladas", color: "#A78BFA", hint: "O telão mostra o que cada equipe escolheu. Agora mostre as consequências.", screen: "Decisões das equipes", screenTitle: "Decisões das equipes" },
    CONSEQUENCES: { label: "Consequências", color: "#F59E0B", hint: "O telão mostra a fábrica de cada equipe reagindo à decisão tomada.", screen: "Consequências e pontuação", screenTitle: "Consequências" },
    EXPLANATION: { label: "Explicação liberada", color: "#22C55E", hint: last ? "Conclua a explicação e abra o ranking final." : "A explicação educativa está no telão e a fábrica se recupera com a decisão mais votada. Mostre o placar quando terminar.", screen: "Explicação e aprendizado", screenTitle: "Explicação" },
    RESUMING: { label: "Retomando operação", color: "#22C55E", hint: "A fábrica retomou a operação com a decisão mais votada. Avance quando terminar.", screen: "Fábrica em recuperação", screenTitle: "Fábrica em recuperação" },
    SCENARIO_COMPLETED: { label: "Rodada concluída", color: "#22C55E", hint: last ? "Finalize e mostre o ranking final." : "O telão mostra o placar. Avance para a próxima simulação.", screen: "Placar da rodada", screenTitle: "Placar" },
    SESSION_COMPLETED: { label: "Apresentação encerrada", color: "#A78BFA", hint: "O telão mostra o ranking final. Reinicie a experiência para uma nova turma.", screen: "Ranking final", screenTitle: "Ranking final" },
  };
  return map[phase];
}

export function nextHint(phase: Phase, manualPause: boolean, last: boolean): string {
  if (manualPause) return "Retomar simulação quando a turma estiver pronta";
  const hints: Record<Phase, string> = {
    LOBBY: "Aguarde as equipes e clique em Iniciar apresentação",
    READY: "Iniciar simulação — a fábrica começa normal e o problema surge sozinho",
    RUNNING: "Aguarde: a simulação pausa automaticamente no limite crítico",
    WARNING: "Comente o alerta preventivo; a pausa automática vem a seguir",
    CRITICAL_PAUSED: "Explique o alerta com a fala do roteiro e depois abra a votação",
    VOTING_OPEN: "A votação fecha quando todas as equipes votarem. Você também pode encerrar antes.",
    VOTING_CLOSED: "Revelar decisões — o telão mostra o voto de cada equipe",
    RESULTS: "Mostrar consequências — cada fábrica reage à decisão",
    CONSEQUENCES: "Exibir explicação no telão para fechar o aprendizado",
    EXPLANATION: last ? "Finalizar e mostrar o ranking final" : "Mostrar placar — o telão exibe a pontuação da rodada",
    RESUMING: last ? "Finalizar e mostrar o ranking final" : "Avançar para a próxima simulação",
    SCENARIO_COMPLETED: last ? "Finalizar e mostrar o ranking final" : "Avançar para a próxima simulação",
    SESSION_COMPLETED: "Reinicie a experiência para uma nova apresentação",
  };
  return hints[phase];
}

/** Rótulo de status para cabeçalhos (monitor e telão). */
export function statusChip(phase: Phase, manualPause: boolean, snap: SimSnapshot): { label: string; tone: "ok" | "warn" | "crit" | "off" | "info" } {
  if (manualPause && (phase === "RUNNING" || phase === "WARNING" || phase === "RESUMING")) return { label: "Pausada manualmente", tone: "off" };
  switch (phase) {
    case "LOBBY":
      return { label: "Entrada das equipes", tone: "info" };
    case "READY":
      return { label: "Pronta para iniciar", tone: "info" };
    case "RUNNING":
      return snap.focusLevel === "ok" && snap.t < 45 ? { label: "Executando · normal", tone: "ok" } : { label: "Executando · anomalia", tone: "warn" };
    case "WARNING":
      return { label: "Executando · alerta preventivo", tone: "warn" };
    case "CRITICAL_PAUSED":
      return { label: "Pausada · situação crítica", tone: "crit" };
    case "VOTING_OPEN":
      return { label: "Votação · fábrica congelada", tone: "info" };
    case "VOTING_CLOSED":
      return { label: "Votação encerrada", tone: "info" };
    case "RESULTS":
      return { label: "Resultados", tone: "info" };
    case "CONSEQUENCES":
      return { label: "Consequências", tone: "warn" };
    case "EXPLANATION":
      return { label: "Explicação", tone: "ok" };
    case "RESUMING":
      return { label: "Operação retomada", tone: "ok" };
    case "SCENARIO_COMPLETED":
      return { label: "Placar", tone: "info" };
    case "SESSION_COMPLETED":
      return { label: "Ranking final", tone: "info" };
  }
}

/**
 * Rodapé da votação no telão (FINAL-001). As escolhas individuais só aparecem no
 * telão depois do comando explícito "Revelar decisões" (fase RESULTS); encerrar a
 * votação NÃO revela nada. A partir de RESULTS o telão mostra as decisões em outra
 * tela, então não há rodapé de votação (null) — evita mensagens contraditórias.
 */
export const SCREEN_VOTING_FOOTER = {
  open: "Os votos ficam ocultos até a revelação.",
  closed: "Votação encerrada. Aguardando o apresentador revelar as decisões.",
} as const;

export function screenVotingFooter(phase: Phase): string | null {
  if (phase === "VOTING_OPEN") return SCREEN_VOTING_FOOTER.open;
  if (phase === "VOTING_CLOSED") return SCREEN_VOTING_FOOTER.closed;
  return null;
}

/**
 * Estados exibidos no celular das equipes (BUG-003). A votação NUNCA abre sozinha:
 * a fábrica pausa automaticamente no limite crítico, o apresentador explica e só
 * então libera a votação.
 */
export type TeamStage = "lobby" | "ready" | "running" | "warning" | "paused" | "manualPause" | "votingOpen" | "voted" | "votingClosed";

export const TEAM_STAGE_TEXT: Record<TeamStage, { tag: string; text: string }> = {
  lobby: { tag: "AGUARDANDO INÍCIO", text: "Aguarde o apresentador iniciar a apresentação." },
  ready: { tag: "AGUARDANDO O APRESENTADOR", text: "A fábrica está pronta. Acompanhe o telão: o apresentador vai iniciar a simulação. A votação aparecerá aqui quando o apresentador liberar." },
  running: { tag: "SIMULAÇÃO EM ANDAMENTO", text: "Acompanhe a fábrica no telão. A votação aparecerá aqui quando o apresentador liberar." },
  warning: { tag: "SIMULAÇÃO EM ANDAMENTO · ALERTA PREVENTIVO", text: "Um indicador saiu do normal. Acompanhe o telão. A votação aparecerá aqui quando o apresentador liberar." },
  manualPause: { tag: "SIMULAÇÃO PAUSADA PELO APRESENTADOR", text: "Acompanhe a explicação no telão. A votação aparecerá aqui quando o apresentador liberar." },
  paused: { tag: "PROBLEMA IDENTIFICADO · FÁBRICA PAUSADA", text: "Aguardando o apresentador. A votação aparecerá aqui quando o apresentador liberar." },
  votingOpen: { tag: "VOTAÇÃO ABERTA", text: "Escolha uma alternativa e confirme. Depois de confirmado, o voto não pode ser alterado." },
  voted: { tag: "VOTO REGISTRADO", text: "Aguardando o apresentador encerrar a votação. Os votos das outras equipes ficam ocultos até a revelação." },
  votingClosed: { tag: "AGUARDANDO RESULTADOS", text: "Votação encerrada. Aguarde a revelação no telão." },
};

export function teamStage(phase: Phase, opts: { voted: boolean; manualPause: boolean }): TeamStage | null {
  switch (phase) {
    case "LOBBY":
      return "lobby";
    case "READY":
      return "ready";
    case "RUNNING":
    case "WARNING":
      if (opts.manualPause) return "manualPause";
      return phase === "RUNNING" ? "running" : "warning";
    case "CRITICAL_PAUSED":
      return "paused";
    case "VOTING_OPEN":
      return opts.voted ? "voted" : "votingOpen";
    case "VOTING_CLOSED":
      return "votingClosed";
    default:
      return null;
  }
}
