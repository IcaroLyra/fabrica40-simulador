/**
 * BUG-004 — Durante a revelação do ranking, nenhuma pontuação intermediária pode
 * aparecer como definitiva (auditoria: campeão com 108 enquanto o total era 318).
 */
import { describe, expect, it } from "vitest";
import { createRoomState, type RoomState } from "../../shared/room";
import { publicView } from "../../shared/views";
import { finalPlan, podiumRevealAt, podiumSlot, revealKey, scoreboardPlan, scoreboardSlot } from "../../src/lib/reveal";

/** Sala finalizada com as pontuações por rodada informadas (mesmo cálculo de totais/posições do servidor). */
function finishedRoom(points: Record<string, number[]>): RoomState {
  const s = createRoomState({ code: "F4-TEST", mode: "live", className: "", presenterHash: "h", now: 0 });
  const names = Object.keys(points);
  s.teams = names.map((n, i) => ({ id: n, name: n, initial: n[0]!, color: "#fff", tokenHash: `h${i}`, joinedAt: i, fake: false, reconnect: null }));
  for (let r = 0; r < 5; r++) {
    s.rounds[String(r)] = {
      scenario: r,
      votes: Object.fromEntries(names.map((n) => [n, (points[n]![r] ?? 0) > 0 ? "A" : null])),
      points: Object.fromEntries(names.map((n) => [n, points[n]![r] ?? 0])),
      majority: null,
    };
  }
  s.completed = [0, 1, 2, 3, 4];
  s.phase = "SESSION_COMPLETED";
  return s;
}

function framesFinal(teams: { pos: number; total: number; name: string }[]) {
  const plan = finalPlan();
  const frames: { el: number; slots: { name: string; pos: number; total: number; shown: boolean; points: number | null }[] }[] = [];
  for (let el = 0; el <= plan.total + 100; el += 25) frames.push({ el, slots: teams.map((t) => ({ ...t, ...podiumSlot(t, el, plan) })) });
  return frames;
}

