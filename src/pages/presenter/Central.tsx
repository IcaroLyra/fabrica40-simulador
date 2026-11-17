/** Central do apresentador durante a apresentação: cabeçalho, cenários, abas e controles. */
import { useEffect, useMemo, useState } from "react";
import { getScenario, SCENARIOS } from "../../../shared/scenarios";
import { getSlideMeta, SLIDE_COUNT, SLIDES } from "../../../shared/slides";
import type { PresenterView } from "../../../shared/views";
import { SlideThumbnail } from "../../components/SlideView";
import { ConnectionBadge, Logo } from "../../components/ui";
import type { PresenterController } from "../../lib/controller";
import { stepPresenter, useStepInput } from "../../lib/advance";
import { hexA } from "../../lib/format";
import { stageInfo } from "../../lib/phases";
import { snapshot, useNow } from "../../lib/sim";
import { FollowPairing, type Links, type Run, openWindow, PrivateBadge, RemotePairing } from "./common";
import { ControlBar } from "./ControlBar";
import { TeamsPanel, MiniMonitor, Notes } from "./SidePanels";
import { TabOverview, TabProblem, TabTech, TabOptions, TabScript, TabResults, SessionSummary } from "./Tabs";

// ───────────────────────────── Central do apresentador ─────────────────────────────

const TABS = [
  ["visao", "Visão geral"],
  ["problema", "Explicação do problema"],
  ["tecnologias", "Tecnologias"],
  ["alternativas", "Análise das alternativas"],
  ["roteiro", "Roteiro"],
  ["resultados", "Resultados"],
] as const;

type TabId = (typeof TABS)[number][0];

