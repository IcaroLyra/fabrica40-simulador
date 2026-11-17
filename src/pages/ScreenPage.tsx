/**
 * Telão da apresentação (somente leitura). Palco fixo 1920×1080 escalado para a tela,
 * com textos grandes para leitura à distância. Nunca recebe dados privados:
 * consome apenas a visão pública do servidor.
 */
import { useCallback, useMemo } from "react";
import { clockLabel, CRIT_T, history, metricsAfter, metricsAtPause, NO_DECISION } from "../../shared/engine";
import { getScenario, SCENARIOS } from "../../shared/scenarios";
import type { Letter } from "../../shared/types";
import type { PublicView } from "../../shared/views";
import { Confetti } from "../components/Confetti";
import { FactoryScene, targetSide } from "../components/FactoryScene";
import { SlideView } from "../components/SlideView";
import { CenterMessage, ConnectionBadge, FullscreenButton, JoinQr, Logo, ScaledStage, TrendChart } from "../components/ui";
import { aggregate, metricLevel } from "../lib/aggregate";
import { championText } from "../lib/champion-text";
import { useLivePresenter, useLiveRoom, useMirrorRoom } from "../lib/controller";
import type { ConnStatus } from "../lib/connection";
import { fmt, METRIC_META, metricText, RISK_COLOR, TONE } from "../lib/format";
import { GAME_STEPS, INTRO_SCORE_EXAMPLE } from "../lib/howto";
import { screenVotingFooter, statusChip } from "../lib/phases";
import { decisionsPlan, finalPlan, podiumSlot, revealKey, scoreboardPlan, scoreboardSlot, useElapsed } from "../lib/reveal";
import { displayHost, getPublicOrigin, joinUrl as buildJoinUrl } from "../lib/publicUrl";
import { snapshot, useNow, type SimSnapshot } from "../lib/sim";
import { stepPresenter, useStepInput } from "../lib/advance";
import { load, presenterKey } from "../lib/storage";
import type { Command } from "../../shared/room";
import type { Phase } from "../../shared/types";

export function LiveScreenPage({ code }: { code: string }) {
  const room = useLiveRoom<PublicView>(code, "screen");
  if (room.status === "not_found") return <CenterMessage title="Sala não encontrada">A sala {code} não existe ou expirou.</CenterMessage>;
  if (!room.view) return <CenterMessage title="Conectando o telão…">{<ConnectionBadge status={room.status} />}</CenterMessage>;
  const pub = getPublicOrigin();
  return (
    <>
      <Screen v={room.view} offset={room.offset} status={room.status} join={{ url: buildJoinUrl(pub.origin, code), host: displayHost(pub.origin), loopback: pub.loopback }} />
      {load(presenterKey(code)) && <ScreenStepControl code={code} />}
    </>
  );
}

/** Setas/mouse no telao controlam a apresentacao quando este navegador guarda a credencial do apresentador. */
function ScreenStepControl({ code }: { code: string }) {
  const ctrl = useLivePresenter(code);
  const { command, view, offset } = ctrl;
  const run = useCallback(
    async (cmd: Command, expect?: Phase) => (await command(cmd, expect)).ok,
    [command],
  );
  useStepInput((dir) => (view ? stepPresenter(dir, view, run, offset) : false));
  return null;
}

export function RehearsalScreenPage() {
  const { view, step } = useMirrorRoom();
  // Voltar sem slide no telão (ou no primeiro) não faz nada: devolve false para o menu do botão direito abrir.
  useStepInput((dir) => {
    if (!view || (dir === -1 && (view.slide == null || view.slide <= 0))) return false;
    step(dir);
  });
  if (!view)
    return (
      <CenterMessage title="Telão do ensaio">
        <p className="m-0 text-sm text-muted">Abra o modo ensaio em outra aba deste navegador. Este telão espelha a simulação local.</p>
        <a href="/ensaio">Abrir modo ensaio</a>
      </CenterMessage>
    );
  return <Screen v={view} offset={0} status="open" join={null} />;
}

const H = "text-[22px] font-bold tracking-[.12em]";

interface JoinInfo {
  url: string;
  host: string;
  loopback: boolean;
}

/** Exportado também para os testes de renderização do telão (tests/unit/screen-voting.test.ts). */
export function Screen({ v, offset, status, join, contained = false }: { v: PublicView; offset: number; status: ConnStatus; join: JoinInfo | null; contained?: boolean }) {
  const animated = v.sim.startedAt != null || v.phase === "VOTING_OPEN";
  const now = useNow(offset, animated, v.sim.startedAt != null ? 8 : 2);
  const snap = snapshot(v, now);
  const sc = getScenario(v.scenario);
  const chip = statusChip(v.phase, v.sim.manualPause, snap);
  const tone = TONE[chip.tone];
  const ph = v.phase;
  const factoryPhases = ["READY", "RUNNING", "WARNING", "RESUMING"];
  const headSub =
    ph === "LOBBY" ? "Simulador da fábrica inteligente" : ph === "SESSION_COMPLETED" ? "Encerramento da apresentação" : `Simulação ${v.scenario + 1} de 5 · ${sc.name}`;

  if (v.slide != null) {
    return (
      <ScaledStage width={1920} height={1080} contained={contained}>
        <div className="relative h-[1080px] w-[1920px] overflow-hidden">
          <SlideView slide={v.slide} join={join && v.mode === "live" ? { ...join, code: v.code } : null} />
          {status !== "open" && (
            <div className="absolute right-6 top-6 rounded-xl border border-line bg-panel/90 px-3.5 py-2 shadow-lg">
              <ConnectionBadge status={status} />
            </div>
          )}
          {!contained && (
            <div className="absolute bottom-3 right-3 opacity-0 transition-opacity focus-within:opacity-100 hover:opacity-100">
              <FullscreenButton />
            </div>
          )}
        </div>
      </ScaledStage>
    );
  }

  return (
    <ScaledStage width={1920} height={1080} contained={contained}>
      <div className="telao flex h-[1080px] w-[1920px] flex-col overflow-hidden bg-bg text-ink">
        <header className="flex h-[92px] shrink-0 items-center gap-6 border-b border-line-2 px-12">
          <Logo size={48} />
          <div>
            <div className="disp text-[28px] font-bold">Fábrica 4.0</div>
            <div className="text-[19px] text-muted">{headSub}</div>
          </div>
          <div className="grow" />
          <span className="flex items-center gap-2.5 rounded-full border-2 px-[18px] py-2.5 text-[20px] font-bold uppercase tracking-[.06em] transition-all" style={{ borderColor: tone.color, color: tone.color }}>
            {tone.glyph} {chip.label}
          </span>
          {ph !== "LOBBY" && v.mode === "live" && (
            <span className="text-[20px] text-muted">
              Sala <span className="mono font-bold tracking-[.12em] text-ink">{v.code}</span>
            </span>
          )}
          {v.mode === "rehearsal" && <span className="rounded-lg bg-warn px-3 py-2 text-[18px] font-bold text-[#1A1405]">MODO ENSAIO</span>}
          <span className="rounded-lg border border-dashed border-[#92400E] px-3 py-2 text-[18px] text-[#FCD34D]">Dados fictícios · fins educacionais</span>
          {status !== "open" && <ConnectionBadge status={status} />}
        </header>

        <main className="relative box-border min-h-0 grow px-10 py-7">
          {ph === "LOBBY" && <LobbyScreen v={v} join={join} />}
          {factoryPhases.includes(ph) && <FactoryScreen v={v} snap={snap} />}
          {ph === "CRITICAL_PAUSED" && <AlertScreen v={v} snap={snap} />}
          {(ph === "VOTING_OPEN" || ph === "VOTING_CLOSED") && <VotingScreen v={v} snap={snap} now={now} />}
          {ph === "RESULTS" && <DecisionsScreen v={v} />}
          {ph === "CONSEQUENCES" && <ConsequencesScreen v={v} />}
          {ph === "EXPLANATION" && <ExplanationScreen v={v} />}
          {ph === "SCENARIO_COMPLETED" && <Scoreboard v={v} />}
          {ph === "SESSION_COMPLETED" && <FinalRanking v={v} />}
        </main>
        {!contained && (
          <div className="absolute bottom-3 right-3 opacity-0 transition-opacity focus-within:opacity-100 hover:opacity-100">
            <FullscreenButton />
          </div>
        )}
      </div>
    </ScaledStage>
  );
}