describe("revelação do ranking final (BUG-004)", () => {
  it("exemplo auditado: Alfa 318, Beta 215, Gama 181 — sem valores intermediários e classificação estável", () => {
    const v = publicView(finishedRoom({ Alfa: [90, 92, 48, 88, 0], Beta: [64, 22, 94, 30, 5], Gama: [18, 0, 15, 52, 96] }), new Set(), 0);
    const top = v.teams.slice(0, 3);
    expect(top.map((t) => [t.name, t.total, t.pos])).toEqual([
      ["Alfa", 318, 1],
      ["Beta", 215, 2],
      ["Gama", 181, 3],
    ]);
    const plan = finalPlan();
    for (const f of framesFinal(top)) {
      for (const s of f.slots) {
        // nunca mostra um número diferente do total final do servidor
        if (s.shown) expect(s.points).toBe(s.total);
        else expect(s.points).toBeNull();
      }
      // ordem de revelação: 3º antes do 2º antes do 1º (campeão por último)
      const shown = f.slots.filter((s) => s.shown).map((s) => s.pos);
      if (shown.includes(1)) expect(shown).toEqual(expect.arrayContaining([2, 3]));
      if (shown.includes(2)) expect(shown).toContain(3);
      // entre as equipes visíveis, quem está acima nunca exibe menos pontos
      const vis = f.slots.filter((s) => s.shown).sort((a, b) => a.pos - b.pos);
      for (let i = 1; i < vis.length; i++) expect(vis[i - 1]!.points!).toBeGreaterThanOrEqual(vis[i]!.points!);
    }
    expect(podiumRevealAt(3)).toBeLessThan(podiumRevealAt(2));
    expect(podiumRevealAt(2)).toBeLessThan(podiumRevealAt(1));
    // ao final, todas visíveis com os totais do servidor
    expect(top.map((t) => podiumSlot(t, plan.total).points)).toEqual([318, 215, 181]);
  });

  it("empate no 1º lugar: os campeões aparecem juntos, só no momento do campeão", () => {
    const v = publicView(finishedRoom({ Alfa: [90, 90, 0, 0, 0], Beta: [90, 90, 0, 0, 0], Gama: [10, 0, 0, 0, 0] }), new Set(), 0);
    const top = v.teams.slice(0, 3);
    expect(top.map((t) => t.pos)).toEqual([1, 1, 3]);
    expect(top[0]!.tied && top[1]!.tied).toBe(true);
    const plan = finalPlan();
    for (const f of framesFinal(top)) {
      const champs = f.slots.filter((s) => s.pos === 1);
      expect(new Set(champs.map((c) => c.shown)).size).toBe(1); // ambos ocultos ou ambos visíveis
      if (champs[0]!.shown) expect(f.el).toBeGreaterThanOrEqual(plan.first);
    }
  });

  it("equipes com zero ponto e empate geral em zero", () => {
    const v = publicView(finishedRoom({ Alfa: [0, 0, 0, 0, 0], Beta: [0, 0, 0, 0, 0], Gama: [0, 0, 0, 0, 0] }), new Set(), 0);
    const top = v.teams.slice(0, 3);
    expect(top.every((t) => t.pos === 1 && t.total === 0 && t.tied)).toBe(true);
    for (const t of top) expect(podiumSlot(t, finalPlan().total)).toEqual({ shown: true, points: 0 });
    const v2 = publicView(finishedRoom({ Alfa: [50, 0, 0, 0, 0], Beta: [0, 0, 0, 0, 0], Gama: [0, 0, 0, 0, 0] }), new Set(), 0);
    expect(v2.teams.map((t) => [t.name, t.total, t.pos])).toEqual([
      ["Alfa", 50, 1],
      ["Beta", 0, 2],
      ["Gama", 0, 2],
    ]);
  });

  it("placar entre rodadas também mostra apenas totais consolidados, do último ao primeiro", () => {
    const teams = [
      { pos: 1, total: 182 },
      { pos: 2, total: 150 },
      { pos: 2, total: 150 },
      { pos: 4, total: 0 },
    ];
    const positions = [4, 2, 1];
    const plan = scoreboardPlan(positions.length);
    for (let el = 0; el <= plan.total; el += 25) {
      const slots = teams.map((t) => ({ ...t, ...scoreboardSlot(t, positions, el) }));
      for (const s of slots) if (s.shown) expect(s.points).toBe(s.total);
      if (slots[0]!.shown) expect(slots.every((s) => s.shown)).toBe(true);
      expect(slots[1]!.shown).toBe(slots[2]!.shown);
    }
  });
});

describe("revelação compartilhada entre telão e celular", () => {
  it("a chave é igual para as duas telas e muda quando a rodada é repetida (nova votação)", () => {
    const first = revealKey("F4-TEST", 1, 1000, "results");
    expect(revealKey("F4-TEST", 1, 1000, "results")).toBe(first);
    expect(revealKey("F4-TEST", 1, 2000, "results")).not.toBe(first);
    expect(revealKey("F4-TEST", 1, 1000, "placar")).not.toBe(first);
    expect(revealKey("F4-TEST", 2, 1000, "results")).not.toBe(first);
    expect(revealKey("F4-OUTRA", 1, 1000, "results")).not.toBe(first);
    expect(revealKey("F4-TEST", 1, null, "results")).toBe(revealKey("F4-TEST", 1, null, "results"));
  });

  it("com 7 a 12 posições distintas o líder só aparece depois de todos os outros, no mesmo instante para qualquer lista exibida", () => {
    for (let groups = 7; groups <= 12; groups++) {
      const positions = Array.from({ length: groups }, (_, i) => groups - i); // do último ao primeiro
      const plan = scoreboardPlan(groups);
      const leaderAt = plan.groupAt(groups - 1);
      for (let g = 0; g < groups - 1; g++) expect(plan.groupAt(g)).toBeLessThan(leaderAt);
      // o telão exibe só 6 linhas, mas a revelação do líder usa o mesmo plano completo
      const leader = { pos: 1, total: 100 };
      expect(scoreboardSlot(leader, positions, leaderAt - 1).shown).toBe(false);
      expect(scoreboardSlot(leader, positions, leaderAt).shown).toBe(true);
    }
  });
});
