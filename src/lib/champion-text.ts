export function championText(champions: readonly { name: string }[]): string {
  if (champions.length === 0) return "";
  if (champions.length >= 3) return `${champions.length} equipes empatadas na liderança!`;
  return `${champions.map((c) => c.name).join(" e ")}${champions.length > 1 ? " (empate)" : ""}!`;
}
