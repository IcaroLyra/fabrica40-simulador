/**
 * Metadados dos 14 slides teóricos ("Tecnologias Habilitadoras da Indústria 4.0").
 * Compartilhados entre o telão, a Central do apresentador, o controle remoto e /slides.
 */

export interface SlideMeta {
  index: number;
  num: string;
  badge: string;
  title: string;
  subtitle: string;
  speakerNote: string;
  theme: "dark" | "light";
}

export const SLIDES: readonly SlideMeta[] = [
  {
    index: 0,
    num: "01",
    badge: "ENTRADA",
    title: "Entre na sala",
    subtitle: "QR Code e código para as equipes entrarem",
    speakerNote: "Deixe este slide no telão enquanto as equipes entram pelo QR Code. Quando todas estiverem conectadas, avance para a capa.",
    theme: "dark",
  },
  {
    index: 1,
    num: "02",
    badge: "CAPA",
    title: "Tecnologias Habilitadoras da Indústria 4.0",
    subtitle: "SENAI · Eletromecânica · AIT-ELM-02",
    speakerNote: "Apresente o grupo e diga que, depois dos exemplos, a turma vai tomar decisões numa fábrica simulada.",
    theme: "dark",
  },
  {
    index: 2,
    num: "03",
    badge: "INTRODUÇÃO",
    title: "O que é Indústria 4.0",
    subtitle: "Fábrica conectada e dados da CNI (48% → 69%)",
    speakerNote: "Explique que máquinas, sistemas e pessoas compartilham dados. Aponte os 48% em 2016 e os 69% em 2021. A lista da pesquisa passou de 10 para 18 tecnologias.",
    theme: "light",
  },
  {
    index: 3,
    num: "04",
    badge: "VISÃO GERAL",
    title: "Oito tecnologias da apresentação",
    subtitle: "Para que serve cada tecnologia abordada",
    speakerNote: "Mostre as oito tecnologias que serão abordadas. Destaque um exemplo, como o sensor de um motor que envia dados para a equipe de manutenção.",
    theme: "light",
  },
  {
    index: 4,
    num: "05",
    badge: "ITEM 01/08",
    title: "Computação em nuvem",
    subtitle: "Armazenar e processar dados sob demanda pela rede",
    speakerNote: "Use o exemplo do relatório de produção que pode ser consultado de outro local. A nuvem oferece armazenamento e processamento conforme a necessidade.",
    theme: "light",
  },
  {
    index: 5,
    num: "06",
    badge: "ITEM 02/08",
    title: "Internet das Coisas (IoT)",
    subtitle: "Motor → Sensor de vibração → Rede → Sistema → Alerta",
    speakerNote: "Siga as setas. O sensor mede a vibração, a rede envia as leituras e o sistema avisa quando identifica uma tendência que merece investigação.",
    theme: "light",
  },
  {
    index: 6,
    num: "07",
    badge: "ITEM 03/08",
    title: "Big Data",
    subtitle: "Volume, Velocidade e Variedade na fábrica",
    speakerNote: "Use o mesmo motor para os três Vs. Volume é a quantidade de leituras, velocidade é a frequência e variedade são os diferentes tipos de dados.",
    theme: "dark",
  },
  {
    index: 7,
    num: "08",
    badge: "ITEM 04/08",
    title: "Segurança digital",
    subtitle: "Proteção de redes, acessos, backups e pessoas",
    speakerNote: "Explique por que a rede da fábrica tem acesso restrito. Cite a separação das redes, o controle de acesso, o teste de restauração dos backups e o treinamento da equipe.",
    theme: "light",
  },
  {
    index: 8,
    num: "09",
    badge: "ITEM 05/08",
    title: "Manufatura digital",
    subtitle: "Gêmeo digital, comissionamento virtual e RA",
    speakerNote: "Mostre que é possível testar mudanças em uma simulação. O gêmeo digital acompanha o equipamento real usando dados. A realidade aumentada pode orientar uma tarefa de manutenção.",
    theme: "light",
  },
  {
    index: 9,
    num: "10",
    badge: "ITEM 06/08",
    title: "Manufatura aditiva",
    subtitle: "Subtrativa vs. Aditiva (impressão 3D)",
    speakerNote: "Compare a usinagem, que retira material, com a impressão 3D, que acrescenta camadas. Uma peça de reposição só entra em uso após verificar os requisitos da aplicação.",
    theme: "light",
  },
  {
    index: 10,
    num: "11",
    badge: "ITEM 07/08",
    title: "Integração vertical",
    subtitle: "Do CLP e sensores até SCADA, MES e ERP",
    speakerNote: "Conte o caminho do pedido. O ERP registra, o MES acompanha a ordem, o SCADA mostra leituras e o CLP comanda a máquina com dados dos sensores.",
    theme: "light",
  },
  {
    index: 11,
    num: "12",
    badge: "ITEM 08/08",
    title: "Robótica avançada",
    subtitle: "Cobot, AGV, Manipulador e Drone",
    speakerNote: "Dê um exemplo de cada tipo. O AGV segue uma rota guiada, e trabalhar perto de um cobot depende das proteções definidas na avaliação de riscos.",
    theme: "light",
  },
  {
    index: 12,
    num: "13",
    badge: "CONCLUSÃO",
    title: "Tecnologias trabalhando juntas",
    subtitle: "Da medição da vibração ao planejamento da manutenção",
    speakerNote: "Retome o exemplo do motor. O sensor mede, a rede envia, o histórico permite analisar a tendência e a equipe decide quando intervir.",
    theme: "dark",
  },
  {
    index: 13,
    num: "14",
    badge: "REFERÊNCIAS",
    title: "Fontes",
    subtitle: "Sondagem original da CNI, entrevista e reportagens",
    speakerNote: "Mostre onde conferir o gráfico na sondagem original da CNI. As referências técnicas também aparecem no rodapé dos slides sobre cada tecnologia.",
    theme: "light",
  },
] as const;

export const SLIDE_COUNT = SLIDES.length;

export function getSlideMeta(index: number): SlideMeta {
  return SLIDES[Math.max(0, Math.min(SLIDE_COUNT - 1, index))] ?? SLIDES[0]!;
}
