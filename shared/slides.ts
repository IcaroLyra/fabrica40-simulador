/**
 * Metadados dos 13 slides teóricos ("Tecnologias Habilitadoras da Indústria 4.0").
 * Compartilhados entre o telão, a Central do apresentador, o controle remoto e /slides.
 */

export interface SlideMeta {
  index: number;
  num: string;
  badge: string;
  title: string;
  subtitle: string;
  theme: "dark" | "light";
}

export const SLIDES: readonly SlideMeta[] = [
  {
    index: 0,
    num: "01",
    badge: "CAPA",
    title: "Tecnologias Habilitadoras da Indústria 4.0",
    subtitle: "SENAI · Eletromecânica · AIT-ELM-02",
    theme: "dark",
  },
  {
    index: 1,
    num: "02",
    badge: "INTRODUÇÃO",
    title: "O que é Indústria 4.0",
    subtitle: "Fábrica conectada e dados da CNI (48% → 69%)",
    theme: "light",
  },
  {
    index: 2,
    num: "03",
    badge: "LISTA DE TECNOLOGIAS",
    title: "As 8 habilitadoras",
    subtitle: "Visão geral das 8 tecnologias e para que servem",
    theme: "light",
  },
  {
    index: 3,
    num: "04",
    badge: "ITEM 01/08",
    title: "Computação em nuvem",
    subtitle: "Guardar e processar dados pela internet",
    theme: "light",
  },
  {
    index: 4,
    num: "05",
    badge: "ITEM 02/08",
    title: "Internet das Coisas (IoT)",
    subtitle: "Motor → Sensor de vibração → Rede → Sistema → Alerta",
    theme: "light",
  },
  {
    index: 5,
    num: "06",
    badge: "ITEM 03/08",
    title: "Big Data",
    subtitle: "Volume, Velocidade e Variedade na fábrica",
    theme: "dark",
  },
  {
    index: 6,
    num: "07",
    badge: "ITEM 04/08",
    title: "Segurança digital",
    subtitle: "Proteção de redes, acessos, backups e pessoas",
    theme: "light",
  },
  {
    index: 7,
    num: "08",
    badge: "ITEM 05/08",
    title: "Manufatura digital",
    subtitle: "Gêmeo digital, comissionamento virtual e RA",
    theme: "light",
  },
  {
    index: 8,
    num: "09",
    badge: "ITEM 06/08",
    title: "Manufatura aditiva",
    subtitle: "Subtrativa vs. Aditiva (impressão 3D)",
    theme: "light",
  },
  {
    index: 9,
    num: "10",
    badge: "ITEM 07/08",
    title: "Verticalização integrada",
    subtitle: "Do CLP e sensores até SCADA, MES e ERP",
    theme: "light",
  },
  {
    index: 10,
    num: "11",
    badge: "ITEM 08/08",
    title: "Robótica avançada",
    subtitle: "Cobot, AGV, Manipulador e Drone",
    theme: "light",
  },
  {
    index: 11,
    num: "12",
    badge: "CONCLUSÃO",
    title: "Uma depende da outra",
    subtitle: "O caminho completo de um dado na fábrica",
    theme: "dark",
  },
  {
    index: 12,
    num: "13",
    badge: "REFERÊNCIAS",
    title: "Fontes",
    subtitle: "SENAI, CNI, Correio Braziliense e referências",
    theme: "light",
  },
] as const;

export const SLIDE_COUNT = SLIDES.length;

export function getSlideMeta(index: number): SlideMeta {
  return SLIDES[Math.max(0, Math.min(SLIDE_COUNT - 1, index))] ?? SLIDES[0]!;
}
