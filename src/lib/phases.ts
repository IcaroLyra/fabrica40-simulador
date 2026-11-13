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
    LOBBY: { label: "Sala aberta", color: "#3B82F6", hint: "As equipes estão entrando pelo código ou QR Code.", screen: "QR Code e equipes conectadas", screenTitle: "Entrada das equipes" },
    READY: { label: "Pronta para iniciar", color: "#3B82F6", hint: "A fábrica está operando em condições normais. Inicie quando a turma estiver pronta.", screen: "Fábrica em operação normal", screenTitle: "Fábrica · operação normal" },
    RUNNING: { label: "Executando", color: "#22C55E", hint: "Os indicadores evoluem automaticamente. A simulação vai pausar sozinha no limite crítico.", screen: "Fábrica ao vivo · indicadores mudando", screenTitle: "Fábrica ao vivo" },
    WARNING: { label: "Executando · alerta preventivo", color: "#F59E0B", hint: "O alerta preventivo apareceu. A fábrica continua operando até o limite crítico.", screen: "Fábrica ao vivo · alerta preventivo", screenTitle: "Fábrica ao vivo" },
    CRITICAL_PAUSED: { label: "Pausada · alerta crítico", color: "#EF4444", hint: "O limite crítico foi atingido e a fábrica está parada até sua autorização. Explique a situação e abra a votação.", screen: "Alerta crítico em destaque", screenTitle: "Alerta crítico" },
    VOTING_OPEN: { label: "Votação aberta", color: "#3B82F6", hint: "Os celulares das equipes mostram as alternativas. Os votos ficam ocultos até o encerramento.", screen: "Votação aberta · sem resultados", screenTitle: "Votação aberta" },
    VOTING_CLOSED: { label: "Votação encerrada", color: "#A78BFA", hint: "Os votos estão travados. Você já vê as decisões no painel; o telão ainda não.", screen: "Votação encerrada · aguardando revelação", screenTitle: "Votação encerrada" },
    RESULTS: { label: "Decisões reveladas", color: "#A78BFA", hint: "O telão mostra o que cada equipe escolheu. Agora mostre as consequências.", screen: "Decisões das equipes", screenTitle: "Decisões das equipes" },
    CONSEQUENCES: { label: "Consequências", color: "#F59E0B", hint: "O telão mostra a fábrica de cada equipe reagindo à decisão tomada.", screen: "Consequências e pontuação", screenTitle: "Consequências" },
    EXPLANATION: { label: "Explicação liberada", color: "#22C55E", hint: "A explicação educativa está no telão. Retome a fábrica ou avance.", screen: "Explicação e aprendizado", screenTitle: "Explicação" },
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
    CRITICAL_PAUSED: "Explique o alerta (aba Roteiro) e depois clique em Abrir votação",
    VOTING_OPEN: "Aguarde os votos e clique em Encerrar votação",
    VOTING_CLOSED: "Revelar decisões — o telão mostra o voto de cada equipe",
    RESULTS: "Mostrar consequências — cada fábrica reage à decisão",
    CONSEQUENCES: "Exibir explicação no telão para fechar o aprendizado",
    EXPLANATION: last ? "Retomar a fábrica ou finalizar e mostrar o ranking final" : "Retomar a fábrica ou avançar para a próxima simulação",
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
