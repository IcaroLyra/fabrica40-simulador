/**
 * Monitoramento da fábrica (dashboard). Mostra o gêmeo digital, KPIs, gráficos,
 * central de alertas e linha do tempo. Quando aberto no navegador do apresentador
 * (ou no modo ensaio), exibe também os controles da demonstração.
 */
import { useCallback, useState } from "react";
import { clockLabel, CRIT_T, history, metrics, sevAt, baseSev, type DecisionCtx } from "../../shared/engine";
import type { Command } from "../../shared/room";
import { getScenario, SCENARIOS } from "../../shared/scenarios";
import type { MachineStatus, Phase, Tone } from "../../shared/types";
import type { PresenterView, PublicView } from "../../shared/views";
import { FactoryScene, targetSide } from "../components/FactoryScene";
import { CenterMessage, ConnectionBadge, FictitiousTag, Logo, Toast, TrendChart } from "../components/ui";
import { useLivePresenter, useLiveRoom, useMirrorRoom, type PresenterController } from "../lib/controller";
import { fmt, TONE } from "../lib/format";
import { statusChip } from "../lib/phases";
import { eventsFor, snapshot, timelineStep, useNow, type SimSnapshot } from "../lib/sim";
import { load, presenterKey } from "../lib/storage";

export function LiveMonitorPage({ code }: { code: string }) {
  return load(presenterKey(code)) ? <PresenterMonitor code={code} /> : <PublicMonitor code={code} />;
}

function PresenterMonitor({ code }: { code: string }) {
  const ctrl = useLivePresenter(code);
  if (ctrl.status === "denied")
    return (
      <CenterMessage title="Credencial do apresentador recusada">
        <p className="m-0 text-sm text-muted">Os controles não estão disponíveis neste navegador para a sala {code}.</p>
        <a href={`/telao/${code}`}>Abrir o telão (somente leitura)</a>
      </CenterMessage>
    );
  if (ctrl.status === "not_found") return <CenterMessage title="Sala não encontrada">A sala {code} não existe ou expirou.</CenterMessage>;
  if (!ctrl.view) return <CenterMessage title="Conectando ao monitor…">{<ConnectionBadge status={ctrl.status} />}</CenterMessage>;
  return <Monitor v={ctrl.view} offset={ctrl.offset} ctrl={ctrl} status={ctrl.status} />;
}

function PublicMonitor({ code }: { code: string }) {
  const room = useLiveRoom<PublicView>(code, "screen");
  if (room.status === "not_found") return <CenterMessage title="Sala não encontrada">A sala {code} não existe ou expirou.</CenterMessage>;
  if (!room.view) return <CenterMessage title="Conectando ao monitor…">{<ConnectionBadge status={room.status} />}</CenterMessage>;
  return <Monitor v={room.view} offset={room.offset} ctrl={null} status={room.status} />;
}

export function RehearsalMonitorPage() {
  const { view } = useMirrorRoom();
  if (!view)
    return (
      <CenterMessage title="Monitor do ensaio">
        <p className="m-0 text-sm text-muted">Abra o modo ensaio em outra aba deste navegador. Este monitor espelha a simulação local.</p>
        <a href="/ensaio">Abrir modo ensaio</a>
      </CenterMessage>
    );
  return <Monitor v={view} offset={0} ctrl={null} status="open" />;
}

/** Produção acumulada (determinística) até o instante atual. */
function production(scn: number, snap: SimSnapshot, ready: boolean): number {
  let total = 18420;
  if (ready) return total;
  const end = Math.floor(snap.t);
  for (let tt = 1; tt <= end; tt++) {
    let ctx: DecisionCtx = { decision: null, rt: 0 };
    if (tt > CRIT_T && snap.ctx.decision) ctx = { decision: snap.ctx.decision, rt: tt - CRIT_T };
    const sv = ctx.decision ? sevAt(scn, tt, ctx) : baseSev(Math.min(tt, CRIT_T));
    total += metrics(scn, sv, tt, ctx).rate / 240;
  }
  return total;
}