export function Central({ ctrl, v, run, links }: { ctrl: PresenterController; v: PresenterView; run: Run; links: Links }) {
  const [tab, setTab] = useState<TabId>("visao");
  const [slidesOpen, setSlidesOpen] = useState(false);
  const sc = getScenario(v.scenario);
  const remaining = SCENARIOS.map((_, i) => i).filter((i) => !v.completed.includes(i) && i !== v.scenario);
  const last = remaining.length === 0;
  const manual = v.sim.manualPause;
  const stg = stageInfo(v.phase, manual, last);
  const rehearsal = ctrl.kind === "rehearsal";
  const teamName = useMemo(() => Object.fromEntries(v.teams.map((t) => [t.id, t.name])), [v.teams]);

  // muda para a aba Resultados quando a votação é encerrada
  useEffect(() => {
    if (v.phase === "VOTING_CLOSED") setTab("resultados");
    if (v.phase === "READY") setTab("visao");
  }, [v.phase, v.scenario]);

  const animated = v.sim.startedAt != null;
  const now = useNow(ctrl.offset, animated, 6);
  const snap = snapshot(v, now);

  const isSessionDone = v.phase === "SESSION_COMPLETED";

  useEffect(() => {
    if (!slidesOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setSlidesOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [slidesOpen]);

  const ph = v.phase;

  // Seta / botao lateral do mouse: proxima acao recomendada (ou passa o slide, se ha slide no telao).
  // Sem clique em qualquer lugar: na Central um clique solto poderia revelar votos ou fechar a rodada.
  useStepInput((dir) => stepPresenter(dir, v, run, ctrl.offset), !slidesOpen, false);
  const activeSlide = v.slide;
  const activeSlideMeta = activeSlide != null ? getSlideMeta(activeSlide) : null;

  return (
    <div className="flex min-h-screen flex-col gap-3 bg-bg p-3 text-ink xl:h-screen 2xl:p-4">
      <header className="flex min-h-[60px] shrink-0 flex-wrap items-center gap-x-[18px] gap-y-2 rounded-xl border border-line bg-panel px-[18px] py-2">
        <Logo size={34} />
        <div>
          <div className="disp text-lg font-bold">Central do apresentador</div>
          <div className="text-xs text-muted">Fábrica 4.0 · {v.className || "Planta Alfa"}</div>
        </div>
        <PrivateBadge />
        {rehearsal && <span className="rounded-md bg-warn px-3 py-1.5 text-[13px] font-semibold text-[#1A1405]">Modo ensaio · dados e equipes simulados</span>}
        <div className="grow" />
        <div className="flex flex-wrap items-center gap-6">
          {!rehearsal && (
            <div>
              <div className="text-[11px] uppercase tracking-[.08em] text-muted">Sala</div>
              <div className="mono text-base font-bold tracking-[.1em]">{v.code}</div>
            </div>
          )}
          <div>
            <div className="text-[11px] uppercase tracking-[.08em] text-muted">Equipes</div>
            <div className="text-[15px] font-semibold">
              <span className="text-ok">●</span> {v.teams.filter((t) => t.online).length} conectadas
            </div>
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-[.08em] text-muted">Telão (2ª tela)</div>
            <div className="text-[15px] font-semibold text-[#93C5FD]">{stg.screenTitle}</div>
          </div>
          {!rehearsal && <ConnectionBadge status={ctrl.status} latency={ctrl.latency} />}
        </div>
        <nav className="flex flex-wrap gap-2" aria-label="Outras telas">
          <button
            className="rounded-lg border px-3 py-2 text-[13px] font-medium hover:border-info"
            style={{
              borderColor: activeSlide != null ? "#F2BF00" : "#26354F",
              background: activeSlide != null ? "rgba(242,191,0,.14)" : "transparent",
              color: activeSlide != null ? "#FDE68A" : "#CBD5E1",
            }}
            onClick={() => setSlidesOpen(true)}
          >
            {activeSlideMeta ? `Slides (${activeSlideMeta.num}/${SLIDE_COUNT})` : `Slides (${SLIDE_COUNT})`}
          </button>
          <button className="rounded-lg border border-line-3 bg-transparent px-3 py-2 text-[13px] font-medium text-ink-2 hover:border-info" onClick={() => openWindow(links.screen)}>
            Abrir telão ↗
          </button>
          <RemotePairing links={links} code={v.code} />
          <FollowPairing links={links} followKey={v.followKey} />
        </nav>
      </header>

      {activeSlideMeta && (
        <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#B45309] bg-[#1A1405] px-4 py-2.5 text-sm text-[#FCD34D]">
          <span>
            <b>Telão exibindo Slide {activeSlideMeta.num}/{SLIDE_COUNT}:</b> {activeSlideMeta.title}
          </span>
          <div className="flex items-center gap-2">
            <button onClick={() => setSlidesOpen(true)} className="rounded-lg border border-[#92400E] bg-panel px-3 py-1 text-xs font-semibold text-ink">
              Trocar slide
            </button>
            <button onClick={() => void run({ type: "setSlide", slide: null })} className="rounded-lg border-none bg-ok px-3 py-1 text-xs font-bold text-[#052E16]">
              Voltar telão para o simulador
            </button>
          </div>
        </div>
      )}

      <div className="flex min-h-0 grow flex-col gap-3 xl:flex-row">
        {/* ── coluna esquerda ── */}
        <aside className="flex shrink-0 flex-col gap-3 xl:w-[290px]">
          <nav aria-label="Cenários" className="flex flex-col gap-1.5 rounded-xl border border-line bg-panel p-3.5">
            <div className="px-1 pb-1.5 text-[11px] uppercase tracking-[.08em] text-muted">Simulações</div>
            {SCENARIOS.map((x, i) => {
              const cur = i === v.scenario && !isSessionDone;
              const done = v.completed.includes(i);
              const canPick = !cur && !isSessionDone && ph !== "VOTING_OPEN";
              return (
                <button
                  key={x.id}
                  aria-current={cur ? "step" : undefined}
                  disabled={!canPick && !cur}
                  onClick={() => {
                    if (!canPick) return;
                    if (ph !== "READY" && ph !== "SCENARIO_COMPLETED" && !confirm(`Trocar para a simulação ${i + 1}? A rodada atual será interrompida.`)) return;
                    void run({ type: "selectScenario", scenario: i });
                  }}
                  className="flex min-h-11 items-center gap-2.5 rounded-[10px] border px-2.5 py-1 text-left text-ink disabled:opacity-60 2xl:min-h-14 2xl:py-2"
                  style={{ background: cur ? "#1C2B4A" : "transparent", borderColor: cur ? "#3B82F6" : "transparent" }}
                >
                  <span
                    className="mono flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[13px] font-bold"
                    style={{ background: done ? "#14532D" : cur ? "#3B82F6" : "#0B1120", color: done ? "#86EFAC" : cur ? "#fff" : "#94A3B8" }}
                  >
                    {done ? "✓" : i + 1}
                  </span>
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="text-sm font-semibold">{x.short}</span>
                    <span className="text-[11px]" style={{ color: cur ? stg.color : done ? "#4ADE80" : "#64748B" }}>
                      {cur ? stg.label : done ? "Concluída" : "Pendente"}
                    </span>
                  </span>
                </button>
              );
            })}
          </nav>
          <TeamsPanel ctrl={ctrl} v={v} run={run} />
        </aside>

        {/* ── conteúdo central ── */}
        <main className="flex min-h-[520px] min-w-0 grow flex-col overflow-hidden rounded-xl border border-line bg-panel">
          {isSessionDone ? (
            <SessionSummary v={v} run={run} />
          ) : (
            <>
              <div className="flex flex-col gap-3 border-b border-line px-[22px] pt-4">
                <div className="flex flex-wrap items-center gap-3.5">
                  <span className="text-xs uppercase tracking-[.08em] text-muted">Simulação {v.scenario + 1} de 5</span>
                  <span
                    className="flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-bold uppercase tracking-[.04em]"
                    style={{ background: hexA(stg.color, 0.12), color: stg.color, borderColor: stg.color }}
                  >
                    <span className={["RUNNING", "WARNING", "CRITICAL_PAUSED", "VOTING_OPEN"].includes(ph) ? "blink" : ""} style={{ width: 7, height: 7, borderRadius: "50%", background: stg.color }} />
                    {stg.label}
                  </span>
                  <div className="grow" />
                  <span className="text-xs text-[#FCD34D]">Dados fictícios para fins educacionais</span>
                </div>
                <h1 className="disp m-0 text-[28px] font-bold tracking-[-0.01em]">{sc.name}</h1>
                <div role="tablist" aria-label="Conteúdo do cenário" className="flex gap-0.5 overflow-x-auto">
                  {TABS.map(([id, label], i) => (
                    <button
                      key={id}
                      role="tab"
                      aria-selected={tab === id}
                      onClick={() => setTab(id)}
                      className="flex h-[46px] shrink-0 items-center gap-2 border-x-0 border-b-[3px] border-t-0 bg-transparent px-4 text-sm font-semibold"
                      style={{ borderBottomColor: tab === id ? "#3B82F6" : "transparent", color: tab === id ? "#F8FAFC" : "#94A3B8" }}
                    >
                      <span className="mono text-[11px] text-dim">0{i + 1}</span>
                      {label}
                      {id === "resultados" && v.privateVotes && <span className="h-2 w-2 rounded-full bg-violet" aria-label="novos resultados" />}
                    </button>
                  ))}
                </div>
              </div>
              <div className="scroll min-h-0 grow overflow-y-auto px-[26px] py-[22px]" role="tabpanel">
                {tab === "visao" && <TabOverview v={v} stage={stg} />}
                {tab === "problema" && <TabProblem v={v} />}
                {tab === "tecnologias" && <TabTech v={v} />}
                {tab === "alternativas" && <TabOptions v={v} />}
                {tab === "roteiro" && <TabScript v={v} />}
                {tab === "resultados" && <TabResults v={v} run={run} teamName={teamName} />}
              </div>
            </>
          )}
        </main>

        {/* ── coluna direita ── */}
        <aside className="flex shrink-0 flex-col gap-3 xl:w-[380px]">
          <MiniMonitor v={v} snap={snap} run={run} />
          <section aria-label="O que o telão exibe agora" className="flex flex-col gap-2.5 rounded-xl border border-line bg-panel px-4 py-3.5">
            <span className="text-[11px] uppercase tracking-[.08em] text-muted">Telão agora</span>
            <div className="box-border flex aspect-[16/6] flex-col items-center justify-center gap-1.5 rounded-lg border border-line-3 bg-bg p-3 text-center">
              <span className="text-[10px] font-bold tracking-[.1em]" style={{ color: ph === "CRITICAL_PAUSED" ? "#F87171" : "#4ADE80" }}>
                ● AO VIVO NO PROJETOR
              </span>
              <span className="disp text-lg font-bold">{stg.screenTitle}</span>
              <span className="text-xs text-muted">{stg.screen}</span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-muted">
              <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
                <circle cx="6" cy="6" r="5" fill="none" stroke="#22C55E" strokeWidth="1.5" />
                <path d="M3.5 6l1.8 1.8L8.5 4.5" stroke="#22C55E" strokeWidth="1.5" fill="none" />
              </svg>
              Roteiro, anotações e recomendação nunca vão para o telão
            </div>
          </section>
          <Notes code={v.code} scenario={v.scenario} />
        </aside>
      </div>

      {!isSessionDone && <ControlBar v={v} run={run} snap={snap} last={last} remaining={remaining} />}

      {slidesOpen && (
        <div role="dialog" aria-modal="true" aria-label="Projetar slides no telão" className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(7,12,23,.86)] p-4" onClick={() => setSlidesOpen(false)}>
          <div className="flex max-h-[90vh] w-[min(920px,100%)] flex-col gap-4 rounded-2xl border border-line bg-panel p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="disp m-0 text-xl font-bold">Slides da apresentação (14 folhas)</h2>
                <p className="m-0 mt-0.5 text-xs text-muted">Clique em qualquer folha para exibir no telão durante a aula ou volte para o simulador.</p>
              </div>
              <div className="flex items-center gap-2">
                {activeSlide != null && (
                  <button
                    onClick={() => {
                      void run({ type: "setSlide", slide: null });
                      setSlidesOpen(false);
                    }}
                    className="min-h-10 rounded-lg border-none bg-ok px-4 text-xs font-bold text-[#052E16]"
                  >
                    Voltar telão para o simulador
                  </button>
                )}
                <button onClick={() => setSlidesOpen(false)} className="min-h-10 rounded-lg border border-line-3 bg-transparent px-4 text-xs font-semibold text-ink">
                  Fechar
                </button>
              </div>
            </div>
            <div className="scroll grid grid-cols-[repeat(auto-fill,minmax(210px,1fr))] gap-3 overflow-y-auto pr-1">
              {SLIDES.map((s) => {
                const cur = activeSlide === s.index;
                return (
                  <button
                    key={s.num}
                    onClick={() => void run({ type: "setSlide", slide: s.index })}
                    className="flex flex-col gap-2 rounded-xl border p-2 text-left text-ink hover:border-info"
                    style={{
                      background: cur ? "#172554" : "#0F182B",
                      borderColor: cur ? "#F2BF00" : "#26354F",
                    }}
                  >
                    <SlideThumbnail slide={s.index} width={196} />
                    <div className="flex items-center gap-1.5">
                      <span className="mono rounded bg-[#F2BF00] px-1.5 py-0.5 text-[10px] font-bold text-[#1D2632]">{s.num}</span>
                      <span className="truncate text-xs font-semibold">{s.title}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
