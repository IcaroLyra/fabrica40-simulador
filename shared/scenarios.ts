/**
 * Definições dos cinco cenários industriais.
 *
 * O conteúdo educativo (roteiro, explicações, alternativas, pontuação) fica em
 * `content/scenarios.json` e `content/home-techs.json`, para ser editado sem mexer
 * em código. Este módulo define os tipos e as funções de acesso; o teste
 * `tests/unit/content.test.ts` valida a estrutura e o padrão das alternativas.
 *
 * IMPORTANTE: todos os números são FICTÍCIOS, criados para fins didáticos.
 * Não representam limites universais de equipamentos nem dados de empresas reais.
 */
import homeTechsData from "./content/home-techs.json";
import scenariosData from "./content/scenarios.json";
import type { Letter, MachineId, MetricKey, ScoreParts, Tone } from "./types";

export interface FocusDef {
  key: MetricKey;
  label: string;
  short: string;
  unit: string;
  min: number;
  max: number;
  warn: number;
  limit: number;
  /** true = valores altos são ruins */
  up: boolean;
  dec: number;
}

export interface SecondaryDef {
  key: MetricKey;
  label: string;
  unit: string;
  min: number;
  max: number;
  up: boolean;
  dec: number;
}

export interface TechDef {
  name: string;
  /** Papel didático exibido no telão ("os sentidos da fábrica"...) */
  role: string;
  /** Frase curta para o telão na etapa de explicação */
  screenText: string;
  what: string;
  how: string;
  industry: string;
  relation: string;
  example: string;
}

export interface OptionDef {
  letter: Letter;
  /** Identificador estável da alternativa (independe da letra exibida). */
  key: string;
  text: string;
  consequence: string;
  pros: string[];
  cons: string[];
  risk: "baixo" | "médio" | "alto";
  /** Cada componente vale até 25 pontos; decisões perigosas zeram a segurança. */
  parts: ScoreParts;
  /** Severidade final do problema depois de aplicar a decisão (1 = momento da pausa). */
  sevEnd: number;
  status: { label: string; tone: Tone; icon: string };
  /** Resumo curto para cartões do telão e do celular. */
  fx: string;
  /** Motivo curto: por que esta alternativa é (ou não é) a melhor. Aparece na explicação. */
  why: string;
  /** Custo simulado da decisão, em milhares de reais (fictício). */
  costK: number;
  /** Tempo de parada narrativo (fictício). */
  downtime: string;
  /** Eficiência média estimada da célula após a decisão (fictício). */
  effAfter: number;
}

export interface ScenarioDef {
  id: string;
  n: number;
  short: string;
  name: string;
  title: string;
  equip: string;
  equipName: string;
  target: MachineId;
  seconds: MachineId[];
  /** Área exibida no painel "Entenda o que aconteceu" */
  area: string;
  critTitle: string;
  screenCritTitle: string;
  prev: string;
  question: string;
  phoneIntro: string;
  focus: FocusDef;
  sec: SecondaryDef;
  /** Indicadores do topo que ficam "em foco" neste cenário */
  kfocus: string[];
  /** Indicadores apresentados no celular e no telão no momento crítico */
  alertMetrics: MetricKey[];
  /** Indicadores comparados antes/depois nas consequências */
  outcomeMetrics: MetricKey[];
  /** [fração de severidade, nível, mensagem] */
  events: [number, "info" | "warn" | "crit", string][];
  objective: string;
  summary: string;
  affected: string[];
  problem: {
    what: string;
    how: string;
    signals: string[];
    causes: string[];
    risks: string[];
    charts: string;
  };
  understand: string;
  tech: TechDef[];
  options: [OptionDef, OptionDef, OptionDef, OptionDef];
  recommended: Letter;
  recJust: string;
  script: {
    intro: string;
    questions: string[];
    /** Resposta esperada para cada pergunta (mesma ordem), para o apresentador comparar. */
    answers: string[];
    highlights: string[];
    techExplain: string;
    resultHow: string;
    summary: string;
  };
  final: string;
  learnHeadline: string;
  lesson: string;
  lessonTechs: string[];
  defaultNote: string;
}

export const SCENARIOS: readonly ScenarioDef[] = scenariosData as ScenarioDef[];

export const SCENARIO_COUNT = SCENARIOS.length;

export function getScenario(index: number): ScenarioDef {
  const sc = SCENARIOS[index];
  if (!sc) throw new Error(`Cenário inválido: ${index}`);
  return sc;
}

export function getOption(index: number, letter: Letter): OptionDef {
  const sc = getScenario(index);
  const opt = sc.options.find((o) => o.letter === letter);
  if (!opt) throw new Error(`Alternativa inválida: ${letter}`);
  return opt;
}

/** Identificador estável da alternativa escolhida (ou null sem decisão). */
export function optionKey(index: number, letter: Letter | null): string | null {
  return letter ? getOption(index, letter).key : null;
}

/** A decisão é a alternativa recomendada do cenário? */
export function isRecommended(index: number, letter: Letter | null): boolean {
  return !!letter && getScenario(index).recommended === letter;
}

export function optionScore(index: number, letter: Letter): number {
  const p = getOption(index, letter).parts;
  return p.produtividade + p.custo + p.qualidade + p.seguranca;
}

/**
 * Tecnologias da página inicial (agregadas a partir dos cenários).
 * Os 8 temas fundamentais da atividade do SENAI têm `core: true`. "Integração de sistemas"
 * é um tema complementar (detalha a integração vertical na simulação 5), não um nono tema fundamental.
 */
export interface HomeTech {
  name: string;
  desc: string;
  where: string;
  core?: boolean;
}

export const HOME_TECHS: readonly HomeTech[] = homeTechsData;