function Monitor({ v, offset, ctrl, status }: { v: PublicView | PresenterView; offset: number; ctrl: PresenterController | null; status: Parameters<typeof ConnectionBadge>[0]["status"] }) {
  const [toast, setToast] = useState<string | null>(null);
  const animated = v.sim.startedAt != null;
  const now = useNow(offset, animated, 6);
  const snap = snapshot(v, now);
  const sc = getScenario(v.scenario);
  const ph = v.phase;
  const m = snap.m;
  const chip = statusChip(ph, v.sim.manualPause, snap);
  const tone = TONE[chip.tone];
  const f = sc.focus;
  const fv = snap.focusValue;
  const beyondWarn = snap.focusLevel !== "ok" && !snap.ready;
  const beyondCrit = snap.focusLevel === "crit" && !snap.ready;
  const post = v.sim.stage === "post";
  const side = targetSide(v.scenario);
  const ovPos = side === "left" ? { left: 16 } : { right: 16 };
  const total = v.teams.length;

  // KPIs
  const states = Object.values(snap.states) as MachineStatus[];
  const nOff = states.filter((s) => s === "off").length + (v.scenario === 3 && snap.states.cnc2 === "crit" ? 1 : 0);
  const nAlert = states.filter((s) => s === "warn" || s === "crit").length;
  const kstate = (val: number, ok: (x: number) => boolean, warn: (x: number) => boolean): Tone => (ok(val) ? "ok" : warn(val) ? "warn" : "crit");
  const dl = (val: number, base: number, dec: number, goodUp: boolean) => {
    const x = val - base;
    if (Math.abs(x) < Math.pow(10, -dec) * 2) return { txt: "— estável", c: "#94A3B8" };
    const good = goodUp ? x > 0 : x < 0;
    return { txt: `${x > 0 ? "▲ +" : "▼ "}${fmt(x, dec)}`, c: good ? "#4ADE80" : "#F87171" };
  };
  const prod = production(v.scenario, snap, snap.ready);
  const K = [
    { key: "prod", label: "Produção total", val: fmt(prod), unit: "un.", st: kstate(m.rate, (x) => x >= 1150, (x) => x >= 1000), d: { txt: `${fmt(m.rate)} un/h`, c: "#94A3B8" }, pct: m.rate / 13 },
    { key: "eff", label: "Eficiência", val: fmt(m.eff, 1), unit: "%", st: kstate(m.eff, (x) => x >= 88, (x) => x >= 78), d: dl(m.eff, 94, 1, true), pct: m.eff },
    { key: "temp", label: "Temperatura CNC-01", val: fmt(m.temp, 1), unit: "°C", st: kstate(m.temp, (x) => x < 85, (x) => x < 95), d: dl(m.temp, 58, 1, false), pct: m.temp / 1.2 },
    { key: "stock", label: "Estoque", val: fmt(m.stock), unit: "%", st: kstate(m.stock, (x) => x > 40, (x) => x > 15), d: dl(m.stock, 86, 0, true), pct: m.stock },
    { key: "qual", label: "Qualidade", val: fmt(m.qual, 1), unit: "%", st: kstate(m.qual, (x) => x >= 96, (x) => x >= 90), d: dl(m.qual, 99, 1, true), pct: (m.qual - 80) * 5 },
    {
      key: "maq",
      label: "Equipamentos ativos",
      val: `${9 - nOff}/9`,
      unit: "",
      st: (nOff > 0 ? "crit" : nAlert ? "warn" : "ok") as Tone,
      d: { txt: `${nAlert} em alerta`, c: nAlert ? "#FBBF24" : "#94A3B8" },
      pct: (9 - nOff) / 0.09,
    },
  ];

  // gráficos
  const fcolor = beyondCrit ? "#EF4444" : beyondWarn ? "#F59E0B" : "#3B82F6";
  const hf = history(v.scenario, f.key, snap.t, snap.ctx);
  const hs = history(v.scenario, sc.sec.key, snap.t, snap.ctx);
  const markIdx = !snap.ready && snap.t >= CRIT_T ? 59 - Math.round(snap.t - CRIT_T) : -1;
  const trend = (arr: number[], dec: number) => {
    const a = arr[arr.length - 1]!;
    const b = arr[Math.max(0, arr.length - 9)]!;
    const d = a - b;
    if (Math.abs(d) < Math.pow(10, -dec) * 3) return "→ estável";
    return `${d > 0 ? "▲ +" : "▼ "}${fmt(d, dec)} em 2 min`;
  };
  const secV = m[sc.sec.key];
  const badF = sc.sec.up ? (secV - sc.sec.min) / (sc.sec.max - sc.sec.min) : 1 - (secV - sc.sec.min) / (sc.sec.max - sc.sec.min);
  const sColor = badF > 0.55 ? "#EF4444" : badF > 0.28 ? "#F59E0B" : "#3B82F6";

  const events = eventsFor(v, snap);
  const alertsCount = nAlert + (ph === "CRITICAL_PAUSED" ? 1 : 0);

  // linha do tempo
  const labels = ["Operação normal", "Anomalia", "Alerta preventivo", "Crítico · pausa", "Votação", "Resultado", "Consequências", "Retomada"];
  const cur = timelineStep(ph, snap);
  let progressPct = cur < 0 ? 0 : (cur / 7) * 100;
  if (ph === "RUNNING" || ph === "WARNING") progressPct = Math.min((3 / 7) * 100, (snap.t / CRIT_T) * (3 / 7) * 100);
  const progressColor = cur === 3 ? "#EF4444" : beyondWarn && (ph === "RUNNING" || ph === "WARNING") ? "#F59E0B" : "#3B82F6";

  const run = useCallback(
    async (cmd: Command, expect?: Phase) => {
      if (!ctrl) return;
      const r = await ctrl.command(cmd, expect);
      if (!r.ok && r.message) setToast(r.message);
    },
    [ctrl],
  );

  const consequence = (() => {
    if (!["CONSEQUENCES", "EXPLANATION", "RESUMING", "SCENARIO_COMPLETED"].includes(ph)) return null;
    const d = post ? v.sim.decision : (v.history.find((h) => h.scenario === v.scenario)?.majority ?? null);
    if (!d) return { color: "#94A3B8", tag: "SEM DECISÃO MAJORITÁRIA", text: "Houve empate ou nenhum voto: a fábrica principal segue sem intervenção definida. Cada equipe pontua pela própria escolha.", wait: false };
    const o = sc.options.find((x) => x.letter === d)!;
    const tn = TONE[o.status.tone];
    return {
      color: tn.color,
      tag: ph === "RESUMING" || ph === "SCENARIO_COMPLETED" ? `OPERAÇÃO RETOMADA · DECISÃO ${d} (MAIS VOTADA)` : `${o.status.icon} ${o.status.label.toUpperCase()} · DECISÃO ${d} (MAIS VOTADA)`,
      text: o.fx,
      wait: ph === "EXPLANATION" || ph === "CONSEQUENCES",
    };
  })();

  return (
    <div className="flex min-h-screen flex-col gap-3 bg-bg p-3 text-ink xl:h-screen 2xl:p-[18px]">
      <header className="flex min-h-[60px] shrink-0 flex-wrap items-center gap-x-5 gap-y-2 rounded-xl border border-line bg-panel px-[18px] py-2">
        <div className="flex items-center gap-3">
          <Logo />
          <div>
            <div className="disp text-[19px] font-bold">Fábrica 4.0</div>
            <div className="text-xs text-muted">Planta Alfa · Simulador industrial</div>
          </div>
        </div>
        <div className="flex items-center gap-2.5 rounded-full border px-3.5 py-2 transition-all" style={{ background: tone.bg, borderColor: tone.color }}>
          <span className="text-[13px]" style={{ color: tone.color }}>
            {tone.glyph}
          </span>
          <span className="text-sm font-bold uppercase tracking-[.04em]" style={{ color: tone.color }}>
            {chip.label}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-[26px]">
          <div>
            <div className="text-[11px] uppercase tracking-[.08em] text-muted">Rodada</div>
            <div className="text-[15px] font-semibold">
              Simulação {v.scenario + 1} de 5 · {sc.short}
            </div>
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-[.08em] text-muted">Tempo simulado</div>
            <div className="mono text-[15px] font-semibold">{clockLabel(snap.t)}</div>
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-[.08em] text-muted">Equipes</div>
            <div className="text-[15px] font-semibold">
              <span className="text-ok">●</span> {v.teams.filter((t) => t.online).length} conectadas
            </div>
          </div>
        </div>
        <div className="grow" />
        <FictitiousTag />
        {status !== "open" && <ConnectionBadge status={status} />}
        {v.mode === "rehearsal" && <span className="rounded-md bg-warn px-2.5 py-1.5 text-xs font-bold text-[#1A1405]">MODO ENSAIO</span>}
      </header>

      <section aria-label="Indicadores principais" className="grid shrink-0 grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {K.map((k) => {
          const tn = TONE[k.st];
          const focus = sc.kfocus.includes(k.key) && !snap.ready;
          return (
            <div
              key={k.key}
              className="kpi relative flex flex-col gap-1 rounded-[10px] bg-panel px-4 py-[11px]"
              style={{ border: `${focus ? 2 : 1}px solid ${focus ? (k.st === "ok" ? "#3B82F6" : tn.color) : k.st === "ok" ? "#23314A" : tn.color}`, boxShadow: focus && k.st !== "ok" ? `0 0 0 3px ${tn.bg}` : "none" }}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="whitespace-nowrap text-[13px] font-medium text-muted">{k.label}</span>
                <span className="flex items-center gap-1.5">
                  {focus && <span className="rounded bg-[#172554] px-1.5 py-0.5 text-[9px] font-bold tracking-[.08em] text-[#93C5FD]">EM FOCO</span>}
                  <span className="text-[10px] font-bold tracking-[.06em]" style={{ color: tn.color }}>
                    {tn.glyph} {tn.label.toUpperCase()}
                  </span>
                </span>
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="mono text-[30px] font-bold tracking-[-0.02em]">{k.val}</span>
                <span className="text-sm text-muted">{k.unit}</span>
                <div className="grow" />
                <span className="mono whitespace-nowrap text-xs" style={{ color: k.d.c }}>
                  {k.d.txt}
                </span>
              </div>
              <div className="h-1 overflow-hidden rounded bg-bg">
                <div className="bar h-1 rounded" style={{ width: `${Math.max(2, Math.min(100, k.pct))}%`, background: tn.color }} />
              </div>
            </div>
          );
        })}
      </section>

      <div className="flex min-h-0 grow flex-col gap-3 xl:flex-row">
        <section aria-label="Gêmeo digital da fábrica" className="flex min-h-[520px] min-w-0 grow flex-col overflow-hidden rounded-xl border border-line bg-panel">
          <div className="flex h-11 shrink-0 items-center gap-4 border-b border-line px-4">
            <span className="h-2 w-2 rounded-full" style={{ background: snap.running ? "#22C55E" : ph === "CRITICAL_PAUSED" ? "#EF4444" : "#64748B" }} />
            <span className="text-[13px] font-semibold uppercase tracking-[.04em] text-ink-2">Gêmeo digital · Planta Alfa</span>
            <span className="text-xs text-muted">{snap.running ? "ao vivo" : snap.ready ? "aguardando início" : "congelado"}</span>
            <div className="grow" />
            <div className="hidden gap-3.5 text-xs text-muted md:flex">
              <span>
                <span className="text-ok">●</span> Normal
              </span>
              <span>
                <span className="text-warn">▲</span> Atenção
              </span>
              <span>
                <span className="text-crit">■</span> Crítico
              </span>
              <span>○ Manutenção / desligado</span>
            </div>
          </div>
          <div className="relative min-h-0 grow">
            <FactoryScene
              scenario={v.scenario}
              sev={snap.sev}
              t={snap.t}
              ctx={snap.ctx}
              states={snap.states}
              m={snap.m}
              running={snap.running}
              ready={snap.ready}
              highlight={["CRITICAL_PAUSED", "VOTING_OPEN", "VOTING_CLOSED", "RESULTS"].includes(ph)}
              height="100%"
              interactive
              showHint
              showFrozen
              panelSide={side === "left" ? "right" : "left"}
            />
            {(ph === "WARNING" || (ph === "RUNNING" && beyondWarn)) && !v.sim.manualPause && (
              <div role="status" className="enter absolute top-3.5 box-border flex w-[min(440px,90%)] items-start gap-3 rounded-xl border-[1.5px] border-warn bg-[#1C1608] px-4 py-3" style={ovPos}>
                <svg width="22" height="20" viewBox="0 0 11 10" aria-hidden="true" className="mt-0.5 shrink-0">
                  <path d="M5.5 .5 10.5 9.5H.5z" fill="#F59E0B" />
                </svg>
                <div>
                  <div className="text-[11px] font-bold tracking-[.1em] text-[#FCD34D]">ALERTA PREVENTIVO · A FÁBRICA CONTINUA OPERANDO</div>
                  <div className="mt-[3px] text-[15px] font-semibold leading-[1.35]">{sc.prev}</div>
                </div>
              </div>
            )}
            {ph === "CRITICAL_PAUSED" && (
              <div role="alert" className="enter absolute top-3.5 box-border flex w-[min(500px,92%)] flex-col gap-3 rounded-[14px] border-2 border-crit bg-[#1A1218] px-5 py-[18px] shadow-[0_16px_40px_rgba(0,0,0,.45)]" style={ovPos}>
                <div className="flex items-center gap-3">
                  <svg width="34" height="34" viewBox="0 0 40 40" aria-hidden="true">
                    <path d="M20 3 37 34H3z" fill="#EF4444" />
                    <rect x="18.5" y="14" width="3" height="11" fill="#1A1218" />
                    <rect x="18.5" y="28" width="3" height="3" fill="#1A1218" />
                  </svg>
                  <div>
                    <div className="text-xs font-bold tracking-[.12em] text-[#FCA5A5]">SITUAÇÃO CRÍTICA IDENTIFICADA</div>
                    <div className="disp text-[21px] font-bold leading-[1.2]">{sc.critTitle}</div>
                  </div>
                </div>
                <div className="flex gap-2">
                  {[
                    ["Valor no evento", `${fmt(fv, f.dec)} ${f.unit}`, "#F87171"],
                    ["Limite crítico", `${fmt(f.limit)} ${f.unit}`, "#F8FAFC"],
                    ["Equipamento", sc.equip, "#F8FAFC"],
                  ].map(([a, b, c]) => (
                    <div key={a} className="flex-1 rounded-lg bg-bg px-3 py-2">
                      <div className="text-[11px] text-muted">{a}</div>
                      <div className="mono text-xl font-bold" style={{ color: c }}>
                        {b}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="text-sm leading-[1.45] text-[#E2E8F0]">
                  <b>Simulação pausada.</b> Aguardando análise e decisão das equipes.
                </div>
              </div>
            )}
            {(ph === "VOTING_OPEN" || ph === "VOTING_CLOSED") && (
              <div className="enter absolute top-3.5 box-border flex w-[min(500px,92%)] flex-col gap-2.5 rounded-[14px] border-2 border-info bg-[#111A2E] px-5 py-[18px] shadow-[0_16px_40px_rgba(0,0,0,.45)]" style={ovPos}>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold tracking-[.12em] text-[#93C5FD]">{ph === "VOTING_OPEN" ? "VOTAÇÃO ABERTA" : "VOTAÇÃO ENCERRADA"}</span>
                  <span className="mono text-[13px]">
                    {v.votedCount} de {total} votos
                  </span>
                </div>
                <div className="text-xs text-[#FCA5A5]">■ {sc.critTitle} · fábrica congelada</div>
                <div className="disp text-[19px] font-bold leading-[1.25]">{sc.question}</div>
                {sc.options.map((o) => (
                  <div key={o.letter} className="flex items-center gap-3 rounded-[10px] border border-line-3 bg-bg px-3 py-[9px]">
                    <span className="disp flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-lg bg-[#1E3A8A] font-bold text-[#BFDBFE]">{o.letter}</span>
                    <span className="text-sm">{o.text}</span>
                  </div>
                ))}
                <div className="flex flex-wrap gap-1.5">
                  {v.teams.map((t) => (
                    <span key={t.id} className="rounded-full border px-2 py-1 text-[11px]" style={{ borderColor: t.voted ? "#4ADE80" : "#94A3B8", color: t.voted ? "#4ADE80" : "#94A3B8" }}>
                      {t.name} · {t.voted ? "voto recebido" : "aguardando"}
                    </span>
                  ))}
                </div>
              </div>
            )}
            {ph === "RESULTS" && v.decisions && (
              <div className="enter absolute top-3.5 box-border flex w-[min(500px,92%)] flex-col gap-3 rounded-[14px] border-2 border-violet bg-[#111A2E] px-5 py-[18px] shadow-[0_16px_40px_rgba(0,0,0,.45)]" style={ovPos}>
                <span className="text-xs font-bold tracking-[.12em] text-[#C4B5FD]">RESULTADO DA VOTAÇÃO</span>
                {sc.options.map((o) => {
                  const who = v.decisions!.filter((d) => d.letter === o.letter).map((d) => v.teams.find((t) => t.id === d.teamId)?.name ?? "");
                  return (
                    <div key={o.letter} className="flex flex-col gap-1">
                      <div className="flex justify-between gap-2.5 text-sm">
                        <span>
                          <b>{o.letter}.</b> {o.text}
                        </span>
                        <span className="mono whitespace-nowrap">
                          {who.length} {who.length === 1 ? "voto" : "votos"}
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-md bg-bg">
                        <div className="bar h-2 bg-[#8B5CF6]" style={{ width: `${total ? (who.length / total) * 100 : 0}%` }} />
                      </div>
                      <div className="text-[11px] text-muted">{who.length ? who.join(" · ") : "Nenhuma equipe"}</div>
                    </div>
                  );
                })}
              </div>
            )}
            {(consequence || v.sim.manualPause) && (
              <div
                role="status"
                className="enter absolute top-3.5 box-border flex w-[min(440px,90%)] flex-col gap-1 rounded-xl border-[1.5px] bg-bg px-4 py-3"
                style={{ ...ovPos, borderColor: v.sim.manualPause ? "#94A3B8" : consequence!.color }}
              >
                {v.sim.manualPause ? (
                  <>
                    <span className="text-[11px] font-bold tracking-[.1em] text-muted">❚❚ PAUSA MANUAL</span>
                    <span className="text-sm leading-[1.4]">Simulação congelada pelo apresentador.</span>
                  </>
                ) : (
                  <>
                    <span className="text-[11px] font-bold tracking-[.1em]" style={{ color: consequence!.color }}>
                      {consequence!.tag}
                    </span>
                    <span className="text-sm leading-[1.4]">{consequence!.text}</span>
                    {consequence!.wait && <span className="text-xs text-muted">Aguardando autorização do apresentador para retomar a operação.</span>}
                  </>
                )}
              </div>
            )}
          </div>
        </section>

        <aside className="flex shrink-0 flex-col gap-3 xl:w-[460px] 2xl:w-[540px]">
          <section aria-label="Gráfico do indicador em foco" className="flex flex-col gap-2 rounded-xl border-[1.5px] bg-panel px-4 py-3.5 transition-colors" style={{ borderColor: beyondCrit ? "#EF4444" : beyondWarn ? "#F59E0B" : "#23314A" }}>
            <div className="flex items-start justify-between">
              <div>
                <div className="text-[11px] font-bold tracking-[.08em] text-[#93C5FD]">INDICADOR EM FOCO · {sc.equip}</div>
                <div className="mt-0.5 text-[15px] font-semibold">{f.label}</div>
              </div>
              <div className="text-right">
                <div className="mono text-[30px] font-bold leading-none" style={{ color: fcolor }}>
                  {fmt(fv, f.dec)} {f.unit}
                </div>
                <div className="mono mt-1 text-xs" style={{ color: fcolor }}>
                  {trend(hf, f.dec)}
                </div>
              </div>
            </div>
            <TrendChart
              values={hf}
              min={f.min}
              max={f.max}
              width={508}
              height={190}
              color={fcolor}
              markIndex={markIdx}
              label="Histórico do indicador em foco com faixas de atenção e limite crítico"
              bands={{ warn: f.warn, limit: f.limit, up: f.up, warnLabel: `atenção ${fmt(f.warn)} ${f.unit}`, limitLabel: `crítico ${fmt(f.limit)} ${f.unit}` }}
            />
            <div className="mono flex justify-between text-[11px] text-dim">
              <span>−15 min</span>
              <span>−10 min</span>
              <span>−5 min</span>
              <span>agora</span>
            </div>
          </section>
          <section aria-label="Indicador relacionado" className="flex items-center gap-3.5 rounded-xl border border-line bg-panel px-4 py-3">
            <div className="w-[150px] shrink-0">
              <div className="text-xs text-muted">
                {sc.sec.label} ({sc.sec.unit})
              </div>
              <div className="mono text-[22px] font-bold" style={{ color: sColor }}>
                {fmt(secV, sc.sec.dec)} {sc.sec.unit}
              </div>
              <div className="mono text-[11px]" style={{ color: sColor }}>
                {trend(hs, sc.sec.dec)}
              </div>
            </div>
            <div className="grow">
              <TrendChart values={hs} min={sc.sec.min} max={sc.sec.max} width={340} height={64} color={sColor} strokeWidth={2} label={sc.sec.label} />
            </div>
          </section>
          <section aria-label="Central de alertas" className="flex min-h-[180px] grow flex-col gap-2 overflow-hidden rounded-xl border border-line bg-panel px-4 py-3">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-[.08em] text-muted">Central de alertas</span>
              <span className="mono text-xs" style={{ color: alertsCount ? "#FBBF24" : "#94A3B8" }}>
                {alertsCount} ativos
              </span>
            </div>
            {events.length === 0 && <div className="py-1.5 text-[13px] text-dim">Nenhum alerta. Todos os parâmetros dentro da faixa normal.</div>}
            {events.map((e) => {
              const tn = TONE[e.lvl === "ok" ? "ok" : e.lvl];
              const tag = { info: "INFO", ok: "OK", warn: "ATENÇÃO", crit: "CRÍTICO" }[e.lvl];
              return (
                <div key={e.msg} className="enter flex items-start gap-2.5 rounded-lg border bg-panel-2 px-2.5 py-2" style={{ borderColor: e.lvl === "crit" ? "rgba(239,68,68,.5)" : "#1E2B44" }}>
                  <span className="mt-px whitespace-nowrap rounded px-1.5 py-[3px] text-[9px] font-bold tracking-[.06em]" style={{ color: tn.color, background: tn.bg }}>
                    {tag}
                  </span>
                  <span className="grow text-[13px] leading-[1.35]">{e.msg}</span>
                  <span className="mono text-[11px] text-dim">{e.time}</span>
                </div>
              );
            })}
          </section>
        </aside>
      </div>

      <section aria-label="Linha do tempo e controles" className="box-border flex shrink-0 flex-col gap-2.5 rounded-xl border border-line bg-panel px-[18px] py-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs uppercase tracking-[.08em] text-muted">Linha do tempo</span>
          <span className="text-[13px] font-semibold">{sc.title}</span>
          <div className="grow" />
          <div className="flex flex-wrap gap-1.5" aria-label="Simulações">
            {SCENARIOS.map((x, i) => {
              const sel = i === v.scenario;
              const done = v.completed.includes(i);
              return (
                <span
                  key={x.id}
                  className="flex h-[34px] items-center rounded-lg border px-2.5 text-xs font-semibold"
                  style={{ background: sel ? "#1E3A8A" : "#0B1120", borderColor: sel ? "#3B82F6" : "#26354F", color: sel ? "#F8FAFC" : done ? "#4ADE80" : "#94A3B8" }}
                >
                  {done ? "✓" : i + 1} · {x.short}
                </span>
              );
            })}
          </div>
        </div>
        <div className="relative h-12">
          <div className="absolute left-3.5 right-3.5 top-3 h-1 rounded bg-bg" />
          <div className="bar absolute left-3.5 top-3 h-1 rounded" style={{ width: `calc(${progressPct}% - ${(progressPct / 100) * 28}px)`, background: progressColor }} />
          <ol className="absolute inset-0 m-0 grid list-none grid-cols-8 p-0">
            {labels.map((l, i) => {
              const done = i < cur;
              const now2 = i === cur;
              const col = now2 ? (i === 3 ? "#EF4444" : i === 2 || i === 1 ? "#F59E0B" : "#3B82F6") : done ? "#3B82F6" : "#33466A";
              return (
                <li key={l} className="flex flex-col gap-1.5" style={{ alignItems: i === 0 ? "flex-start" : i === 7 ? "flex-end" : "center" }} aria-current={now2 ? "step" : undefined}>
                  <span
                    className="mono box-border flex h-7 w-7 items-center justify-center rounded-full border-2 text-xs font-bold transition-all"
                    style={{ background: now2 ? col : done ? "#0F2A4A" : "#0B1120", borderColor: col, color: now2 ? "#fff" : done ? "#93C5FD" : "#64748B" }}
                  >
                    {done ? "✓" : i + 1}
                  </span>
                  <span className="hidden whitespace-nowrap text-xs sm:block" style={{ color: now2 ? "#F8FAFC" : done ? "#CBD5E1" : "#64748B", fontWeight: now2 ? 700 : 500 }}>
                    {l}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
        {ctrl ? <MonitorControls v={v} run={run} snap={snap} /> : <div className="text-xs text-dim">Visualização somente leitura · os controles ficam no painel do apresentador.</div>}
      </section>
      <Toast message={toast} onClose={() => setToast(null)} />
    </div>
  );
}

function MonitorControls({ v, run, snap }: { v: PublicView; run: (c: Command, e?: Phase) => Promise<void>; snap: SimSnapshot }) {
  const ph = v.phase;
  const manual = v.sim.manualPause;
  const fast = v.sim.speed === "turbo";
  const btn = "h-11 rounded-lg px-3 text-[13px] font-semibold";
  const lastScenario = v.completed.length >= 4 && !v.completed.includes(v.scenario);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="mr-1 text-[11px] uppercase tracking-[.06em] text-dim">Controles da demonstração</span>
      <button onClick={() => run({ type: "start" }, "READY")} disabled={ph !== "READY"} className={`${btn} border-none bg-info font-bold text-white`}>
        ▶ Iniciar
      </button>
      <button onClick={() => run({ type: "pause" })} disabled={!["RUNNING", "WARNING", "RESUMING"].includes(ph) || manual} className={`${btn} border border-line-4 bg-[#1C2940] text-ink`}>
        ❚❚ Pausar
      </button>
      <button onClick={() => run({ type: "resume" })} disabled={!manual} className={`${btn} border border-line-4 bg-[#1C2940] text-ink`}>
        Retomar
      </button>
      <button
        onClick={() => run({ type: "setSpeed", speed: fast ? "normal" : "turbo" })}
        aria-pressed={fast}
        className={`${btn} border text-ink`}
        style={{ background: fast ? "#1D4ED8" : "#1C2940", borderColor: fast ? "#3B82F6" : "#33466A" }}
      >
        ⏩ Acelerar {fast ? "×3 ligado" : "×3"}
      </button>
      <button
        onClick={() => run({ type: "skipToCritical" })}
        disabled={!(ph === "READY" || ((ph === "RUNNING" || ph === "WARNING") && snap.t < CRIT_T - 6))}
        className={`${btn} border border-[#7F1D1D] bg-[#2A0E0E] text-[#FCA5A5]`}
      >
        Avançar ao crítico
      </button>
      <div className="mx-1 h-[30px] w-px bg-line-3" />
      <button onClick={() => run({ type: "openVoting" }, "CRITICAL_PAUSED")} disabled={ph !== "CRITICAL_PAUSED"} className={`${btn} border border-info bg-[#172554] text-[#BFDBFE]`}>
        Abrir votação
      </button>
      <button onClick={() => run({ type: "closeVoting" }, "VOTING_OPEN")} disabled={ph !== "VOTING_OPEN"} className={`${btn} border border-info bg-[#172554] text-[#BFDBFE]`}>
        Encerrar votação
      </button>
      <button onClick={() => run({ type: "reveal" }, "VOTING_CLOSED")} disabled={ph !== "VOTING_CLOSED"} className={`${btn} border border-[#8B5CF6] bg-[#2E1065] text-[#DDD6FE]`}>
        Revelar resultado
      </button>
      <button onClick={() => run({ type: "showConsequences" }, "RESULTS")} disabled={ph !== "RESULTS"} className={`${btn} border border-[#8B5CF6] bg-[#2E1065] text-[#DDD6FE]`}>
        Consequências
      </button>
      <button onClick={() => run({ type: "showExplanation" }, "CONSEQUENCES")} disabled={ph !== "CONSEQUENCES"} className={`${btn} border border-[#8B5CF6] bg-[#2E1065] text-[#DDD6FE]`}>
        Explicação
      </button>
      <button onClick={() => run({ type: "resumeFactory" }, "EXPLANATION")} disabled={ph !== "EXPLANATION"} className={`${btn} border border-[#166534] bg-[#052E16] font-bold text-[#86EFAC]`}>
        Autorizar retomada
      </button>
      <div className="grow" />
      <button
        onClick={() => {
          if (confirm("Reiniciar este cenário? Votos e pontos desta rodada serão descartados.")) void run({ type: "restartScenario" });
        }}
        disabled={ph === "READY" || ph === "LOBBY" || ph === "SESSION_COMPLETED"}
        className={`${btn} border border-line-4 bg-transparent font-normal text-ink-2`}
      >
        ↺ Reiniciar
      </button>
      <button onClick={() => run({ type: "next" }, ph)} disabled={!["EXPLANATION", "RESUMING", "SCENARIO_COMPLETED"].includes(ph)} className={`${btn} border-none bg-ok px-3.5 font-bold text-[#052E16]`}>
        {lastScenario ? "Finalizar e ranking" : "Próxima simulação →"}
      </button>
      {ph === "LOBBY" && <span className="text-xs text-muted">Inicie a apresentação pelo painel do apresentador.</span>}
      {ph === "SESSION_COMPLETED" && <span className="text-xs text-muted">Apresentação encerrada.</span>}
    </div>
  );
}