function LobbyScreen({ v, join }: { v: PublicView; join: JoinInfo | null }) {
  const live = v.mode === "live";
  const exampleTotal = INTRO_SCORE_EXAMPLE.reduce((sum, item) => sum + item.points, 0);
  return (
    <div className="enter-up flex h-full flex-col gap-8">
      <div>
        <h1 className="disp m-0 text-[68px] font-bold leading-none">Como jogar</h1>
        <p className="m-0 mt-3 text-[27px] text-ink-2">Cada equipe administra uma fábrica virtual em {SCENARIOS.length} rodadas.</p>
      </div>
      <div className="grid min-h-0 grow grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)_420px] gap-6">
        <section className="rounded-2xl border border-line-3 bg-panel p-7">
          <h2 className="disp m-0 text-[34px] font-bold">Em cada rodada</h2>
          <ol className="m-0 mt-8 flex list-none flex-col gap-9 p-0">
            {GAME_STEPS.map(([title, desc], index) => (
              <li key={title} className="flex gap-5">
                <span className="mono flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#172554] text-[25px] font-bold text-[#93C5FD]" aria-hidden="true">{index + 1}</span>
                <div>
                  <h3 className="m-0 text-[27px] font-bold">{title}</h3>
                  <p className="m-0 mt-1 text-[23px] leading-[1.35] text-ink-2">{desc}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="flex flex-col rounded-2xl border border-[#26457A] bg-panel p-7">
          <h2 className="disp m-0 text-[34px] font-bold">Como funciona a pontuação</h2>
          <p className="m-0 mt-3 text-[23px] leading-snug text-ink-2">Cada escolha vale até <b className="text-ink">100 pontos</b>. São até 25 em cada critério.</p>
          <ul role="list" className="m-0 mt-5 list-none p-0">
            {INTRO_SCORE_EXAMPLE.map(({ label, desc, points }) => (
              <li key={label} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 border-b border-line-2 py-3">
                <div>
                  <span className="block text-[24px] font-bold">{label}</span>
                  <span className="text-[20px] text-muted">{desc}</span>
                </div>
                <span className="mono text-[24px] text-[#BFDBFE]">{points}/25</span>
              </li>
            ))}
          </ul>
          <div className="mt-5 flex items-center justify-between gap-4 rounded-xl border border-[#166534] bg-[#14532D]/30 px-5 py-4">
            <span className="text-[22px] text-ink-2">Total deste exemplo</span>
            <strong className="mono text-[30px] text-[#86EFAC]">{exampleTotal} pontos</strong>
          </div>
          <p className="m-0 mt-5 text-[22px] leading-snug text-ink-2">Vence quem somar mais pontos ao longo do jogo.</p>
        </section>

        <aside className="flex min-w-0 flex-col gap-4 rounded-2xl border border-line-3 bg-panel p-6">
          <h2 className="disp m-0 text-[32px] font-bold">{live ? "Entre na sala" : "Equipes do ensaio"}</h2>
          {live && (
            <div>
              <span className="text-[20px] text-muted">Código da sala</span>
              <div className="mono text-[48px] font-bold leading-tight tracking-[.12em]">{v.code}</div>
              {join && <div className="mono break-all text-[19px] text-ink-2">{join.host}</div>}
            </div>
          )}
          {live && v.showQr && join && (
            <div className={join.loopback ? "self-center" : "self-center rounded-2xl bg-ink p-4"}>
              <JoinQr url={join.url} loopback={join.loopback} size={270} label={`QR Code de acesso à sala ${v.code}`} />
            </div>
          )}
          {!live && <p className="m-0 text-[22px] leading-snug text-ink-2">Use o painel para registrar os votos das equipes simuladas.</p>}
          <div className="flex flex-col gap-2 border-t border-line-2 pt-3">
            <div className="flex justify-between text-[20px]">
              <span className="text-muted">{live ? "Equipes conectadas" : "Equipes simuladas"}</span>
              <span className="mono font-bold">{v.teams.filter((team) => team.online).length}</span>
            </div>
            {v.teams.length > 0 && (
              <ul role="list" className="m-0 grid list-none grid-cols-2 gap-x-3 gap-y-1.5 p-0">
                {v.teams.map((t) => (
                  <li key={t.id} className="pop flex min-w-0 items-center gap-2 text-[19px] font-semibold">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: t.online ? "#22C55E" : "#64748B" }} />
                    <span className="truncate">{t.name}</span>
                  </li>
                ))}
              </ul>
            )}
            {v.teams.length === 0 && <div className="text-[20px] text-dim">Aguardando equipes…</div>}
          </div>
        </aside>
      </div>
    </div>
  );
}

function Legend() {
  return (
    <span className="text-[18px] text-muted">
      <span className="text-ok">●</span> Normal&nbsp;&nbsp;&nbsp;<span className="text-warn">▲</span> Atenção&nbsp;&nbsp;&nbsp;<span className="text-crit">■</span> Crítico&nbsp;&nbsp;&nbsp;
      <span className="text-muted">○</span> Parado
    </span>
  );
}

function FactoryScreen({ v, snap }: { v: PublicView; snap: SimSnapshot }) {
  const sc = getScenario(v.scenario);
  const focus = sc.focus;
  const post = v.sim.stage === "post";
  const big = sc.alertMetrics.map((k) => {
    const val = snap.m[k];
    const lvl = snap.ready ? "ok" : metricLevel(v.scenario, k, val);
    const col = TONE[lvl].color;
    const meta = METRIC_META[k];
    const recent = history(v.scenario, k, snap.t, snap.ctx, 9);
    const delta = (recent[recent.length - 1] ?? val) - (recent[0] ?? val);
    const still = snap.ready || Math.abs(delta) < Math.pow(10, -meta.dec) * 3;
    const trend = still ? "→ estável" : delta > 0 ? "▲ subindo" : "▼ caindo";
    return { k, label: meta.label, val: fmt(val, meta.dec), unit: meta.unit, lvl, col, trend };
  });
  let what = { text: "Todas as máquinas operando normalmente.", color: "#F8FAFC", border: "#23314A" };
  if (v.phase === "READY") what = { text: "Fábrica pronta. A simulação começa em instantes.", color: "#F8FAFC", border: "#23314A" };
  else if (v.sim.manualPause) what = { text: "Simulação pausada pelo apresentador.", color: "#CBD5E1", border: "#475569" };
  else if (post) {
    const d = v.sim.decision;
    const o = d ? sc.options.find((x) => x.letter === d) : null;
    const round = v.history.find((h) => h.scenario === v.scenario);
    const anyVote = !!round && Object.values(round.picks).some((x) => x != null);
    what = o
      ? { text: `Fábrica principal: aplicando a decisão coletiva da turma, a mais votada (${d}): ${o.text}. Pontos e consequências seguem a escolha de cada equipe.`, color: TONE[o.status.tone].color, border: TONE[o.status.tone].color }
      : {
          text: anyVote
            ? "Fábrica principal: houve empate entre as alternativas mais votadas, então ela segue sem intervenção definida. Cada equipe pontua pela própria escolha."
            : "Fábrica principal: nenhuma equipe votou, então ela segue sem intervenção definida.",
          color: "#FBBF24",
          border: "#F59E0B",
        };
  } else if (snap.focusLevel !== "ok") what = { text: sc.prev, color: "#FBBF24", border: "#F59E0B" };
  else if (snap.sev > 0.15) what = { text: `${focus.short} começou a mudar em ${sc.equip}.`, color: "#F8FAFC", border: "#3B82F6" };

  const hist = history(v.scenario, focus.key, snap.t, snap.ctx);
  const chColor = TONE[snap.ready ? "info" : snap.focusLevel === "ok" ? "info" : snap.focusLevel].color;
  return (
    <div className="flex h-full gap-6">
      <section className="flex min-w-0 grow flex-col overflow-hidden rounded-[18px] border border-line bg-panel">
        <div className="flex h-14 shrink-0 items-center gap-[18px] border-b border-line px-6">
          <span className="text-[22px] font-bold">{post ? "Linha de produção · retomada" : "Linha de produção · ao vivo"}</span>
          <span className="mono text-[20px] text-muted">{clockLabel(snap.t)}</span>
          <div className="grow" />
          <Legend />
        </div>
        <div className="min-h-0 grow">
          <FactoryScene
            scenario={v.scenario}
            sev={snap.sev}
            t={snap.t}
            ctx={snap.ctx}
            states={snap.states}
            m={snap.m}
            running={snap.running}
            ready={snap.ready}
            height="100%"
            labelScale={1.35}
            showFrozen
          />
        </div>
      </section>
      <aside className="flex w-[500px] shrink-0 flex-col gap-[18px]">
        <div className="kpi rounded-[18px] border-2 bg-panel px-6 py-5" style={{ borderColor: what.border }}>
          <div className="text-[19px] font-bold tracking-[.08em] text-muted">O QUE ESTÁ ACONTECENDO?</div>
          <div className="mt-2 text-[28px] font-bold leading-[1.25]" style={{ color: what.color }} aria-live="polite">
            {what.text}
          </div>
        </div>
        {big.map((k) => (
          <div key={k.k} className="kpi rounded-[18px] border-2 bg-panel px-6 py-3.5" style={{ borderColor: k.lvl === "ok" ? "#23314A" : k.col }}>
            <div className="flex items-center justify-between">
              <span className="text-[20px] text-muted">
                {k.label} · {sc.equip}
              </span>
              <span className="text-[18px] font-bold tracking-[.06em]" style={{ color: k.col }}>
                {TONE[k.lvl].glyph} {TONE[k.lvl].label.toUpperCase()}
              </span>
            </div>
            <div className="flex items-baseline gap-2.5">
              <span className="mono text-[60px] font-bold tracking-[-0.03em]" style={{ color: k.lvl === "crit" ? "#FCA5A5" : "#F8FAFC" }}>
                {k.val}
              </span>
              <span className="text-[24px] text-muted">{k.unit}</span>
              <div className="grow" />
              <span className="mono text-[19px]" style={{ color: k.col }}>
                {k.trend}
              </span>
            </div>
          </div>
        ))}
        <div className="flex grow flex-col gap-1.5 rounded-[18px] border border-line bg-panel px-5 py-4">
          <div className="text-[18px] text-muted">{focus.label} · últimos 15 min</div>
          <TrendChart
            values={hist}
            min={focus.min}
            max={focus.max}
            width={460}
            height={130}
            color={chColor}
            strokeWidth={4}
            fontSize={15}
            label={`${focus.label} com faixas de atenção e limite crítico`}
            bands={{ warn: focus.warn, limit: focus.limit, up: focus.up, warnLabel: `${fmt(focus.warn)} ${focus.unit}`, limitLabel: `${fmt(focus.limit)} ${focus.unit}` }}
          />
        </div>
      </aside>
    </div>
  );
}

function AlertScreen({ v, snap }: { v: PublicView; snap: SimSnapshot }) {
  const sc = getScenario(v.scenario);
  const pause = metricsAtPause(v.scenario);
  const f = sc.focus;
  const hist = history(v.scenario, f.key, CRIT_T, NO_DECISION);
  const side = targetSide(v.scenario);
  const [k1, k2] = [sc.alertMetrics[0]!, sc.alertMetrics[1]!];
  const limitText = (k: typeof k1) =>
    k === f.key ? `limite crítico ${fmt(f.limit)} ${f.unit}` : `normal ${metricText(k, history(v.scenario, k, 0, NO_DECISION)[59]!)}`;
  return (
    <div className="flex h-full flex-col gap-5">
      <div role="alert" className="pop flex shrink-0 items-center gap-[26px] rounded-[20px] border-[3px] border-crit bg-[#1A1218] px-[30px] py-5">
        <svg width="68" height="68" viewBox="0 0 40 40" aria-hidden="true">
          <path d="M20 3 37 34H3z" fill="#EF4444" />
          <rect x="18.5" y="14" width="3" height="11" fill="#1A1218" />
          <rect x="18.5" y="28" width="3" height="3" fill="#1A1218" />
        </svg>
        <div className="grow">
          <div className="text-[20px] font-bold tracking-[.14em] text-[#FCA5A5]">1 · SITUAÇÃO CRÍTICA IDENTIFICADA</div>
          <div className="disp text-[52px] font-bold leading-[1.1]">{sc.screenCritTitle}</div>
        </div>
        <div className="text-right text-[22px] leading-[1.4] text-[#E2E8F0]">
          Simulação pausada
          <br />
          <span className="text-muted">aguardando análise e decisão</span>
        </div>
      </div>
      <div className={`flex min-h-0 grow gap-5 ${side === "left" ? "flex-row-reverse" : ""}`}>
        <section className="relative min-w-0 grow overflow-hidden rounded-[18px] border border-line bg-panel">
          <FactoryScene
            scenario={v.scenario}
            sev={snap.sev}
            t={snap.t}
            ctx={snap.ctx}
            states={snap.states}
            m={snap.m}
            running={false}
            ready={false}
            highlight
            height="100%"
            labelScale={1.35}
            showFrozen
          />
        </section>
        <aside className="flex w-[580px] shrink-0 flex-col gap-3">
          <div className="rounded-[18px] border-2 border-crit bg-panel px-6 py-[18px]">
            <div className="text-[19px] font-bold tracking-[.1em] text-[#FCA5A5]">2 · ONDE ACONTECEU</div>
            <div className="mt-1.5 flex items-baseline gap-3.5">
              <span className="mono text-[46px] font-bold">{sc.equip}</span>
              <span className="text-[24px] text-ink-2">{sc.equipName}</span>
            </div>
          </div>
          <div className="flex flex-col gap-3 rounded-[18px] border border-line bg-panel px-6 py-[18px]">
            <div className="text-[19px] font-bold tracking-[.1em] text-muted">3 · INDICADORES QUE MUDARAM</div>
            <div className="grid grid-cols-2 gap-3">
              {[k1, k2].map((k) => {
                const lvl = metricLevel(v.scenario, k, pause[k]);
                return (
                  <div key={k} className="rounded-xl bg-bg px-4 py-3">
                    <div className="text-[18px] text-muted">{METRIC_META[k].label}</div>
                    <div className="mono text-[44px] font-bold" style={{ color: lvl === "crit" ? "#F87171" : lvl === "warn" ? "#FBBF24" : "#F8FAFC" }}>
                      {fmt(pause[k], METRIC_META[k].dec)}
                    </div>
                    <div className="text-[18px] text-muted">{limitText(k)}</div>
                  </div>
                );
              })}
            </div>
            <TrendChart
              values={hist}
              min={f.min}
              max={f.max}
              width={530}
              height={90}
              color="#EF4444"
              strokeWidth={4}
              markIndex={59}
              label="Curva do indicador até o ponto da pausa"
              bands={{ warn: f.warn, limit: f.limit, up: f.up }}
            />
            <div className="mono flex justify-between text-[18px] text-dim">
              <span>
                {metricText(f.key, hist[0]!)} · {clockLabel(CRIT_T - 59, false)}
              </span>
              <span>
                {metricText(f.key, pause[f.key])} · {clockLabel(CRIT_T, false)}
              </span>
            </div>
          </div>
          <div className="flex grow flex-col justify-center gap-1.5 rounded-[18px] border-2 border-[#1E40AF] bg-[rgba(59,130,246,.1)] px-6 py-3.5">
            <div className="text-[19px] font-bold tracking-[.1em] text-[#93C5FD]">4 · DECISÃO QUE A TURMA PRECISA TOMAR</div>
            <div className="text-[28px] font-semibold leading-[1.3]">{sc.question}</div>
            <div className="text-[20px] text-muted">O apresentador vai explicar e liberar a votação nos celulares.</div>
          </div>
        </aside>
      </div>
    </div>
  );
}

function VotingScreen({ v, snap, now }: { v: PublicView; snap: SimSnapshot; now: number }) {
  const sc = getScenario(v.scenario);
  const open = v.phase === "VOTING_OPEN";
  const elapsed = v.votingOpenedAt ? Math.max(0, Math.floor((now - v.votingOpenedAt) / 1000)) : 0;
  const total = v.teams.length;
  const pct = total ? (v.votedCount / total) * 100 : 0;
  const side = targetSide(v.scenario);
  return (
    <div className="enter-up flex h-full gap-6">
      <div className="flex min-w-0 grow flex-col gap-6">
        <div className="flex items-end justify-between gap-10">
          <div>
            <div className={`${H} ${open ? "text-[#93C5FD]" : "text-[#C4B5FD]"}`}>{open ? "VOTE PELO CELULAR DA SUA EQUIPE" : "VOTAÇÃO ENCERRADA · AGUARDANDO REVELAÇÃO"}</div>
            <h1 className="disp m-0 mt-2 text-[48px] font-bold leading-[1.08]">{sc.question}</h1>
            <p className="m-0 mt-3 max-w-[900px] text-[22px] leading-[1.3] text-ink-2">{sc.phoneIntro}</p>
          </div>
          {open && (
            <div className="shrink-0 text-right">
              <div className="text-[18px] text-muted">Votação aberta há</div>
              <div className="mono text-[72px] font-bold">{`${String(Math.floor(elapsed / 60)).padStart(2, "0")}:${String(elapsed % 60).padStart(2, "0")}`}</div>
            </div>
          )}
        </div>
        <div className="flex flex-col gap-3.5">
          {sc.options.map((o) => (
            <div key={o.letter} className="flex items-center gap-[26px] rounded-[18px] border-2 border-line-3 bg-panel px-[30px] py-4">
              <span className="disp flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[#1E3A8A] text-[34px] font-bold text-[#BFDBFE]">{o.letter}</span>
              <span className="text-[32px] font-semibold">{o.text}</span>
            </div>
          ))}
        </div>
        <div className="mt-auto flex items-center gap-6">
          <span className="text-[26px] font-semibold">
            {v.votedCount} de {total} equipes já votaram
          </span>
          <div className="h-3.5 grow overflow-hidden rounded-lg bg-panel">
            <div className="bar h-3.5 bg-info" style={{ width: `${pct}%` }} />
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          {v.teams.map((t) => (
            <span key={t.id} className="rounded-full border px-4 py-1.5 text-[19px]" style={{ borderColor: t.voted ? "#4ADE80" : "#475569", color: t.voted ? "#4ADE80" : "#94A3B8" }}>
              {t.voted ? "✓" : "…"} {t.name}
            </span>
          ))}
          <span data-testid="voting-footer" className="ml-auto self-center text-[19px] text-muted">
            A fábrica segue congelada · {screenVotingFooter(v.phase)}
          </span>
        </div>
      </div>
      <aside className={`flex w-[520px] shrink-0 flex-col gap-3 ${side === "left" ? "order-first" : ""}`}>
        <div className="overflow-hidden rounded-[18px] border-2 border-crit bg-panel">
          <div className="px-5 py-3 text-[18px] font-bold tracking-[.08em] text-[#FCA5A5]">■ {sc.equip} · FÁBRICA CONGELADA</div>
          <FactoryScene scenario={v.scenario} sev={snap.sev} t={snap.t} ctx={snap.ctx} states={snap.states} m={snap.m} running={false} ready={false} highlight height={360} labelScale={1.3} />
        </div>
        {sc.alertMetrics.map((k) => {
          const lvl = metricLevel(v.scenario, k, snap.m[k]);
          return (
            <div key={k} className="flex items-center justify-between rounded-xl border bg-panel px-5 py-3" style={{ borderColor: lvl === "ok" ? "#23314A" : TONE[lvl].color }}>
              <span className="text-[20px] text-muted">{METRIC_META[k].label}</span>
              <span className="mono text-[34px] font-bold" style={{ color: TONE[lvl].color }}>
                {metricText(k, snap.m[k])}
              </span>
            </div>
          );
        })}
      </aside>
    </div>
  );
}

// Cor neutra para todas as letras: a revelação não deve indicar qual decisão foi a melhor.
const NEUTRAL = { bg: "#2E1065", ink: "#DDD6FE", border: "#7C3AED" };
const LETTER_REVEAL: Record<Letter, { bg: string; ink: string; border: string }> = { A: NEUTRAL, B: NEUTRAL, C: NEUTRAL, D: NEUTRAL };

function teamName(v: PublicView, id: string) {
  return v.teams.find((t) => t.id === id)?.name ?? "Equipe";
}

function DecisionsScreen({ v }: { v: PublicView }) {
  const sc = getScenario(v.scenario);
  const ds = v.decisions ?? [];
  const n = ds.length;
  const cols = n <= 3 ? 3 : n <= 4 ? 4 : n <= 8 ? 4 : 6;
  const compact = n > 4;
  const plan = decisionsPlan(n);
  const el = useElapsed(revealKey(v.code, v.scenario, v.votingOpenedAt, "results"), plan.total);
  const counting = el < plan.intro;
  const countNum = 3 - Math.floor(el / (plan.intro / 3));
  const flippedCount = ds.filter((_, i) => el >= plan.flipAt(i)).length;
  const nextIdx = flippedCount < n && !counting ? flippedCount : -1;
  const barsOn = el >= plan.barsAt;
  const allOut = flippedCount === n;
  return (
    <div className="relative flex h-full flex-col gap-7">
      <div className="flex items-center gap-4">
        <div className={`${H} text-[#C4B5FD]`}>{allOut ? "DECISÕES REVELADAS" : "REVELANDO AS DECISÕES…"}</div>
        {!allOut && <span className="blink h-3 w-3 rounded-full bg-violet" />}
        <div className="grow" />
        <span className="mono text-[22px] text-muted">
          {flippedCount}/{n}
        </span>
      </div>
      <div className="grid gap-6" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {ds.map((d, i) => {
          const o = d.letter ? sc.options.find((x) => x.letter === d.letter) : null;
          const flipped = el >= plan.flipAt(i);
          const pad = compact ? "gap-3 px-6 py-5" : "gap-[18px] px-8 py-[30px]";
          const letterBox = compact ? "h-16 w-16 text-[36px]" : "h-24 w-24 text-[56px]";
          const st = d.letter ? LETTER_REVEAL[d.letter] : { bg: "#1C2940", ink: "#94A3B8", border: "#33466A" };
          return (
            <div key={d.teamId} className={`flip pop ${i === nextIdx ? "suspense-shake" : ""}`} style={{ animationDelay: `${i * 0.1}s` }}>
              <div className={`flip-inner ${flipped ? "flipped" : ""}`}>
                <div className={`flip-face shimmer flex flex-col rounded-[20px] border-2 border-[#3B2F6B] ${pad}`}>
                  <div className={`${compact ? "text-[24px]" : "text-[30px]"} font-bold`}>{teamName(v, d.teamId)}</div>
                  <span className={`disp flex items-center justify-center rounded-[20px] border-2 border-dashed border-[#6D28D9] bg-[#1E1336] font-bold text-[#A78BFA] ${letterBox}`}>?</span>
                  <div className={`${compact ? "text-[20px]" : "text-[26px]"} leading-[1.3] text-muted`}>Decisão guardada a sete chaves…</div>
                </div>
                <div className={`flip-face flip-back flex flex-col rounded-[20px] border-2 bg-panel ${pad}`} style={{ borderColor: st.border, boxShadow: flipped ? `0 0 40px -8px ${st.border}` : "none" }}>
                  <div className={`${compact ? "text-[24px]" : "text-[30px]"} font-bold`}>{teamName(v, d.teamId)}</div>
                  <span className={`disp flex items-center justify-center rounded-[20px] font-bold ${letterBox}`} style={{ background: st.bg, color: st.ink }}>
                    {d.letter ?? "—"}
                  </span>
                  <div className={`${compact ? "text-[20px]" : "text-[28px]"} leading-[1.3]`}>{o ? o.text : "Sem voto registrado"}</div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <div className="reveal-fade mt-auto flex flex-col gap-3.5" style={{ opacity: barsOn ? 1 : 0.25 }}>
        {sc.options.map((o) => {
          const c = ds.filter((d) => d.letter === o.letter).length;
          return (
            <div key={o.letter} className="flex items-center gap-5 text-[26px]">
              <span className="w-10 font-bold">{o.letter}</span>
              <div className="h-[22px] grow overflow-hidden rounded-xl bg-panel">
                <div className="reveal-fill h-[22px] bg-[#8B5CF6]" style={{ width: barsOn && n ? `${(c / n) * 100}%` : "0%" }} />
              </div>
              <span className="mono w-[130px] text-right">{barsOn ? `${c} ${c === 1 ? "voto" : "votos"}` : "…"}</span>
            </div>
          );
        })}
      </div>
      {counting && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-6 bg-[rgba(11,17,32,.82)]">
          <div className="text-[30px] font-bold tracking-[.16em] text-[#C4B5FD]">O QUE CADA EQUIPE DECIDIU?</div>
          <div key={countNum} className="count-pop disp text-[260px] font-bold leading-none text-ink">
            {Math.max(1, countNum)}
          </div>
        </div>
      )}
    </div>
  );
}

/** Regra da fábrica principal (telão) × fábricas individuais — ver shared/room.ts (majorityOf). */
export const COLLECTIVE_RULE =
  "A fábrica principal demonstra a decisão coletiva da turma (a alternativa mais votada). Cada equipe recebe consequências e pontos conforme sua própria escolha.";

function CollectiveRuleNote() {
  return <p className="m-0 max-w-[860px] text-[20px] leading-[1.4] text-ink-2">{COLLECTIVE_RULE}</p>;
}

function ConsequencesScreen({ v }: { v: PublicView }) {
  const sc = getScenario(v.scenario);
  const pause = metricsAtPause(v.scenario);
  const rs = v.results ?? [];
  const n = rs.length;
  const compact = n > 3;
  const cols = n <= 3 ? 3 : n <= 4 ? 4 : n <= 6 ? 3 : 4;
  return (
    <div className="enter-up flex h-full flex-col gap-[22px]">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
        <div className={`${H} text-[#FCD34D]`}>CONSEQUÊNCIAS · CADA FÁBRICA REAGE À DECISÃO DA EQUIPE</div>
        <CollectiveRuleNote />
      </div>
      <div
        className="grid min-h-0 grow gap-6"
        // Com 1 ou 2 equipes, os cartões ocupam a largura de forma equilibrada (antes: 3 colunas fixas, sobrando espaço vazio).
        style={n > 0 && n < 3 ? { gridTemplateColumns: `repeat(${n}, minmax(0, 760px))`, justifyContent: "center" } : { gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
      >
        {rs.map((r) => {
          const o = r.letter ? sc.options.find((x) => x.letter === r.letter)! : null;
          const color = o ? TONE[o.status.tone].color : "#64748B";
          const afterM = r.letter ? metricsAfter(v.scenario, r.letter) : null;
          return (
            <div key={r.teamId} className={`flex flex-col rounded-[20px] border-2 bg-panel ${compact ? "gap-2.5 px-5 py-4" : "gap-[18px] px-7 py-[26px]"}`} style={{ borderColor: color }}>
              <div className="flex items-center justify-between">
                <span className={`${compact ? "text-[22px] leading-none" : "text-[30px]"} font-bold`}>{teamName(v, r.teamId)}</span>
                <span className="disp rounded-[10px] bg-bg px-3.5 py-1.5 text-[26px] font-bold">{r.letter ?? "—"}</span>
              </div>
              <div className={`${compact ? "text-[20px]" : "text-[26px]"} font-bold`} style={{ color }}>
                {o ? `${o.status.icon} ${o.status.label}` : "○ Sem decisão"}
              </div>
              {afterM &&
                !compact &&
                sc.outcomeMetrics.map((k) => (
                  <div key={k} className="rounded-[14px] bg-bg px-5 py-3.5">
                    <div className="text-[19px] text-muted">{METRIC_META[k].label}</div>
                    <div className="mono flex items-center gap-3.5 text-[36px] font-bold">
                      <span className="text-[#F87171]">{metricText(k, pause[k])}</span>
                      <span className="text-[26px] text-dim">→</span>
                      <span style={{ color }}>{metricText(k, afterM[k])}</span>
                    </div>
                  </div>
                ))}
              {afterM && compact && (
                <div className="mono text-[20px]">
                  {sc.outcomeMetrics.map((k) => (
                    <div key={k}>
                      <span className="text-muted">{METRIC_META[k].label}: </span>
                      <span className="text-[#F87171]">{metricText(k, pause[k])}</span> → <span style={{ color }}>{metricText(k, afterM[k])}</span>
                    </div>
                  ))}
                </div>
              )}
              <div className={`${compact ? "text-[19px]" : "text-[21px]"} leading-[1.4] text-ink-2`}>{o ? o.fx : "A equipe não votou nesta rodada."}</div>
              {o && !compact && (
                <div className="text-[18px] text-muted">
                  Parada: {o.downtime} · Custo: {o.costK >= 1000 ? `R$ ${fmt(o.costK / 1000, 1)} mi` : `R$ ${fmt(o.costK)} mil`}
                </div>
              )}
              <div className="mt-auto flex items-baseline justify-between border-t border-line-3 pt-3.5">
                <span className="text-[20px] text-muted">Pontos na rodada</span>
                <span className={`mono font-bold ${compact ? "text-[38px]" : "text-[54px]"}`} style={{ color }}>
                  +{r.points}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ExplanationScreen({ v }: { v: PublicView }) {
  const sc = getScenario(v.scenario);
  const cols = sc.tech.length;
  return (
    <div className="enter-up flex h-full flex-col gap-5">
      <div className={`${H} text-[#4ADE80]`}>O QUE APRENDEMOS NESTA RODADA</div>
      <h1 className="disp m-0 max-w-[1680px] text-[46px] font-bold leading-[1.12]">{sc.learnHeadline}</h1>
      <div className="grid gap-6" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {sc.tech.map((t) => (
          <div key={t.name} className="flex flex-col gap-3 rounded-[18px] border border-line-3 bg-panel px-7 py-[26px]">
            <div className="text-[19px] font-bold tracking-[.1em] text-[#93C5FD]">{t.role}</div>
            <div className="disp text-[34px] font-bold">{t.name}</div>
            <div className="text-[22px] leading-[1.4] text-ink-2">{t.screenText}</div>
          </div>
        ))}
      </div>
      <div>
        <div className="mb-3 text-[19px] font-bold tracking-[.1em] text-muted">COMPARAÇÃO DAS ALTERNATIVAS · {sc.focus.short.toUpperCase()} E CUSTO SIMULADO</div>
        <div className="grid grid-cols-4 gap-4">
          {sc.options.map((o) => {
            const after = metricsAfter(v.scenario, o.letter);
            const c = TONE[o.status.tone].color;
            const isRec = o.letter === sc.recommended;
            return (
              <div
                key={o.letter}
                className="relative flex flex-col gap-2.5 rounded-[14px] border-2 px-5 py-4"
                style={{ borderColor: isRec ? "#22C55E" : c, background: isRec ? "rgba(34,197,94,.10)" : "var(--color-panel)", boxShadow: isRec ? "0 0 0 3px rgba(34,197,94,.25)" : "none" }}
              >
                {isRec && <span className="absolute -top-3.5 right-4 rounded-md bg-[#22C55E] px-2.5 py-0.5 text-[16px] font-bold tracking-[.08em] text-[#052E16]">RECOMENDADA</span>}
                <div className="flex items-center gap-3">
                  <span className="disp flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-bg text-[24px] font-bold">{o.letter}</span>
                  <div className="text-[19px] font-bold leading-tight" style={{ color: c }}>
                    {o.status.icon} {o.status.label}
                  </div>
                </div>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="mono whitespace-nowrap text-[21px]">
                    {metricText(sc.focus.key, metricsAtPause(v.scenario)[sc.focus.key])} → <span style={{ color: c }}>{metricText(sc.focus.key, after[sc.focus.key])}</span>
                  </span>
                  <span className="mono whitespace-nowrap text-[19px] font-bold">{o.costK >= 1000 ? `R$ ${fmt(o.costK / 1000, 1)} mi` : `R$ ${fmt(o.costK)} mil`}</span>
                </div>
                <div className="text-[18px] leading-[1.3] text-ink-2">
                  <b className="text-ink">Se escolhesse {o.letter}:</b> {o.fx}
                </div>
                <div className="text-[18px] leading-[1.3] text-ink-2">
                  <b style={{ color: isRec ? "#4ADE80" : c }}>{isRec ? "Por que é a melhor:" : "Por que não:"}</b> {o.why}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function Scoreboard({ v }: { v: PublicView }) {
  const agg = useMemo(() => aggregate(v), [v]);
  const rounds = v.history.length;
  const list = v.teams;
  // Com mais de 6 equipes as linhas ficam compactas para caber todas no telão (até MAX_TEAMS).
  const compact = list.length > 6;
  const cols = compact ? "64px 300px minmax(0,1fr) 110px" : "110px 380px minmax(0,1fr) 180px";
  // grupos de posição (empates juntos), do último colocado ao primeiro. Usa TODAS as equipes, como o celular,
  // para que as duas telas revelem o líder no mesmo instante mesmo quando só 6 linhas cabem no telão.
  const positions = [...new Set(v.teams.map((t) => t.pos))].sort((a, b) => b - a);
  const plan = scoreboardPlan(positions.length);
  const el = useElapsed(revealKey(v.code, v.scenario, v.votingOpenedAt, "placar"), plan.total);
  const revealAt = (pos: number) => plan.groupAt(positions.indexOf(pos));
  const lastRound = v.history.find((h) => h.scenario === v.scenario);
  const leaderPos = positions[positions.length - 1] ?? 1;
  const suspense = positions.length > 1 && el >= plan.suspenseFrom && el < revealAt(leaderPos);
  return (
    <div className={`relative flex h-full flex-col ${compact ? "gap-4" : "gap-[30px]"}`}>
      <div className="flex items-end justify-between">
        <div>
          <div className={`${H} text-[#93C5FD]`}>
            PLACAR · APÓS {rounds} {rounds === 1 ? "RODADA" : "RODADAS"}
          </div>
          <h1 className={`disp m-0 font-bold ${compact ? "mt-1 text-[44px]" : "mt-2 text-[60px]"}`}>Ranking das fábricas</h1>
        </div>
        <div className={`max-w-[640px] text-right leading-[1.4] text-muted ${compact ? "text-[16px]" : "text-[21px]"}`}>
          Cada critério vale até 25 pontos por rodada. As barras mostram os pontos acumulados por critério, e o número à direita é a soma de todos eles.
        </div>
      </div>
      <div className={`flex flex-col ${compact ? "gap-1" : "gap-4"}`}>
        {list.map((t) => {
          const a = agg[t.id]!;
          const max = Math.max(1, a.rounds) * 25;
          const parts = [
            { label: "Produtividade", score: a.parts.produtividade, color: "#3B82F6" },
            { label: "Custo", score: a.parts.custo, color: "#A78BFA" },
            { label: "Qualidade", score: a.parts.qualidade, color: "#22C55E" },
            { label: "Segurança", score: a.parts.seguranca, color: "#F59E0B" },
          ];
          const at = revealAt(t.pos);
          const { shown, points } = scoreboardSlot(t, positions, el);
          const leader = t.pos === leaderPos;
          if (!shown) {
            return (
              <div
                key={t.id}
                className={`shimmer grid items-center gap-6 border-2 border-dashed ${compact ? "rounded-[12px] px-6 py-0.5" : "rounded-[20px] px-[30px] py-5"} ${leader && suspense ? "drumroll" : ""}`}
                style={{ gridTemplateColumns: cols, borderColor: leader && suspense ? "#FCD34D" : "#33466A", minHeight: compact ? 46 : 104 }}
              >
                <span className={`disp font-bold text-dim ${compact ? "text-[28px] leading-none" : "text-[62px]"}`}>?º</span>
                <span className={`font-bold text-dim ${compact ? "text-[22px] leading-none" : "text-[30px]"}`}>{leader && suspense ? "E na liderança…" : "Aguardando…"}</span>
                <span />
                <span className={`mono text-right font-bold text-dim ${compact ? "text-[28px] leading-none" : "text-[56px]"}`}>???</span>
              </div>
            );
          }
          // Total já consolidado pelo servidor (sem contagem intermediária); o ganho da rodada aparece no selo "+N".
          const pts = points ?? t.total;
          const gained = lastRound?.points[t.id] ?? 0;
          return (
            <div
              key={t.id}
              className={`slam relative grid items-center gap-6 border-2 bg-panel ${compact ? "rounded-[12px] px-6 py-0.5" : "rounded-[20px] px-[30px] py-5"} ${leader && el >= at ? "winner-glow" : ""}`}
              style={{ gridTemplateColumns: cols, borderColor: leader ? "#FCD34D" : "#26354F", minHeight: compact ? 46 : undefined }}
            >
              {gained > 0 && el < at + 2600 && (
                <span className={`mono absolute rounded-md bg-ok font-bold text-[#052E16] ${compact ? "right-3 -top-2 px-1.5 text-[14px]" : "right-[30px] -top-4 px-2.5 py-0.5 text-[20px]"}`}>+{gained}</span>
              )}
              <span className={`disp font-bold ${compact ? "text-[30px] leading-none" : "text-[62px]"}`} style={{ color: t.pos === 1 ? "#FCD34D" : "#CBD5E1" }}>
                {t.pos}º
              </span>
              <span className={`font-bold ${compact ? "truncate text-[24px] leading-snug" : "text-[36px]"}`}>
                {t.name}
                {t.tied && <span className={`rounded-md bg-[#172554] align-middle text-[#BFDBFE] ${compact ? "ml-2 px-1.5 py-0.5 text-[13px]" : "ml-3 px-2 py-1 text-[18px]"}`}>empate</span>}
              </span>
              <div className={`grid grid-cols-4 ${compact ? "gap-3" : "gap-3.5"}`}>
                {parts.map((p) => (
                  <div key={p.label}>
                    <div className={`flex items-baseline justify-between gap-x-2 text-muted ${compact ? "text-[13px] leading-none" : "flex-wrap text-[18px]"}`}>
                      <span>{p.label}</span>
                      <span className="mono text-ink-2">{p.score}/{max}</span>
                    </div>
                    <div className={`overflow-hidden rounded-md bg-bg ${compact ? "mt-0.5 h-1.5" : "mt-1.5 h-2.5"}`}>
                      <div className={`bar ${compact ? "h-1.5" : "h-2.5"}`} style={{ width: `${(p.score / max) * 100}%`, background: p.color }} />
                    </div>
                  </div>
                ))}
              </div>
              <span className={`mono text-right font-bold ${compact ? "text-[30px] leading-none" : "text-[56px]"}`} style={{ color: leader ? "#FCD34D" : "#F8FAFC" }}>
                {pts}
              </span>
            </div>
          );
        })}
      </div>
      {el < plan.intro && (
        <div className="absolute inset-x-0 bottom-6 flex justify-center">
          <span className="count-pop disp text-[44px] font-bold text-[#93C5FD]" style={{ animationDuration: "1.6s" }}>
            Quem está liderando?
          </span>
        </div>
      )}
    </div>
  );
}

const SERIES_COLORS = ["#60A5FA", "#A78BFA", "#34D399", "#F472B6", "#FBBF24", "#F87171"];

export function FinalRanking({ v }: { v: PublicView }) {
  const agg = useMemo(() => aggregate(v), [v]);
  // Com mais de 5 equipes a tabela fica compacta para listar todas (até 15).
  const denseTable = v.teams.length > 5;
  const cellPx = denseTable ? 22 : 36;
  const resultColumns = `minmax(0, 1fr) repeat(5, ${cellPx}px) 86px 122px 90px`;
  const top = v.teams.slice(0, 3);
  const podiumOrder = top.length === 3 ? [top[1]!, top[0]!, top[2]!] : top;
  const medal = (pos: number) => (pos === 1 ? { c: "#FCD34D", bg: "rgba(252,211,77,.22)" } : pos === 2 ? { c: "#CBD5E1", bg: "rgba(203,213,225,.18)" } : { c: "#FB923C", bg: "rgba(251,146,60,.18)" });
  const maxPts = Math.max(100, ...v.teams.map((t) => t.total));
  const rounds = v.history.map((r) => r.scenario);
  const W = 1000,
    Hh = 300;
  const x = (i: number) => 40 + (rounds.length <= 1 ? 0 : (i / (rounds.length - 1)) * (W - 70));
  const y = (p: number) => 290 - (p / maxPts) * 270;
  const series = v.teams.slice(0, 6).map((t, i) => ({ t, color: SERIES_COLORS[i]!, pts: agg[t.id]!.series }));
  const cellStyle = (scn: number, l: Letter | null) => {
    if (!l) return { bg: "#1C2940", ink: "#64748B" };
    const o = getScenario(scn).options.find((x2) => x2.letter === l)!;
    return o.risk === "baixo" ? { bg: "#14532D", ink: "#86EFAC" } : o.risk === "médio" ? { bg: "#422006", ink: "#FCD34D" } : { bg: "#450A0A", ink: "#FCA5A5" };
  };
  const riskLegend = (
    <div className={`flex gap-x-3 text-muted ${denseTable ? "flex-nowrap whitespace-nowrap text-[14px]" : "mt-auto flex-wrap gap-y-1 text-[17px]"}`}>
      <span>
        <span style={{ color: RISK_COLOR.baixo }}>■</span> {denseTable ? "recomendada" : "decisão recomendada"}
      </span>
      <span>
        <span style={{ color: RISK_COLOR["médio"] }}>■</span> {denseTable ? "parcial" : "resultado parcial"}
      </span>
      <span>
        <span style={{ color: RISK_COLOR.alto }}>■</span> {denseTable ? "de risco" : "decisão de risco"}
      </span>
    </div>
  );
  const plan = finalPlan();
  const el = useElapsed(revealKey(v.code, v.scenario, v.votingOpenedAt, "final", `-${v.history.length}`), plan.total);
  // Revelação por posição (3º, 2º, 1º); empatados aparecem juntos e já com o total final.
  const drumming = el >= plan.drum && el < plan.first;
  const champions = v.teams.filter((t) => t.pos === 1);
  const restStyle = { opacity: el >= plan.rest ? 1 : 0, transition: "opacity .9s ease" };
  return (
    <div className="relative flex h-full flex-col gap-4">
      {el >= plan.first && el < plan.total && <Confetti />}
      <div className="flex items-end gap-6">
        <div>
          <div className="text-[19px] font-bold tracking-[.12em] text-[#93C5FD]">ENCERRAMENTO · {v.history.length} DE 5 SIMULAÇÕES CONCLUÍDAS</div>
          <h1 className="disp m-0 mt-1 text-[52px] font-bold leading-tight tracking-[-0.02em]">Ranking final das fábricas</h1>
        </div>
        <div className="grow" />
        {drumming && <div className="drumroll disp mb-2 text-[40px] font-bold text-[#FCD34D]">🥁 E a fábrica campeã é…</div>}
        {el >= plan.first && champions.length > 0 && (
          <div className="slam disp mb-2 text-[40px] font-bold text-[#FCD34D]">
            🏆 {championText(champions)}
          </div>
        )}
      </div>
      <div className="flex h-[330px] shrink-0 gap-6">
        <section aria-label="Pódio" className="flex w-[760px] shrink-0 items-end gap-4">
          {podiumOrder.map((t) => {
            const m = medal(t.pos);
            const { shown, points } = podiumSlot(t, el, plan);
            const isFirstSlot = t.pos === 1;
            const h = shown ? (t.pos === 1 ? 160 : t.pos === 2 ? 120 : 90) : 26;
            return (
              <div key={t.id} className={`flex flex-1 flex-col items-center gap-3 ${isFirstSlot && drumming ? "drumroll" : ""}`}>
                {shown ? (
                  <span key="on" className="slam disp flex h-[72px] w-[72px] items-center justify-center rounded-[18px] text-[32px] font-bold text-bg" style={{ background: t.color }}>
                    {t.initial}
                  </span>
                ) : (
                  <span className="shimmer disp flex h-[72px] w-[72px] items-center justify-center rounded-[18px] border-2 border-dashed border-line-4 text-[32px] font-bold text-dim">?</span>
                )}
                <div className="text-center">
                  <div className="text-[25px] font-bold">{shown ? t.name : "???"}</div>
                  <div className="mono text-[34px] font-bold" style={{ color: shown ? m.c : "#475569" }}>
                    {shown ? `${points} pts` : "— pts"}
                  </div>
                </div>
                <div
                  className={`rise box-border flex w-full justify-center rounded-t-[14px] border border-b-0 pt-3.5 ${shown && t.pos === 1 ? "winner-glow" : ""}`}
                  style={{ height: h, background: shown ? `linear-gradient(180deg, ${m.bg}, #151F32)` : "#151F32", borderColor: shown ? m.c : "#33466A" }}
                >
                  {shown && (
                    <span className="slam disp text-[54px] font-bold" style={{ color: m.c }}>
                      {t.pos}º
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </section>
        <section aria-label="Evolução da pontuação" className="flex min-w-0 grow flex-col gap-2.5 rounded-2xl border border-line bg-panel px-[26px] py-[22px]" style={restStyle}>
          <div className="flex items-center justify-between">
            <span className="text-[21px] font-semibold">Pontuação acumulada por rodada</span>
            <div className="flex flex-wrap gap-[18px] text-[18px]">
              {series.map((s) => (
                <span key={s.t.id} className="flex items-center gap-2">
                  <span className="h-1 w-[18px] rounded-sm" style={{ background: s.color }} />
                  {s.t.name}
                </span>
              ))}
            </div>
          </div>
          <svg viewBox={`0 0 ${W} ${Hh}`} role="img" aria-label="Evolução da pontuação acumulada das equipes ao longo das simulações" className="h-auto w-full">
            {[0, 1 / 3, 2 / 3].map((f) => (
              <g key={f}>
                <line x1={40} y1={20 + f * 270} x2={W} y2={20 + f * 270} stroke="#1E2B44" />
                <text x={0} y={25 + f * 270} fill="#A6B3C6" fontSize={16} fontFamily="JetBrains Mono">
                  {Math.round(maxPts * (1 - f))}
                </text>
              </g>
            ))}
            <line x1={40} y1={290} x2={W} y2={290} stroke="#33466A" />
            {series.map((s) => (
              <g key={s.t.id}>
                <polyline points={s.pts.map((p, i) => `${x(i)},${y(p)}`).join(" ")} fill="none" stroke={s.color} strokeWidth={4} strokeLinejoin="round" />
                {s.pts.map((p, i) => (
                  <circle key={i} cx={x(i)} cy={y(p)} r={6} fill={s.color} stroke="#151F32" strokeWidth={2} />
                ))}
              </g>
            ))}
          </svg>
          <div className="grid pl-10 text-[18px] text-muted" style={{ gridTemplateColumns: `repeat(${Math.max(1, rounds.length)}, minmax(0, 1fr))` }}>
            {rounds.map((r) => (
              <span key={r}>S{r + 1} · {SCENARIOS[r]!.short}</span>
            ))}
          </div>
        </section>
      </div>
      <div className="flex min-h-0 grow gap-6" style={restStyle}>
        <section aria-label="Decisões e indicadores por equipe" className={`flex w-[760px] shrink-0 flex-col rounded-2xl border border-line bg-panel px-[26px] ${denseTable ? "gap-1 py-2" : "gap-3 py-[22px]"}`}>
          <div className="flex items-baseline justify-between gap-4">
            <span className="whitespace-nowrap text-[21px] font-semibold">{denseTable ? "Decisões por fábrica" : "Decisões e resultado de cada fábrica"}</span>
            {denseTable && riskLegend}
          </div>
          <div className={`grid items-end gap-2 text-muted ${denseTable ? "text-[14px] leading-tight" : "text-[17px]"}`} style={{ gridTemplateColumns: resultColumns }}>
            <span>Equipe</span>
            {[1, 2, 3, 4, 5].map((n) => (
              <span key={n} className="text-center">S{n}</span>
            ))}
            <span>{denseTable ? "Eficiência" : "Eficiência média"}</span>
            <span>{denseTable ? "Custo" : "Custo simulado"}</span>
            <span>Segurança</span>
          </div>
          {v.teams.map((t) => {
            const a = agg[t.id]!;
            return (
              <div key={t.id} className={`grid items-center gap-2 border-t border-line-2 ${denseTable ? "py-0" : "py-1.5"}`} style={{ gridTemplateColumns: resultColumns }}>
                <span className={`truncate font-semibold ${denseTable ? "text-[15px] leading-snug" : "text-[18px]"}`}>{t.name}</span>
                {[0, 1, 2, 3, 4].map((s) => {
                  const l = a.picks[s] ?? null;
                  const st = cellStyle(s, l);
                  return (
                    <span key={s} className={`disp flex items-center justify-center font-bold ${denseTable ? "h-[22px] w-[22px] rounded text-[14px] leading-none" : "h-9 w-9 rounded-[9px] text-[19px]"}`} style={{ background: st.bg, color: st.ink }}>
                      {s in a.picks ? (l ?? "—") : "·"}
                    </span>
                  );
                })}
                <span className={`mono whitespace-nowrap font-bold ${denseTable ? "text-[14px] leading-none" : "text-[18px]"}`}>{a.effAvg != null ? `${fmt(a.effAvg)}%` : "—"}</span>
                <span className={`mono whitespace-nowrap font-bold ${denseTable ? "text-[14px] leading-none" : "text-[18px]"}`} style={{ color: a.costK > 200 ? "#F87171" : a.costK > 60 ? "#FBBF24" : "#4ADE80" }}>
                  {a.costK >= 1000 ? `R$ ${fmt(a.costK / 1000, 1)} mi` : `R$ ${fmt(a.costK)} mil`}
                </span>
                <span className={`mono whitespace-nowrap font-bold ${denseTable ? "text-[14px] leading-none" : "text-[18px]"}`} style={{ color: a.risky ? "#F87171" : "#4ADE80" }}>
                  {a.risky ? `${a.risky} ${a.risky === 1 ? "risco" : "riscos"}` : "Segura"}
                </span>
              </div>
            );
          })}
          {!denseTable && riskLegend}
        </section>
        <section aria-label="Resumo educativo" className="flex min-w-0 grow flex-col gap-3">
          <span className="text-[21px] font-semibold">O que as cinco simulações ensinaram</span>
          <div className="grid grow grid-cols-5 gap-3.5">
            {SCENARIOS.map((s) => (
              <article key={s.id} className="flex flex-col gap-2 rounded-[14px] border border-line bg-panel p-4">
                <span className="mono text-[16px] text-[#93C5FD]">SIMULAÇÃO {s.n}</span>
                <h3 className="m-0 text-[19px] leading-tight">{s.short}</h3>
                <p className="m-0 text-[18px] leading-normal text-ink-2">{s.lesson}</p>
                <div className="mt-auto flex flex-wrap gap-1.5">
                  {s.lessonTechs.map((t) => (
                    <span key={t} className="rounded-md bg-[#172554] px-2 py-1 text-[15px] text-[#BFDBFE]">
                      {t}
                    </span>
                  ))}
                </div>
              </article>
            ))}
          </div>
          <div className="rounded-[14px] border border-[#166534] bg-[rgba(34,197,94,.08)] px-5 py-4 text-[19px] leading-[1.45]">
            <b className="text-[#4ADE80]">Mensagem final:</b> na Indústria 4.0, dados conectados ajudam a decidir antes do problema crescer. As melhores decisões equilibram
            produtividade, custo, qualidade e segurança.
          </div>
        </section>
      </div>
    </div>
  );
}
