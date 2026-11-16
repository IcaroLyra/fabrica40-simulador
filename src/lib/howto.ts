/** Conteúdo da tela "Como jogar" (lobby), compartilhado entre o telão e o celular da equipe. */
export const GAME_STEPS = [
  ["Observe o alerta", "Quando a fábrica pausar, veja no telão o que mudou nos indicadores."],
  ["Discuta e confirme o voto", "Cada equipe confirma um voto pelo celular. O último voto encerra a votação."],
  ["Compare os resultados", "Na revelação, cada equipe vê o efeito da sua escolha e os pontos da rodada."],
] as const;

export const INTRO_SCORE_EXAMPLE = [
  { label: "Produtividade", desc: "Manter ou recuperar a produção", points: 18 },
  { label: "Custo", desc: "Controlar gastos e desperdício", points: 20 },
  { label: "Qualidade", desc: "Evitar defeitos nas entregas", points: 22 },
  { label: "Segurança", desc: "Reduzir riscos da operação", points: 24 },
] as const;
