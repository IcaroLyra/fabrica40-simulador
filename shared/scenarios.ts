/**
 * Definições dos cinco cenários industriais.
 *
 * Todo o conteúdo educativo (roteiro, explicações, alternativas, pontuação)
 * vive aqui como dado estruturado — os componentes visuais apenas leem.
 *
 * IMPORTANTE: todos os números são FICTÍCIOS, criados para fins didáticos.
 * Não representam limites universais de equipamentos nem dados de empresas reais.
 */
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
  options: [OptionDef, OptionDef, OptionDef];
  recommended: Letter;
  recJust: string;
  script: {
    intro: string;
    questions: string[];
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

const s = (produtividade: number, custo: number, qualidade: number, seguranca: number): ScoreParts => ({
  produtividade,
  custo,
  qualidade,
  seguranca,
});

const RECOVERED = { label: "Fábrica recuperada", tone: "ok" as Tone, icon: "▲" };
const PARTIAL = { label: "Melhora parcial", tone: "warn" as Tone, icon: "◆" };
const WORSE = { label: "Fábrica agravada", tone: "crit" as Tone, icon: "▼" };

export const SCENARIOS: readonly ScenarioDef[] = [
  // ───────────────────────────── 1 · Superaquecimento ─────────────────────────────
  {
    id: "superaquecimento",
    n: 1,
    short: "Superaquecimento",
    name: "Superaquecimento de uma máquina CNC",
    title: "Simulação 1 — Superaquecimento de uma máquina",
    equip: "CNC-01",
    equipName: "Centro de usinagem 1",
    target: "cnc1",
    seconds: [],
    area: "CNC-01 · usinagem",
    critTitle: "Máquina CNC-01 — Temperatura acima do limite.",
    screenCritTitle: "Superaquecimento: temperatura acima do limite",
    prev: "A temperatura da CNC-01 passou da faixa ideal e continua subindo. A vibração acompanha.",
    question: "A CNC-01 ultrapassou o limite de temperatura. O que fazer?",
    phoneIntro: "A temperatura da máquina passou do limite crítico. A vibração subiu e a eficiência caiu. O que sua equipe decide?",
    focus: { key: "temp", label: "Temperatura da CNC-01 (°C)", short: "Temperatura", unit: "°C", min: 40, max: 120, warn: 85, limit: 95, up: true, dec: 1 },
    sec: { key: "vib", label: "Vibração CNC-01", unit: "mm/s", min: 0, max: 14, up: true, dec: 1 },
    kfocus: ["temp", "eff"],
    alertMetrics: ["temp", "vib", "eff"],
    outcomeMetrics: ["temp", "eff"],
    events: [
      [0.04, "info", "Sensor IoT TMP-01 registra leve alta de temperatura na CNC-01"],
      [0.3, "warn", "CNC-01 acima da faixa ideal de temperatura"],
      [0.55, "warn", "Vibração do eixo-árvore acima de 4,5 mm/s"],
      [0.7, "warn", "Alerta preventivo: temperatura da CNC-01 acima de 85 °C"],
      [1, "crit", "Limite crítico de 95 °C ultrapassado · simulação pausada"],
    ],
    objective:
      "Mostrar como sensores IoT e análise de dados detectam uma falha antes que ela pare a produção — a base da manutenção preditiva.",
    summary:
      "A CNC-01 começa a aquecer além do normal. A vibração sobe junto e a eficiência da célula cai até a temperatura ultrapassar o limite crítico de 95 °C.",
    affected: ["Temperatura", "Vibração", "Eficiência operacional", "Disponibilidade", "Produtos defeituosos"],
    problem: {
      what:
        "A CNC-01, centro de usinagem que fabrica as peças principais, opera acima da temperatura segura. Se continuar assim, o eixo-árvore e os rolamentos podem ser danificados.",
      how:
        "O sistema de refrigeração perdeu eficiência: filtro obstruído e fluido de corte abaixo do nível. Com menos troca de calor, cada ciclo de usinagem aquece um pouco mais a máquina.",
      signals: [
        "Temperatura subiu de cerca de 58 °C para perto de 98 °C em cerca de 21 minutos simulados",
        "Vibração do eixo passou de cerca de 2 para quase 8 mm/s",
        "Eficiência caiu de 94% para cerca de 71%",
        "Peças com variação de medida começam a aparecer",
      ],
      causes: [
        "Filtro do sistema de refrigeração obstruído",
        "Nível baixo de fluido de corte",
        "Rolamento do eixo-árvore com desgaste",
        "Velocidade de corte acima do recomendado",
      ],
      risks: [
        "Quebra do eixo-árvore e parada longa não planejada",
        "Peças fora de medida por dilatação térmica",
        "Risco ao operador: superaquecimento e incêndio",
        "Custo alto de reparo emergencial",
      ],
      charts:
        "Temperatura e vibração sobem juntas: dois sensores independentes concordam, o que reforça a hipótese de causa física. Isso não prova a causa sozinho — a manutenção ainda confere sensores, refrigeração e rolamento. A linha tracejada vermelha é o limite crítico. Quanto mais inclinada a curva, menos tempo há para agir.",
    },
    understand:
      "Durante a operação, a temperatura da CNC-01 aumentou progressivamente. Os sensores TMP-01 e VIB-01 identificaram valores anormais vários minutos antes da ocorrência crítica. A vibração subiu junto, o que torna mais provável uma causa física (refrigeração e rolamento) do que um erro de leitura. Na fábrica real, a inspeção da máquina confirmaria a causa; neste cenário fictício, a premissa é falha de refrigeração. A evolução mostra como o monitoramento industrial ajuda a detectar problemas antecipadamente.",
    tech: [
      {
        name: "Internet das Coisas (IoT)",
        role: "OS SENTIDOS DA FÁBRICA",
        screenText: "Os sensores TMP-01 e VIB-01 perceberam o problema minutos antes da falha.",
        what: "Sensores conectados que medem temperatura, vibração e energia e enviam os dados pela rede o tempo todo.",
        how: "Cada sensor envia leituras frequentes a um gateway, que repassa à plataforma da fábrica.",
        industry: "Monitoramento de máquinas, rastreamento de lotes e controle de energia.",
        relation: "Os sensores TMP-01 e VIB-01 detectaram o aquecimento muito antes de alguém perceber no chão de fábrica.",
        example: "Sensores de vibração em motores permitem trocar rolamentos antes da quebra.",
      },
      {
        name: "Computação em nuvem",
        role: "A MEMÓRIA",
        screenText: "Os dados ficaram disponíveis em tempo real, comparados com o histórico da máquina.",
        what: "Servidores acessados pela internet que guardam e processam os dados sem que a fábrica mantenha tudo localmente.",
        how: "Os dados dos sensores ficam armazenados na nuvem e os painéis podem ser abertos de qualquer lugar autorizado.",
        industry: "Painéis de produção, históricos e integração entre várias plantas.",
        relation: "Permite comparar a CNC-01 com seu histórico e enviar o alerta ao celular do técnico de plantão.",
        example: "Um gestor acompanha várias fábricas, em cidades diferentes, no mesmo painel.",
      },
      {
        name: "Big Data e análise de dados",
        role: "O RACIOCÍNIO",
        screenText: "Temperatura e vibração subindo juntas apontaram para falha de refrigeração, confirmada na inspeção (cenário).",
        what: "Análise de grandes volumes de dados para encontrar padrões e prever eventos.",
        how: "Algoritmos comparam muitas leituras e reconhecem comportamentos que costumam anteceder falhas.",
        industry: "Manutenção preditiva, controle de qualidade e previsão de demanda.",
        relation: "O padrão “temperatura e vibração subindo juntas” é típico de falha de refrigeração ou rolamento.",
        example: "Usinas analisam anos de dados de operação para prever falhas em turbinas.",
      },
    ],
    options: [
      {
        letter: "A",
        text: "Parar a máquina para uma manutenção planejada",
        consequence:
          "Parada planejada de cerca de 40 min: filtro limpo, fluido reposto e rolamento verificado. A temperatura volta à faixa normal.",
        pros: ["Elimina a causa do problema", "Evita uma quebra grave", "Protege o operador"],
        cons: ["Perda de produção durante a parada", "Custo da manutenção"],
        risk: "baixo",
        parts: s(20, 21, 24, 25),
        sevEnd: 0.04,
        status: RECOVERED,
        fx: "Parada planejada de 40 min. Causa eliminada e operador protegido.",
        costK: 4,
        downtime: "40 min (planejada)",
        effAfter: 93,
      },
      {
        letter: "B",
        text: "Reduzir a velocidade e manter a produção ligada",
        consequence:
          "A temperatura estabiliza abaixo do limite crítico, mas ainda acima do ideal. A causa continua, a produção cai e o problema pode voltar.",
        pros: ["Mantém a linha funcionando", "Ganha tempo para planejar"],
        cons: ["Não resolve a causa", "Produtividade menor por tempo indeterminado"],
        risk: "médio",
        parts: s(15, 18, 16, 15),
        sevEnd: 0.6,
        status: PARTIAL,
        fx: "A temperatura estabilizou acima do ideal. A causa continua e o problema pode voltar.",
        costK: 9,
        downtime: "sem parada, ritmo menor",
        effAfter: 80,
      },
      {
        letter: "C",
        text: "Seguir operando normalmente até o fim do turno",
        consequence:
          "A temperatura passa de 115 °C, o eixo-árvore trava e a máquina para sem aviso. Reparo de vários dias.",
        pros: ["Nenhuma perda imediata de produção"],
        cons: ["Quebra provável", "Peças defeituosas", "Risco ao operador"],
        risk: "alto",
        parts: s(6, 2, 10, 0),
        sevEnd: 1.55,
        status: WORSE,
        fx: "O eixo-árvore travou e a máquina parou sem aviso. O reparo levará vários dias.",
        costK: 85,
        downtime: "vários dias (não planejada)",
        effAfter: 48,
      },
    ],
    recommended: "A",
    recJust:
      "Os dados mostram tendência contínua de alta, acompanhada de vibração: a hipótese mais provável é uma causa física, que não costuma desaparecer sozinha — e a parada planejada também serve para confirmá-la. Uma parada curta e planejada custa muito menos que uma quebra — esse é o princípio da manutenção preditiva.",
    script: {
      intro:
        "“Pessoal, olhem a CNC-01. Há poucos minutos ela estava a 58 graus. Agora passou de 95, o limite definido para esta simulação. Ninguém precisou encostar na máquina para perceber: os sensores avisaram.”",
      questions: [
        "Por que a temperatura e a vibração subiram juntas?",
        "O que aconteceria se ninguém estivesse olhando o painel?",
        "Vale a pena parar a produção agora para evitar um problema maior depois?",
      ],
      highlights: [
        "O alerta veio antes da quebra: isso é manutenção preditiva",
        "Vários sensores juntos contam uma história mais confiável",
        "Uma boa decisão equilibra produção, custo e segurança",
      ],
      techExplain:
        "Apresente a IoT como os “sentidos” da fábrica, a nuvem como a “memória” que guarda e compartilha os dados e o Big Data como o “raciocínio” que encontra padrões.",
      resultHow:
        "Revele os votos, mostre as consequências de cada equipe e compare o gráfico de temperatura. Destaque que a opção C mantém a produção só por alguns minutos.",
      summary:
        "Com sensores conectados e análise de dados, a fábrica percebe falhas antes que aconteçam e escolhe parar de forma planejada: mais barato e mais seguro.",
    },
    final:
      "A parada planejada foi a melhor decisão: 40 minutos de manutenção custam pouco perto de uma quebra do eixo-árvore, que pararia a célula por dias.",
    learnHeadline:
      "Os sensores da CNC-01 avisaram antes da quebra. Parar de forma planejada saiu mais barato e mais seguro.",
    lesson: "Sensores avisam antes da quebra. Parada planejada custa menos que uma falha.",
    lessonTechs: ["IoT", "Nuvem", "Big Data"],
    defaultNote:
      "Lembrar de perguntar quem já viu uma máquina superaquecer no estágio.\nMostrar o gráfico de vibração junto com o de temperatura.",
  },

  // ───────────────────────────── 2 · Falta de materiais ─────────────────────────────
  {
    id: "falta-materiais",
    n: 2,
    short: "Falta de materiais",
    name: "Falta de materiais no estoque",
    title: "Simulação 2 — Falta de materiais",
    equip: "ARM-01",
    equipName: "Armazenamento de matéria-prima",
    target: "arm",
    seconds: ["cnc1", "cnc2"],
    area: "ARM-01 · armazenamento",
    critTitle: "Armazenamento ARM-01 — Estoque abaixo do mínimo.",
    screenCritTitle: "Falta de materiais: estoque abaixo do mínimo",
    prev: "O estoque de matéria-prima está caindo mais rápido que o previsto. Há menos peças chegando à esteira.",
    question: "O estoque não atende aos pedidos. Qual decisão tomar?",
    phoneIntro: "O estoque de matéria-prima ficou abaixo do mínimo de segurança e os pedidos pendentes se acumularam. O que sua equipe decide?",
    focus: { key: "stock", label: "Estoque de matéria-prima (%)", short: "Estoque", unit: "%", min: 0, max: 100, warn: 40, limit: 15, up: false, dec: 0 },
    sec: { key: "pedidos", label: "Pedidos pendentes", unit: "pedidos", min: 0, max: 60, up: true, dec: 0 },
    kfocus: ["stock", "prod"],
    alertMetrics: ["stock", "pedidos", "eff"],
    outcomeMetrics: ["stock", "pedidos"],
    events: [
      [0.04, "info", "Consumo de matéria-prima acima da previsão do turno"],
      [0.3, "warn", "ARM-01 abaixo de 50% da capacidade"],
      [0.55, "warn", "Pedidos pendentes acima de 20"],
      [0.7, "warn", "Alerta preventivo: CNC-01 e CNC-02 ficando ociosas"],
      [1, "crit", "Estoque abaixo do mínimo de segurança · simulação pausada"],
    ],
    objective:
      "Mostrar como a integração entre estoque, compras e produção, apoiada por dados na nuvem, evita faltas e decisões precipitadas.",
    summary:
      "O consumo de matéria-prima ficou acima do previsto. O estoque caiu abaixo do mínimo de segurança e os pedidos pendentes se acumularam.",
    affected: ["Estoque disponível", "Pedidos pendentes", "Produção total", "Disponibilidade das máquinas"],
    problem: {
      what:
        "O almoxarifado está ficando sem barras de alumínio, a matéria-prima das peças. As CNCs começam a esperar material e a produção desacelera.",
      how:
        "Um pedido grande entrou e o setor de vendas não comunicou o planejamento a tempo. Compras trabalhava com uma previsão antiga, sem enxergar o consumo real.",
      signals: [
        "Estoque caiu de cerca de 86% para menos de 10%",
        "Pedidos pendentes subiram de 4 para mais de 35",
        "Produção por hora caiu cerca de 20%",
        "Espaços vazios na esteira: menos peças circulando",
      ],
      causes: [
        "Vendas, estoque e compras não compartilham dados",
        "Previsão de demanda desatualizada",
        "Fornecedor com prazo de entrega longo",
        "Ausência de ponto de pedido automático",
      ],
      risks: [
        "Linha parada por falta de material",
        "Atrasos de entrega e multas contratuais",
        "Compras emergenciais caras",
        "Perda de confiança dos clientes",
      ],
      charts:
        "O estoque cai em ritmo constante enquanto os pedidos sobem; a curva cruza o mínimo de segurança (linha tracejada). A eficiência só cai depois: o estoque é um indicador antecedente.",
    },
    understand:
      "O consumo de matéria-prima ficou acima da previsão depois da entrada de um pedido grande. O estoque do ARM-01 caiu de forma contínua, chegaram menos peças à esteira e as CNCs ficaram ociosas. O estoque é um indicador antecedente: ele avisou antes de a produção cair.",
    tech: [
      {
        name: "Integração vertical",
        role: "O RÁDIO ENTRE OS SETORES",
        screenText: "Vendas, estoque, compras e produção passam a enxergar os mesmos dados.",
        what: "Conexão entre os níveis da empresa — chão de fábrica, planejamento, compras, vendas e gestão — usando os mesmos dados.",
        how: "Sistemas como ERP e MES trocam informações automaticamente: quando o estoque baixa, compras e produção são avisados.",
        industry: "Planejamento da produção, reposição automática e rastreabilidade.",
        relation: "Com integração, o pedido grande teria atualizado a previsão de compra no mesmo instante.",
        example: "Fábricas de alimentos reprogramam a produção quando chega um pedido urgente.",
      },
      {
        name: "Computação em nuvem",
        role: "O AMBIENTE COMPARTILHADO",
        screenText: "Fornecedor, compras e produção acessam o estoque atualizado.",
        what: "Ambiente compartilhado onde fornecedores, compras e produção acessam os mesmos dados atualizados.",
        how: "Os sistemas publicam níveis de estoque e pedidos em uma plataforma acessível aos parceiros autorizados.",
        industry: "Portais de fornecedores e planejamento colaborativo da cadeia de suprimentos.",
        relation: "O fornecedor poderia ver o estoque baixando e antecipar a entrega.",
        example: "Montadoras compartilham a programação diária com fornecedores de peças.",
      },
      {
        name: "Análise de dados",
        role: "A PREVISÃO",
        screenText: "O histórico de consumo mostra quando e quanto comprar.",
        what: "Uso do histórico de consumo e de pedidos para prever quanto material será necessário.",
        how: "Modelos comparam consumo real com o previsto e indicam o momento ideal de compra.",
        industry: "Previsão de demanda e dimensionamento de estoques.",
        relation: "A análise teria mostrado que o consumo estava acima do previsto dias antes da falta.",
        example: "Redes varejistas ajustam pedidos a partir de dados de venda em tempo real.",
      },
    ],
    options: [
      {
        letter: "A",
        text: "Integrar estoque, compras e produção e replanejar",
        consequence:
          "Produção resequenciada priorizando pedidos urgentes, compra programada com fornecedor parceiro e estoque estabilizado perto da metade da capacidade.",
        pros: ["Resolve a causa", "Custo controlado", "Prioriza clientes críticos"],
        cons: ["Exige coordenação entre setores", "Pedidos menos urgentes atrasam um pouco"],
        risk: "baixo",
        parts: s(22, 23, 24, 23),
        sevEnd: 0.45,
        status: RECOVERED,
        fx: "Abastecimento equilibrado e pedidos priorizados, com custo controlado.",
        costK: 6,
        downtime: "sem parada",
        effAfter: 90,
      },
      {
        letter: "B",
        text: "Comprar com urgência do primeiro fornecedor livre",
        consequence:
          "O material chega rápido, mas cerca de 40% mais caro e em excesso: o estoque passa da capacidade ideal e ocupa espaço. A falha de comunicação continua.",
        pros: ["Resolve a falta imediata"],
        cons: ["Custo alto", "Excesso de estoque", "A falha de comunicação continua"],
        risk: "médio",
        parts: s(18, 5, 20, 12),
        sevEnd: 0.4,
        status: PARTIAL,
        fx: "O estoque voltou, mas com custo alto e excesso de material.",
        costK: 22,
        downtime: "sem parada",
        effAfter: 86,
      },
      {
        letter: "C",
        text: "Manter a programação e esperar a entrega chegar",
        consequence: "As CNCs param por falta de material. Os pedidos atrasam ainda mais e o cliente aplica multa.",
        pros: ["Nenhum esforço imediato"],
        cons: ["Linha parada", "Multas e atrasos", "Clientes insatisfeitos"],
        risk: "alto",
        parts: s(0, 2, 16, 4),
        sevEnd: 1.3,
        status: WORSE,
        fx: "A linha parou por falta de material e os atrasos aumentaram.",
        costK: 40,
        downtime: "linha parada até a entrega",
        effAfter: 52,
      },
    ],
    recommended: "A",
    recJust:
      "A falta foi causada por falta de informação, não de dinheiro. Integrar os setores resolve agora e evita que o problema se repita.",
    script: {
      intro:
        "“A fábrica não quebrou nenhuma máquina, mas está desacelerando. Vejam a esteira: há espaços vazios. O estoque caiu abaixo do mínimo de segurança e os pedidos estão se acumulando.”",
      questions: [
        "Quem deveria ter sido avisado quando o pedido grande chegou?",
        "Comprar com urgência resolve o problema ou só o sintoma?",
        "Que dados ajudariam a prever essa falta?",
      ],
      highlights: [
        "Integração vertical liga as decisões do escritório ao chão de fábrica",
        "Decisão urgente sem dados costuma sair cara",
        "Estoque é indicador antecedente: avisa antes de a produção cair",
      ],
      techExplain:
        "Compare com um time que joga sem se comunicar: cada setor faz sua parte, mas ninguém vê o jogo inteiro. A integração é o “rádio” entre eles.",
      resultHow: "Compare custo e nível de estoque das três opções. Mostre que B resolve a falta, mas cria excesso e custo.",
      summary:
        "Integrar sistemas e analisar dados transforma a reposição de material em uma decisão planejada, e não em uma emergência.",
    },
    final:
      "Replanejar com dados integrados manteve o custo baixo e priorizou os clientes certos. A compra urgente resolveu a falta, mas pagou caro por isso.",
    learnHeadline: "A falta veio da falta de informação. Integrar estoque, compras e produção resolve a causa com custo controlado.",
    lesson: "Setores integrados e dados de consumo evitam faltas e compras caras.",
    lessonTechs: ["Integração vertical", "Nuvem", "Dados"],
    defaultNote: "Puxar a analogia do time sem comunicação.",
  },

  // ───────────────────────────── 3 · Produtos defeituosos ─────────────────────────────
  {
    id: "produtos-defeituosos",
    n: 3,
    short: "Produtos defeituosos",
    name: "Produtos fora da especificação",
    title: "Simulação 3 — Produtos defeituosos",
    equip: "INS-01",
    equipName: "Inspeção por visão computacional",
    target: "ins",
    seconds: ["cnc1"],
    area: "INS-01 · qualidade",
    critTitle: "Inspeção INS-01 — Taxa de defeitos acima do limite.",
    screenCritTitle: "Produtos defeituosos: taxa acima do limite",
    prev: "A inspeção está reprovando mais peças do que o normal. As peças vermelhas são desviadas para o descarte.",
    question: "A linha está produzindo peças fora da especificação. O que fazer?",
    phoneIntro: "A câmera de inspeção está reprovando cada vez mais peças e a taxa de defeitos passou do limite. O que sua equipe decide?",
    focus: { key: "defPct", label: "Taxa de defeitos (%)", short: "Defeitos", unit: "%", min: 0, max: 16, warn: 3, limit: 8, up: true, dec: 1 },
    sec: { key: "qual", label: "Índice de qualidade", unit: "%", min: 80, max: 100, up: false, dec: 1 },
    kfocus: ["qual"],
    alertMetrics: ["defPct", "qual", "eff"],
    outcomeMetrics: ["defPct", "qual"],
    events: [
      [0.04, "info", "Câmera da INS-01 detecta pequena variação dimensional"],
      [0.3, "warn", "Taxa de defeitos acima de 3%"],
      [0.55, "warn", "Desvio dimensional recorrente nas peças da CNC-01"],
      [0.7, "warn", "Alerta preventivo: qualidade abaixo de 92%"],
      [1, "crit", "Taxa de defeitos acima de 8% · simulação pausada"],
    ],
    objective:
      "Mostrar como inspeção automatizada, robótica e dados de processo ajudam a encontrar a causa dos defeitos, e não apenas descartá-los.",
    summary:
      "A câmera de inspeção começa a reprovar peças com medidas fora da tolerância. A taxa de defeitos sobe de menos de 1% para mais de 8%.",
    affected: ["Taxa de defeitos", "Índice de qualidade", "Produtividade útil", "Rejeições na inspeção"],
    problem: {
      what:
        "Peças saem da CNC-01 com diâmetro maior que o especificado. A inspeção por visão computacional detecta e reprova essas peças.",
      how: "A ferramenta de corte da CNC-01 se desgastou além da vida útil. A cada peça, o desvio aumenta alguns micrômetros.",
      signals: [
        "Taxa de defeitos subiu de menos de 1% para cerca de 11%",
        "Índice de qualidade caiu de 99% para cerca de 86%",
        "Os defeitos vêm sempre da mesma máquina (CNC-01)",
        "Peças vermelhas aparecendo na esteira e indo para o descarte",
      ],
      causes: [
        "Ferramenta de corte desgastada",
        "Plano de troca de ferramenta desatualizado",
        "Variação de dureza no lote de matéria-prima",
        "Fixação da peça com folga",
      ],
      risks: [
        "Peças defeituosas chegando ao cliente",
        "Retrabalho e desperdício de material",
        "Recall e danos à imagem da empresa",
        "Custos de garantia",
      ],
      charts:
        "A taxa de defeitos cresce de forma gradual, não de repente — sinal típico de desgaste. O índice de qualidade espelha a curva. Defeito aleatório deixaria o gráfico irregular.",
    },
    understand:
      "A câmera da INS-01 passou a reprovar cada vez mais peças, desviadas para o descarte. Cruzando os dados, as peças reprovadas vieram da CNC-01, depois de muitos ciclos da mesma ferramenta. O crescimento gradual da curva é compatível com desgaste, mais do que com falha aleatória — hipótese confirmada na inspeção da ferramenta, dentro do cenário.",
    tech: [
      {
        name: "Robótica avançada",
        role: "OS OLHOS E AS MÃOS",
        screenText: "Robôs com visão inspecionam todas as peças e separam as reprovadas.",
        what: "Robôs com sensores e visão que trabalham com precisão, repetibilidade e se adaptam à tarefa.",
        how: "O braço ROB-01 manipula as peças e a célula de inspeção usa câmeras para medir cada uma delas.",
        industry: "Montagem, solda, inspeção e paletização.",
        relation: "Robôs com visão separam automaticamente as peças fora da especificação e registram os dados de cada uma.",
        example: "Linhas de eletrônicos inspecionam milhares de placas por hora com robôs e câmeras.",
      },
      {
        name: "Manufatura digital",
        role: "O MODELO DE REFERÊNCIA",
        screenText: "Cada peça medida é comparada com o modelo digital 3D.",
        what: "Uso de modelos digitais — CAD/CAM, simulação e gêmeo digital — para projetar e controlar a produção.",
        how: "Cada peça medida é comparada com o modelo 3D, e o desvio aparece em tempo real.",
        industry: "Projeto de produtos, programação de máquinas e simulação de processos.",
        relation: "O gêmeo digital mostra exatamente onde a peça real difere do modelo.",
        example: "Fabricantes de aeronaves simulam a usinagem antes de cortar a primeira peça.",
      },
      {
        name: "Big Data",
        role: "A CAUSA RAIZ",
        screenText: "Cruzar peça, máquina e ferramenta apontou a origem do defeito.",
        what: "Correlacionar dados de qualidade com dados de máquina, ferramenta e lote.",
        how: "O sistema cruza cada peça reprovada com a máquina, a ferramenta e o horário em que foi feita.",
        industry: "Análise de causa raiz e controle estatístico de processo.",
        relation: "A análise cruzada mostrou que os defeitos vinham da CNC-01 depois de muitos ciclos da mesma ferramenta.",
        example: "Indústrias farmacêuticas rastreiam cada lote até a matéria-prima de origem.",
      },
    ],
    options: [
      {
        letter: "A",
        text: "Inspecionar a ferramenta e corrigir o processo",
        consequence: "Ferramenta trocada e parâmetros ajustados. Os defeitos voltam para menos de 1% em cerca de 20 minutos.",
        pros: ["Ataca a causa raiz", "Reduz desperdício", "Protege o cliente"],
        cons: ["Parada rápida para ajuste"],
        risk: "baixo",
        parts: s(22, 23, 25, 24),
        sevEnd: 0.01,
        status: RECOVERED,
        fx: "Causa confirmada na inspeção (desgaste de ferramenta): qualidade restabelecida.",
        costK: 3,
        downtime: "20 min (ajuste)",
        effAfter: 93,
      },
      {
        letter: "B",
        text: "Descartar as peças ruins e manter o processo",
        consequence: "Peças ruins não chegam ao cliente, mas continuam sendo produzidas: o desperdício de material continua.",
        pros: ["Cliente não recebe defeito"],
        cons: ["Desperdício contínuo", "Causa permanece", "Custo crescente"],
        risk: "médio",
        parts: s(14, 6, 12, 16),
        sevEnd: 0.95,
        status: PARTIAL,
        fx: "As peças ruins saem da linha, mas o defeito continua aparecendo.",
        costK: 18,
        downtime: "sem parada",
        effAfter: 82,
      },
      {
        letter: "C",
        text: "Reforçar a inspeção final e manter o processo",
        consequence: "A inspeção final barra a maioria das peças ruins, mas a causa continua e o desperdício cresce. Alguns lotes ainda chegam ao cliente com defeito.",
        pros: ["Menos defeitos chegam ao cliente"],
        cons: ["Causa permanece", "Retrabalho crescente", "Alguns defeitos ainda passam"],
        risk: "alto",
        parts: s(12, 5, 8, 12),
        sevEnd: 1.1,
        status: WORSE,
        fx: "A inspeção barra parte das peças, mas a causa continua e alguns lotes ainda chegam ao cliente.",
        costK: 35,
        downtime: "sem parada, mas com retrabalho",
        effAfter: 78,
      },
    ],
    recommended: "A",
    recJust:
      "Descartar trata o sintoma; corrigir o processo trata a causa. Os dados apontaram a máquina e a hipótese mais provável; a inspeção confirmou o motivo do defeito.",
    script: {
      intro:
        "“A fábrica continua no mesmo ritmo, mas reparem nas peças vermelhas na esteira. A câmera de inspeção está reprovando cada vez mais peças.”",
      questions: [
        "Produzir rápido adianta se as peças saem com defeito?",
        "Como descobrir de qual máquina vem o defeito?",
        "Quanto custa um defeito que chega ao cliente?",
      ],
      highlights: [
        "Qualidade se controla no processo, não só no fim da linha",
        "Dados apontam onde investigar a causa raiz",
        "Robôs com visão inspecionam 100% das peças",
      ],
      techExplain:
        "Mostre a área de inspeção no gêmeo digital e explique que a câmera mede cada peça e a compara com o modelo digital.",
      resultHow: "Compare a taxa de defeitos e o desperdício. Enfatize que B e C parecem resolver, mas a causa e o desperdício continuam.",
      summary:
        "Com robótica, manufatura digital e análise de dados, a fábrica encontra a causa dos defeitos e corrige o processo.",
    },
    final: "Corrigir o processo eliminou o defeito na origem. Descartar escondeu o problema e manteve o desperdício.",
    learnHeadline: "A inspeção automática encontrou o defeito; os dados apontaram onde investigar e a inspeção confirmou a causa. Corrigir o processo vale mais que descartar peças.",
    lesson: "Corrigir a causa no processo vale mais que descartar peças.",
    lessonTechs: ["Robótica", "Manufatura digital", "Big Data"],
    defaultNote: "",
  },

  // ───────────────────────────── 4 · Peça indisponível ─────────────────────────────
  {
    id: "peca-indisponivel",
    n: 4,
    short: "Peça indisponível",
    name: "Peça de reposição indisponível",
    title: "Simulação 4 — Peça de reposição indisponível",
    equip: "CNC-02",
    equipName: "Centro de usinagem 2",
    target: "cnc2",
    seconds: ["man"],
    area: "CNC-02 · MAN-01",
    critTitle: "Máquina CNC-02 — Parada aguardando peça.",
    screenCritTitle: "Peça indisponível: CNC-02 parada",
    prev: "A disponibilidade da CNC-02 está caindo: há ruído e desgaste no trocador de ferramentas.",
    question: "A peça de reposição da CNC-02 não está disponível. Como agir?",
    phoneIntro: "A CNC-02 parou porque uma engrenagem quebrou e o fornecedor não tem a peça. O que sua equipe decide?",
    focus: { key: "disp", label: "Disponibilidade da CNC-02 (%)", short: "Disponibilidade", unit: "%", min: 40, max: 100, warn: 85, limit: 70, up: false, dec: 0 },
    sec: { key: "down", label: "Tempo de inatividade", unit: "min", min: 0, max: 90, up: true, dec: 0 },
    kfocus: ["maq", "eff"],
    alertMetrics: ["disp", "down", "eff"],
    outcomeMetrics: ["disp", "eff"],
    events: [
      [0.04, "info", "Aumento de ruído no trocador de ferramentas da CNC-02"],
      [0.3, "warn", "Desgaste detectado na engrenagem do trocador"],
      [0.55, "warn", "Disponibilidade da CNC-02 abaixo de 85%"],
      [0.7, "warn", "MAN-01: fornecedor informa peça sem estoque"],
      [1, "crit", "CNC-02 parada · simulação pausada"],
    ],
    objective:
      "Mostrar como a manufatura aditiva (impressão 3D) e a manufatura digital reduzem o tempo de máquina parada — sempre com validação técnica.",
    summary:
      "A engrenagem do trocador de ferramentas da CNC-02 se desgasta e quebra. O fornecedor não tem a peça e a máquina fica parada.",
    affected: ["Saúde da máquina", "Disponibilidade", "Tempo de parada", "Prazo estimado de reparo"],
    problem: {
      what:
        "A CNC-02 parou porque uma engrenagem do trocador de ferramentas quebrou. Sem ela, a máquina não troca ferramentas e não consegue usinar.",
      how:
        "A engrenagem de polímero sofreu desgaste ao longo dos anos. O modelo da máquina é antigo e o fabricante não produz mais essa peça.",
      signals: [
        "Ruído e vibração crescentes no trocador",
        "Disponibilidade caiu de 98% para cerca de 62%",
        "Máquina passou para estado de parada",
        "Tempo de inatividade acumulando a cada minuto",
      ],
      causes: [
        "Desgaste natural da peça",
        "Equipamento antigo sem peças no mercado",
        "Sem estoque de peças críticas",
        "Sem plano para componentes obsoletos",
      ],
      risks: [
        "Parada longa de uma máquina essencial",
        "Atrasos na produção",
        "Gasto alto com substituição completa",
        "Improvisos que causam acidentes",
      ],
      charts:
        "A disponibilidade cai enquanto o tempo de inatividade sobe: cada minuto parado é produção perdida. A linha tracejada marca 70%, o mínimo aceitável nesta simulação.",
    },
    understand:
      "O trocador de ferramentas da CNC-02 começou a fazer ruído e a perder disponibilidade até a engrenagem quebrar. O fornecedor não tem a peça. A oficina MAN-01 pode fabricá-la na impressora IMP-01, mas a peça só deve ser instalada depois de validação técnica.",
    tech: [
      {
        name: "Manufatura aditiva",
        role: "A FÁBRICA DE PEÇAS",
        screenText: "A impressora IMP-01 fabrica a engrenagem camada por camada, em poucas horas.",
        what: "Fabricação de peças camada por camada — a impressão 3D — a partir de um modelo digital.",
        how: "A peça é modelada em CAD, fatiada em camadas e impressa em polímero técnico ou metal.",
        industry: "Peças de reposição, protótipos, ferramentas e gabaritos.",
        relation: "Permite fabricar a engrenagem dentro da própria fábrica em poucas horas.",
        example: "Companhias aéreas imprimem peças de cabine que não são mais fabricadas.",
      },
      {
        name: "Manufatura digital",
        role: "O PROJETO E O TESTE VIRTUAL",
        screenText: "Escaneamento, CAD e simulação preparam a peça; os testes de validação confirmam se ela atende aos requisitos.",
        what: "Uso de escaneamento 3D, CAD e simulação para criar e testar a peça antes de usá-la.",
        how: "A peça quebrada é escaneada, corrigida no CAD e testada em simulação de esforço.",
        industry: "Engenharia reversa, validação virtual e documentação técnica.",
        relation: "Ajuda a garantir que a engrenagem impressa suporte a carga real antes de ir para a máquina.",
        example: "Ferrovias recriam peças de trens antigos a partir de escaneamento 3D.",
      },
    ],
    options: [
      {
        letter: "A",
        text: "Imprimir a peça em 3D e validar com testes técnicos",
        consequence:
          "Peça escaneada, impressa em polímero técnico, testada em bancada e instalada. A máquina volta a operar em algumas horas.",
        pros: ["Rápido e barato", "Validado com segurança", "Modelo digital fica guardado"],
        cons: ["Exige impressora e projetista", "Peça pode ter vida útil menor"],
        risk: "baixo",
        parts: s(22, 23, 21, 22),
        sevEnd: 0.08,
        status: RECOVERED,
        fx: "Peça impressa na IMP-01, testada e instalada: a CNC-02 volta a operar.",
        costK: 2,
        downtime: "6 h",
        effAfter: 92,
      },
      {
        letter: "B",
        text: "Importar a peça original e aguardar a entrega",
        consequence: "Resolve com uma peça certificada, mas ela leva semanas para chegar e a CNC-02 fica parada todo esse tempo, com custo alto.",
        pros: ["Peça original e certificada"],
        cons: ["Semanas de parada", "Custo alto"],
        risk: "médio",
        parts: s(4, 0, 24, 24),
        sevEnd: 0.75,
        status: { label: "Resolvido com custo alto", tone: "warn", icon: "◆" },
        fx: "Problema resolvido, mas com custo alto e semanas de espera pela peça.",
        costK: 180,
        downtime: "3 semanas",
        effAfter: 70,
      },
      {
        letter: "C",
        text: "Imprimir a peça em 3D e instalar sem testes",
        consequence:
          "A máquina volta rápido, mas a peça quebra em pouco tempo e danifica o trocador. A parada fica ainda maior.",
        pros: ["Retorno imediato"],
        cons: ["Alta chance de falha", "Pode danificar a máquina", "Risco ao operador"],
        risk: "alto",
        parts: s(14, 8, 8, 0),
        sevEnd: 1.3,
        status: WORSE,
        fx: "A máquina voltou rápido, mas a peça falhou de novo e danificou o equipamento.",
        costK: 30,
        downtime: "2 dias",
        effAfter: 60,
      },
    ],
    recommended: "A",
    recJust:
      "A impressão 3D resolve rápido e com custo baixo, mas só é segura com validação técnica — é isso que diferencia a opção A da C.",
    script: {
      intro:
        "“A CNC-02 parou. Não por erro de operação, mas porque uma peça pequena quebrou e não existe mais para vender. E agora?”",
      questions: [
        "É possível fabricar uma peça que ninguém mais vende?",
        "Por que testar a peça antes de instalar é tão importante?",
        "Esperar a peça original é sempre a melhor saída?",
      ],
      highlights: [
        "Manufatura aditiva reduz o tempo de parada",
        "Validação técnica é obrigatória",
        "Modelos digitais preservam o conhecimento da peça",
      ],
      techExplain: "Mostre o caminho: peça quebrada → escaneamento → modelo CAD → simulação → impressão → teste → instalação.",
      resultHow: "Compare tempo de parada e custo das três opções. Destaque que C parece rápida, mas sem teste a peça falha.",
      summary:
        "A impressão 3D, com manufatura digital e validação técnica, permite repor peças raras com rapidez e segurança.",
    },
    final:
      "A peça impressa e validada devolveu a máquina em horas, por uma fração do custo. Sem testes, a peça falhou e o problema cresceu.",
    learnHeadline: "A impressão 3D repôs uma peça que não existe mais no mercado — com validação técnica antes de instalar.",
    lesson: "Impressão 3D repõe peças raras, desde que haja validação técnica.",
    lessonTechs: ["Manufatura aditiva", "Manufatura digital"],
    defaultNote: "Levar uma engrenagem impressa para mostrar à turma.",
  },

  // ───────────────────────────── 5 · Segurança digital ─────────────────────────────
  {
    id: "seguranca-digital",
    n: 5,
    short: "Segurança digital",
    name: "Incidente de segurança digital",
    title: "Simulação 5 — Incidente de segurança digital",
    equip: "SRV-01",
    equipName: "Servidor MES · nuvem",
    target: "srv",
    seconds: ["sec"],
    area: "SRV-01 · SEC-01",
    critTitle: "Servidor SRV-01 — Serviço comprometido.",
    screenCritTitle: "Incidente digital: serviço comprometido",
    prev: "A central SEC-01 registra tentativas de acesso fora do padrão chegando ao servidor da fábrica.",
    question: "A rede industrial mostra sinais de ataque. Qual é a resposta correta?",
    phoneIntro: "O servidor que controla as ordens de produção recebe muitas tentativas de acesso suspeitas e ficou instável. O que sua equipe decide?",
    focus: { key: "acessos", label: "Acessos não autorizados (/min)", short: "Acessos suspeitos", unit: "/min", min: 0, max: 220, warn: 30, limit: 100, up: true, dec: 0 },
    sec: { key: "risco", label: "Índice de risco cibernético", unit: "pts", min: 0, max: 100, up: true, dec: 0 },
    kfocus: ["eff"],
    alertMetrics: ["acessos", "risco", "latency"],
    outcomeMetrics: ["acessos", "risco"],
    events: [
      [0.04, "info", "Firewall SEC-01 registra tentativas de login fora do horário"],
      [0.3, "warn", "Mais de 30 tentativas de acesso por minuto ao SRV-01"],
      [0.55, "warn", "SEC-01 eleva o nível de risco"],
      [0.7, "warn", "Alerta preventivo: latência anormal no SRV-01"],
      [1, "crit", "Serviço comprometido · simulação pausada"],
    ],
    objective:
      "Mostrar que a fábrica conectada precisa de segurança digital e que a resposta a incidentes deve seguir um plano.",
    summary:
      "O servidor MES, que controla as ordens de produção, recebe muitas tentativas de acesso não autorizado e passa a funcionar de forma anormal.",
    affected: ["Tentativas de acesso suspeitas", "Serviços disponíveis", "Alertas", "Integridade dos sistemas"],
    problem: {
      what: "Um invasor tenta descobrir senhas do servidor MES. O serviço ficou lento e algumas ordens de produção estão atrasando.",
      how: "Premissa do cenário: um e-mail falso (phishing) levou um funcionário a digitar a senha em um site falso. O invasor tenta usar essa senha e outras combinações.",
      signals: [
        "Tentativas de acesso subiram de 2 para mais de 140 por minuto",
        "Índice de risco passou de 8 para mais de 90",
        "Latência do MES aumentou",
        "Logins em horários incomuns",
      ],
      causes: [
        "Phishing com roubo de credencial",
        "Senhas fracas ou reutilizadas",
        "Rede industrial pouco segmentada",
        "Falta de autenticação em dois fatores",
      ],
      risks: [
        "Paralisação da produção",
        "Sequestro de dados (ransomware)",
        "Alteração de parâmetros das máquinas",
        "Vazamento de projetos e dados de clientes",
      ],
      charts:
        "As tentativas crescem de forma acelerada — padrão compatível com ataque automatizado. Confirmar exige correlacionar registros (logs), origens dos acessos e outros sinais. O índice de risco acompanha. O padrão aponta para a rede, não para um defeito de máquina.",
    },
    understand:
      "Uma credencial roubada por phishing passou a ser testada contra o servidor SRV-01. As tentativas cresceram de forma acelerada, a central SEC-01 elevou o risco e o serviço ficou lento. As linhas vermelhas no gêmeo digital mostram acessos externos chegando à rede da fábrica.",
    tech: [
      {
        name: "Segurança digital",
        role: "A PORTARIA E O ALARME",
        screenText: "A central SEC-01 detectou o padrão suspeito, a equipe correlacionou os registros e o plano orientou a contenção.",
        what: "Práticas e ferramentas que protegem sistemas, redes e dados contra ataques.",
        how: "Firewalls, autenticação forte, segmentação de rede, monitoramento contínuo e plano de resposta a incidentes.",
        industry: "Proteção de máquinas conectadas, sistemas de produção e dados.",
        relation: "A central de segurança detectou o padrão e o plano de resposta orienta a contenção.",
        example: "Fábricas separam a rede das máquinas da rede administrativa para conter ataques.",
      },
      {
        name: "Computação em nuvem",
        role: "A CÓPIA DE SEGURANÇA",
        screenText: "O backup isolado na nuvem permitiu restaurar o MES sem perder dados.",
        what: "Serviços em nuvem oferecem monitoramento de segurança e cópias de segurança (backups).",
        how: "Backups automáticos e isolados permitem restaurar sistemas sem pagar resgate.",
        industry: "Recuperação de desastres e centros de operação de segurança.",
        relation: "O backup na nuvem permite restaurar o MES sem perda de dados.",
        example: "Empresas restauram sistemas após ataques graças a backups isolados.",
      },
      {
        name: "Integração de sistemas",
        role: "AS PORTAS ENTRE OS SISTEMAS",
        screenText: "Cada sistema recebe só as permissões de que precisa (menor privilégio).",
        what: "Sistemas integrados trocam dados entre si e, por isso, precisam de regras de acesso bem definidas.",
        how: "Cada sistema recebe apenas as permissões de que precisa (menor privilégio).",
        industry: "Integração MES, ERP e máquinas com controle de acesso.",
        relation: "Como o MES conversa com as máquinas, um invasor nele poderia afetar a linha inteira.",
        example: "Indústrias químicas limitam quem pode alterar receitas de produção.",
      },
    ],
    options: [
      {
        letter: "A",
        text: "Aplicar o plano de resposta e isolar o segmento",
        consequence:
          "Segmento isolado, credenciais trocadas e MES restaurado do backup. Produção normalizada em cerca de 1 hora, sem perda de dados.",
        pros: ["Contém o ataque", "Preserva os dados", "Ações coordenadas"],
        cons: ["Parada curta do MES"],
        risk: "baixo",
        parts: s(22, 24, 25, 25),
        sevEnd: 0.05,
        status: RECOVERED,
        fx: "Ameaça contida: segmento isolado e serviço restaurado com segurança.",
        costK: 8,
        downtime: "1 h",
        effAfter: 91,
      },
      {
        letter: "B",
        text: "Trocar as senhas e manter a rede em operação",
        consequence: "As senhas novas ajudam, mas o invasor já está dentro da rede e mantém acesso por outros caminhos. O ataque continua e o MES segue exposto.",
        pros: ["Ação rápida e simples"],
        cons: ["Invasor continua na rede", "Sem isolamento nem investigação", "Dados seguem em risco"],
        risk: "médio",
        parts: s(10, 8, 6, 4),
        sevEnd: 0.9,
        status: PARTIAL,
        fx: "As senhas mudaram, mas o invasor continua na rede e o ataque segue.",
        costK: 60,
        downtime: "1 dia",
        effAfter: 62,
      },
      {
        letter: "C",
        text: "Desligar a rede inteira e parar toda a produção",
        consequence: "O ataque é contido, mas a fábrica para por vários dias, sem investigação nem restauração organizada. O prejuízo é muito maior que o necessário.",
        pros: ["Interrompe o ataque na hora"],
        cons: ["Parada longa", "Perda de produção", "Sem plano de recuperação"],
        risk: "alto",
        parts: s(10, 6, 8, 6),
        sevEnd: 0.7,
        status: { label: "Contido com alto prejuízo", tone: "warn", icon: "◆" },
        fx: "O ataque parou, mas a fábrica ficou parada por dias e sem recuperação organizada.",
        costK: 200,
        downtime: "3 dias",
        effAfter: 45,
      },
    ],
    recommended: "A",
    recJust:
      "Em um incidente, rapidez sem método aumenta o dano. O plano define quem faz o quê: isolar, investigar, recuperar e comunicar.",
    script: {
      intro:
        "“Desta vez nenhuma máquina esquentou. O problema está na rede. Vejam a central de segurança: as tentativas de acesso explodiram nos últimos minutos.”",
      questions: [
        "Como uma senha vazada pode parar uma fábrica?",
        "Por que trocar só as senhas não basta para parar um ataque?",
        "O que vem primeiro: produzir ou conter o ataque?",
      ],
      highlights: [
        "Fábrica conectada exige segurança digital",
        "Plano de resposta reduz pânico e erros",
        "Pessoas são parte da segurança (phishing)",
      ],
      techExplain:
        "Compare com a segurança de um prédio: portaria (firewall), crachá (autenticação), câmeras (monitoramento) e plano de evacuação (resposta a incidentes).",
      resultHow: "Mostre que B e C só tratam parte do problema: sem plano, o invasor continua ou a fábrica para sem necessidade. Destaque que segurança e produtividade caminham juntas.",
      summary:
        "Segurança digital é condição para a Indústria 4.0 funcionar: conectar sem proteger coloca toda a produção em risco.",
    },
    final:
      "O plano de resposta conteve o ataque com uma parada curta. Trocar só as senhas ou desligar tudo sem método deixaria o incidente maior do que precisava ser.",
    learnHeadline: "Conectar exige proteger. O plano de resposta conteve o ataque com uma parada curta e sem perda de dados.",
    lesson: "Conectar exige proteger. Incidentes pedem um plano, nunca improviso.",
    lessonTechs: ["Segurança digital", "Nuvem", "Integração"],
    defaultNote: "Fechar a apresentação com o ranking e o resumo das cinco simulações.",
  },
];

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

export function optionScore(index: number, letter: Letter): number {
  const p = getOption(index, letter).parts;
  return p.produtividade + p.custo + p.qualidade + p.seguranca;
}

/**
 * Tecnologias da página inicial (agregadas a partir dos cenários).
 * Os 8 temas fundamentais da atividade do SENAI têm `core: true`. "Integração de sistemas"
 * é um tema complementar (detalha a integração vertical na simulação 5), não um nono tema fundamental.
 */
export const HOME_TECHS: { name: string; desc: string; where: string; core?: boolean }[] = [
  { core: true, name: "Internet das Coisas (IoT)", desc: "Sensores conectados que medem e enviam dados das máquinas o tempo todo.", where: "Simulação 1" },
  { core: true, name: "Computação em nuvem", desc: "Dados e sistemas acessíveis de qualquer lugar, com histórico e backups.", where: "Simulações 1, 2 e 5" },
  { core: true, name: "Big Data e análise de dados", desc: "Encontrar padrões em grandes volumes de dados para prever problemas.", where: "Simulações 1, 2 e 3" },
  { core: true, name: "Integração vertical", desc: "Estoque, compras, produção e gestão trabalhando com os mesmos dados.", where: "Simulação 2" },
  { core: true, name: "Robótica avançada", desc: "Robôs com sensores e visão, precisos e adaptáveis.", where: "Simulação 3" },
  { core: true, name: "Manufatura digital", desc: "Modelos digitais, simulação e gêmeo digital da produção.", where: "Simulações 3 e 4" },
  { core: true, name: "Manufatura aditiva", desc: "Impressão 3D de peças a partir de modelos digitais.", where: "Simulação 4" },
  { core: true, name: "Segurança digital", desc: "Proteção de redes, sistemas e dados industriais contra ataques.", where: "Simulação 5" },
  { name: "Integração de sistemas", desc: "Sistemas que trocam dados com regras de acesso bem definidas.", where: "Simulação 5 · complementa a integração vertical" },
];
