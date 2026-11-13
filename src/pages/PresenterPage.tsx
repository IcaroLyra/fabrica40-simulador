import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router";
import { clockLabel, CRIT_T, metrics, metricsAfter, metricsAtPause, tickForSev } from "../../shared/engine";
import type { Command } from "../../shared/room";
import { getScenario, optionScore, SCENARIOS } from "../../shared/scenarios";
import type { Letter, MetricKey, Phase } from "../../shared/types";
import type { PresenterView } from "../../shared/views";
import { FactoryScene } from "../components/FactoryScene";
import { CenterMessage, ConnectionBadge, JoinQr, Logo, Toast } from "../components/ui";
import { useLivePresenter, useRehearsalRoom, type PresenterController } from "../lib/controller";
import { fmt, formatCost, hexA, LETTER_STYLE, METRIC_META, metricText, RISK_COLOR } from "../lib/format";
import { nextHint, stageInfo } from "../lib/phases";
import { displayHost, getPublicOrigin, joinUrl, type PublicOrigin } from "../lib/publicUrl";
import { snapshot, useNow } from "../lib/sim";
import { LAST_PRESENTER_ROOM, load, notesKey, presenterKey, save } from "../lib/storage";

// ───────────────────────────── Entradas ─────────────────────────────

export function LivePresenterPage({ code }: { code: string }) {
  const hasToken = !!load(presenterKey(code));
  useEffect(() => {
    if (hasToken) save(LAST_PRESENTER_ROOM, code);
  }, [code, hasToken]);
  if (!hasToken) {
    return (
      <CenterMessage title="Acesso do apresentador não encontrado">
        <p className="m-0 text-sm leading-relaxed text-muted">
          Este navegador não guarda a credencial privada da sala <b className="mono text-ink">{code}</b>. O controle só funciona no navegador em que a sala foi
          criada. Para acompanhar sem controlar, abra o telão.
        </p>
        <div className="flex flex-wrap justify-center gap-3 text-sm">
          <Link to={`/telao/${code}`}>Abrir telão</Link>
          <Link to="/sala">Criar nova sala</Link>
        </div>
      </CenterMessage>
    );
  }
  return <LiveShell code={code} />;
}

function LiveShell({ code }: { code: string }) {
  const ctrl = useLivePresenter(code);
  if (ctrl.status === "denied")
    return (
      <CenterMessage title="Credencial inválida">
        <p className="m-0 text-sm text-muted">A credencial salva neste navegador não corresponde à sala {code}.</p>
        <Link to="/sala">Criar nova sala</Link>
      </CenterMessage>
    );
  if (ctrl.status === "not_found")
    return (
      <CenterMessage title="Sala não encontrada">
        <p className="m-0 text-sm text-muted">A sala {code} não existe ou expirou.</p>
        <Link to="/sala">Criar nova sala</Link>
      </CenterMessage>
    );
  const pub = getPublicOrigin();
  return <PresenterShell ctrl={ctrl} links={{ screen: `/telao/${code}`, monitor: `/monitor/${code}`, join: joinUrl(pub.origin, code), pub }} />;
}

export function RehearsalPresenterPage() {
  const ctrl = useRehearsalRoom();
  return <PresenterShell ctrl={ctrl} links={{ screen: "/ensaio/telao", monitor: "/ensaio/monitor", join: "", pub: null }} />;
}

interface Links {
  screen: string;
  monitor: string;
  /** URL absoluta de entrada das equipes (mesmo valor no texto e no QR Code). */
  join: string;
  pub: PublicOrigin | null;
}

function PresenterShell({ ctrl, links }: { ctrl: PresenterController; links: Links }) {
  const [toast, setToast] = useState<string | null>(null);
  const v = ctrl.view;
  const run = useCallback(
    async (cmd: Command, expect?: Phase) => {
      const r = await ctrl.command(cmd, expect);
      if (!r.ok && r.message) setToast(r.message);
      return r.ok;
    },
    [ctrl],
  );
  const closeToast = useCallback(() => setToast(null), []);
  if (!v) return <CenterMessage title="Conectando à sala…">{<ConnectionBadge status={ctrl.status} />}</CenterMessage>;
  return (
    <>
      {v.phase === "LOBBY" ? <Lobby ctrl={ctrl} v={v} run={run} links={links} /> : <Central ctrl={ctrl} v={v} run={run} links={links} />}
      <Toast message={toast ?? ctrl.error} onClose={closeToast} />
    </>
  );
}

type Run = (cmd: Command, expect?: Phase) => Promise<boolean>;

function openWindow(url: string) {
  window.open(url, "_blank", "noopener");
}

// ───────────────────────────── Sala (lobby) ─────────────────────────────

/** Aviso sobre o endereço anunciado às equipes (BUG-001). */
function PublicOriginNotice({ pub, url }: { pub: PublicOrigin; url: string }) {
  if (!pub.loopback && !pub.configError) {
    return (
      <div className="self-stretch rounded-[10px] border border-line-2 bg-panel-2 px-4 py-3 text-[13px] leading-normal text-muted">
        Link das equipes: <span className="mono break-all text-ink">{url}</span>
        <br />
        Teste antes: leia o QR Code com um celular conectado ao Wi-Fi da sala.
      </div>
    );
  }
  return (
    <div role="alert" className="self-stretch rounded-[10px] border border-[#B45309] bg-[#1A1405] px-4 py-3 text-[13px] leading-normal text-[#FCD34D]">
      {pub.configError && <p className="m-0 mb-1.5 font-semibold">{pub.configError} Usando a origem atual.</p>}
      {pub.loopback && (
        <>
          <p className="m-0 font-semibold">Endereço local: os celulares não vão conseguir entrar.</p>
          <p className="m-0 mt-1">
            O link <span className="mono break-all">{url}</span> só funciona neste computador. Abra o painel pelo endereço de rede (ex.:{" "}
            <span className="mono">http://192.168.0.10:5173</span>, com <span className="mono">npm run dev -- --host</span>) ou configure{" "}
            <span className="mono">PUBLIC_APP_URL</span>. Veja docs/APRESENTACAO-PRESENCIAL.md.
          </p>
        </>
      )}
    </div>
  );
}

function Lobby({ ctrl, v, run, links }: { ctrl: PresenterController; v: PresenterView; run: Run; links: Links }) {
  const rehearsal = ctrl.kind === "rehearsal";
  const online = v.teams.filter((t) => t.online).length;
  const ready = v.teams.length >= 1;
  const step = (on: boolean, done: boolean) => ({ background: done ? "#14532D" : on ? "#1D4ED8" : "#0B1120", color: done ? "#86EFAC" : on ? "#fff" : "#64748B" });
  const host = links.pub ? displayHost(links.pub.origin) : "";
  const loopback = !!links.pub?.loopback;
  const checks = [
    { title: "Tela estendida ativada", text: "No Windows, tecle Win + P e escolha “Estender”. Painel no notebook, telão no projetor.", done: false },
    { title: "Telão em tela cheia", text: "Abra o telão, arraste a janela para o projetor e pressione F11.", done: false },
    { title: "Equipes conectadas", text: `${v.teams.length} ${v.teams.length === 1 ? "equipe" : "equipes"} na sala · ${online} online.`, done: v.teams.length >= 2 },
    { title: "Roteiro revisado", text: "Consulte a aba Roteiro de cada simulação no painel (ou pratique no modo ensaio).", done: false },
  ];
  return (
    <div className="flex min-h-screen flex-col gap-4 bg-bg p-4 text-ink xl:h-screen xl:p-5">
      <header className="flex min-h-16 shrink-0 flex-wrap items-center gap-4 rounded-xl border border-line bg-panel px-5 py-2">
        <Logo />
        <div>
          <div className="disp text-[19px] font-bold">Sala da apresentação</div>
          <div className="text-xs text-muted">{v.className || "Preparação antes da primeira simulação"}</div>
        </div>
        <PrivateBadge />
        <div className="grow" />
        <ol className="m-0 flex list-none flex-wrap gap-2 p-0 text-[13px]" aria-label="Etapas">
          <li className="rounded-lg px-3 py-2" style={step(false, true)}>
            1 · Criar sala
          </li>
          <li className="rounded-lg px-3 py-2" style={step(!ready, ready)}>
            2 · Equipes entram
          </li>
          <li className="rounded-lg px-3 py-2" style={step(ready, false)}>
            3 · Iniciar rodada
          </li>
        </ol>
        <ConnectionBadge status={ctrl.status} latency={ctrl.latency} />
        <Link to="/" className="text-[13px]">
          Sair
        </Link>
      </header>

      <div className="flex min-h-0 grow flex-col gap-4 xl:flex-row">
        <section aria-label="Acesso das equipes" className="box-border flex shrink-0 flex-col items-center gap-[22px] rounded-[14px] border border-line bg-panel p-7 xl:w-[560px]">
          <div className="flex items-center justify-between self-stretch">
            <span className="text-xs uppercase tracking-[.08em] text-muted">Acesso das equipes</span>
            <span
              className="rounded-full px-2.5 py-1 text-xs font-bold"
              style={rehearsal ? { background: "rgba(245,158,11,.16)", color: "#FCD34D" } : { background: "rgba(59,130,246,.16)", color: "#93C5FD" }}
            >
              {rehearsal ? "MODO ENSAIO" : "MODO APRESENTAÇÃO"}
            </span>
          </div>
          {rehearsal ? (
            <p className="m-0 text-center text-[15px] leading-relaxed text-ink-2">
              No modo ensaio não há celulares: as equipes <b>Atlas</b>, <b>Byte</b> e <b>Cobalto</b> são simuladas e você registra os votos delas pelo painel.
              Nada aqui afeta salas reais.
            </p>
          ) : (
            <>
              <div className={loopback ? "" : "rounded-2xl bg-ink p-[18px]"}>
                <JoinQr url={links.join} loopback={loopback} size={280} label={`QR Code da sala ${v.code}: ${links.join}`} />
              </div>
              <div className="text-center">
                <div className="text-sm text-muted">Código da sala</div>
                <div className="mono text-[56px] font-bold tracking-[.14em]">{v.code}</div>
                <div className="mono text-base text-muted" data-testid="join-host">
                  {host}
                </div>
              </div>
              {links.pub && <PublicOriginNotice pub={links.pub} url={links.join} />}
              <div className="flex items-center gap-3.5 self-stretch rounded-[10px] border border-line-2 bg-panel-2 px-4 py-3.5">
                <div className="grow">
                  <div className="text-[15px] font-semibold">Exibir QR Code no telão</div>
                  <div className="text-[13px] text-muted">Depois que a apresentação começar, o telão mostra só a fábrica</div>
                </div>
                <button
                  onClick={() => run({ type: "toggleQr" })}
                  role="switch"
                  aria-checked={v.showQr}
                  aria-label="Exibir QR Code no telão"
                  className="relative h-[34px] w-[60px] rounded-full border-none p-0"
                  style={{ background: v.showQr ? "#22C55E" : "#33466A" }}
                >
                  <span className="absolute top-1 h-[26px] w-[26px] rounded-full bg-white transition-[left]" style={{ left: v.showQr ? 30 : 4 }} />
                </button>
              </div>
            </>
          )}
        </section>

        <section aria-label="Equipes conectadas" className="box-border flex min-w-0 grow flex-col gap-[18px] rounded-[14px] border border-line bg-panel p-7">
          <div className="flex flex-wrap items-center gap-3.5">
            <h2 className="disp m-0 text-[28px] font-bold">Equipes conectadas</h2>
            <span className="mono text-lg text-muted">
              {online}/{v.teams.length}
            </span>
          </div>
          <TeamTable ctrl={ctrl} v={v} run={run} />
          {v.teams.length === 0 && (
            <div className="flex items-center gap-3 rounded-xl border-[1.5px] border-dashed border-line-3 px-[18px] py-[22px] text-[15px] text-dim">
              <span className="blink h-2 w-2 rounded-full bg-dim" />
              Aguardando equipe pelo código ou QR Code…
            </div>
          )}
          <div className="mt-auto flex flex-wrap items-center gap-5 border-t border-line pt-[18px]">
            <div className="min-w-[260px] grow">
              <div className="text-base font-semibold">
                {v.teams.length === 0 ? "Aguardando a primeira equipe entrar." : `${v.teams.length} ${v.teams.length === 1 ? "equipe pronta" : "equipes prontas"}. Você já pode iniciar ou aguardar as demais.`}
              </div>
              <div className="mt-1 text-[13px] text-muted">Ao iniciar, o telão troca o QR Code pela fábrica e o painel abre a simulação 1. Equipes ainda podem entrar depois.</div>
            </div>
            <button
              onClick={() => run({ type: "startSession" }, "LOBBY")}
              disabled={!ready}
              className="inline-flex h-[60px] items-center justify-center gap-2.5 rounded-xl border-none bg-ok px-7 text-lg font-bold text-[#052E16] hover:bg-[#16A34A]"
            >
              Iniciar apresentação · Simulação 1 →
            </button>
          </div>
        </section>

        <aside className="flex shrink-0 flex-col gap-4 xl:w-[400px]">
          <section className="flex flex-col gap-3 rounded-[14px] border border-line bg-panel p-5">
            <span className="text-xs uppercase tracking-[.08em] text-muted">Telão (segunda tela)</span>
            <div className="box-border flex aspect-video items-center justify-center gap-4 rounded-[10px] border border-line-3 bg-bg p-3.5">
              {v.showQr && !rehearsal ? (
                <>
                  <div className="flex h-[84px] w-[84px] items-center justify-center rounded-md bg-ink">
                    <JoinQr url={links.join} loopback={loopback} size={70} label="Miniatura do QR Code" />
                  </div>
                  <div>
                    <div className="text-[11px] text-muted">Entre com o código</div>
                    <div className="mono text-xl font-bold tracking-[.1em]">{v.code}</div>
                    <div className="mt-1 text-[11px] text-[#4ADE80]">{v.teams.length} equipes na sala</div>
                  </div>
                </>
              ) : (
                <div className="text-center text-[13px] text-muted">{rehearsal ? "Telão do ensaio: abertura e equipes simuladas" : "QR Code oculto · telão mostra a abertura"}</div>
              )}
            </div>
            <button onClick={() => openWindow(links.screen)} className="self-start border-none bg-transparent p-0 text-[13px] text-[#93C5FD] underline">
              Abrir o telão em outra janela ↗
            </button>
          </section>
          <section className="flex grow flex-col gap-3 rounded-[14px] border border-line bg-panel p-5">
            <span className="text-xs uppercase tracking-[.08em] text-muted">Antes de começar</span>
            {checks.map((c) => (
              <div key={c.title} className="flex items-start gap-3 text-sm leading-[1.45]">
                <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" className="mt-px shrink-0">
                  <circle cx="10" cy="10" r="9" fill={c.done ? "#22C55E" : "transparent"} stroke={c.done ? "#22C55E" : "#64748B"} strokeWidth="1.5" />
                  <path d="M6 10.2l2.6 2.6L14 7.4" stroke="#052E16" strokeWidth="2" fill="none" opacity={c.done ? 1 : 0} />
                </svg>
                <span>
                  <b className="font-semibold">{c.title}</b>
                  <br />
                  <span className="text-muted">{c.text}</span>
                </span>
              </div>
            ))}
          </section>
        </aside>
      </div>
    </div>
  );
}

function PrivateBadge() {
  return (
    <span className="flex items-center gap-1.5 whitespace-nowrap rounded-md border border-[#92400E] bg-[rgba(245,158,11,.12)] px-2.5 py-1.5 text-xs font-bold tracking-[.08em] text-[#FCD34D]">
      <svg width="12" height="14" viewBox="0 0 12 14" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6">
        <rect x="1" y="6" width="10" height="7" rx="1.5" />
        <path d="M3.5 6V4a2.5 2.5 0 0 1 5 0v2" />
      </svg>
      PRIVADO · NÃO PROJETAR
    </span>
  );
}

function TeamTable({ ctrl, v, run }: { ctrl: PresenterController; v: PresenterView; run: Run }) {
  const now = Date.now() + ctrl.offset;
  return (
    <div className="flex flex-col gap-2.5">
      {v.teams.map((t) => {
        const code = v.reconnect[t.id];
        return (
          <div key={t.id} className="pop flex flex-wrap items-center gap-3 rounded-xl border border-line-2 bg-panel-2 px-[18px] py-3.5 text-[15px]">
            <span className="disp flex h-10 w-10 items-center justify-center rounded-[10px] text-lg font-bold text-bg" style={{ background: t.color }}>
              {t.initial}
            </span>
            <span className="min-w-[140px] grow text-lg font-semibold">{t.name}</span>
            <span className="flex items-center gap-2 text-sm">
              <span className="h-2 w-2 rounded-full" style={{ background: t.online ? "#22C55E" : "#64748B" }} />
              {t.fake ? "Simulada" : t.online ? "Online" : "Desconectada"}
            </span>
            {!t.fake && (
              <div className="flex items-center gap-2">
                {code ? (
                  <span className="rounded-md bg-[#172554] px-2 py-1 text-xs text-[#BFDBFE]" title="Código válido por 10 minutos, uso único">
                    Código de reconexão: <b className="mono text-sm tracking-[.12em]">{code.code}</b> · expira {Math.max(0, Math.ceil((code.expiresAt - now) / 60000))} min
                  </span>
                ) : (
                  <button onClick={() => run({ type: "issueReconnect", teamId: t.id })} className="rounded-lg border border-line-4 bg-[#1C2940] px-2.5 py-1.5 text-xs text-ink">
                    Trocar celular
                  </button>
                )}
                <button
                  onClick={() => {
                    if (confirm(`Remover ${t.name} da sala? A pontuação dessa equipe será descartada.`)) void run({ type: "removeTeam", teamId: t.id });
                  }}
                  className="rounded-lg border border-[#7F1D1D] bg-transparent px-2.5 py-1.5 text-xs text-[#FCA5A5]"
                  aria-label={`Remover ${t.name}`}
                >
                  Remover
                </button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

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

const ORDER: Phase[] = ["READY", "RUNNING", "WARNING", "CRITICAL_PAUSED", "VOTING_OPEN", "VOTING_CLOSED", "RESULTS", "CONSEQUENCES", "EXPLANATION", "RESUMING", "SCENARIO_COMPLETED"];
const after = (p: Phase, ref: Phase) => ORDER.indexOf(p) >= ORDER.indexOf(ref);

function Central({ ctrl, v, run, links }: { ctrl: PresenterController; v: PresenterView; run: Run; links: Links }) {
  const [tab, setTab] = useState<TabId>("visao");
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
  const votedCount = v.votedCount;
  const teamsTotal = v.teams.length;

  const ph = v.phase;
  type Ctl = { key: string; label: string; desc: string; cmd: Command; off: boolean; tone?: "primary" | "go" | "danger"; expect?: Phase; confirm?: string };
  const controls: Ctl[] = [
    { key: "start", label: "▶ Iniciar simulação", desc: "Fábrica começa a operar", cmd: { type: "start" }, off: ph !== "READY", tone: "primary", expect: "READY" },
    { key: "pause", label: "❚❚ Pausar", desc: "Congela fábrica e telão", cmd: { type: "pause" }, off: !(["RUNNING", "WARNING", "RESUMING"].includes(ph) && !manual) },
    ph === "EXPLANATION"
      ? { key: "resumeFactory", label: "Retomar simulação", desc: "Fábrica continua com a decisão", cmd: { type: "resumeFactory" }, off: false, tone: "primary", expect: "EXPLANATION" }
      : { key: "resume", label: "Retomar simulação", desc: "Continua de onde parou", cmd: { type: "resume" }, off: !manual },
    { key: "restart", label: "↺ Reiniciar cenário", desc: "Volta ao estado inicial", cmd: { type: "restartScenario" }, off: ph === "READY", confirm: "Reiniciar este cenário? Votos e pontos desta rodada serão descartados." },
    { key: "open", label: "Abrir votação", desc: "Libera alternativas nos celulares", cmd: { type: "openVoting" }, off: ph !== "CRITICAL_PAUSED", tone: "primary", expect: "CRITICAL_PAUSED" },
    {
      key: "close",
      label: "Encerrar votação",
      desc: `Trava os votos (${votedCount}/${teamsTotal})`,
      cmd: { type: "closeVoting" },
      off: ph !== "VOTING_OPEN",
      tone: "primary",
      expect: "VOTING_OPEN",
      ...(votedCount < teamsTotal ? { confirm: `Apenas ${votedCount} de ${teamsTotal} equipes votaram. Equipes sem voto ficam com 0 ponto nesta rodada. Encerrar mesmo assim?` } : {}),
    },
    { key: "reveal", label: "Revelar decisões", desc: "Telão mostra votos das equipes", cmd: { type: "reveal" }, off: ph !== "VOTING_CLOSED", tone: "primary", expect: "VOTING_CLOSED" },
    { key: "cons", label: "Mostrar consequências", desc: "Telão mostra efeitos e pontos", cmd: { type: "showConsequences" }, off: ph !== "RESULTS", tone: "primary", expect: "RESULTS" },
    { key: "explain", label: "Exibir explicação", desc: "Envia o aprendizado ao telão", cmd: { type: "showExplanation" }, off: ph !== "CONSEQUENCES", tone: "primary", expect: "CONSEQUENCES" },
    {
      key: "next",
      label: last ? "Finalizar e ranking" : "Próxima simulação →",
      desc: last ? "Abre o encerramento" : `Cenário ${(remaining.find((i) => i > v.scenario) ?? remaining[0] ?? 0) + 1} · ${getScenario(remaining.find((i) => i > v.scenario) ?? remaining[0] ?? 0).short}`,
      cmd: { type: "next" },
      off: !["EXPLANATION", "RESUMING", "SCENARIO_COMPLETED"].includes(ph),
      tone: "go",
      expect: ph,
    },
    { key: "skip", label: "⏩ Avançar ao crítico", desc: "Pula para perto do limite", cmd: { type: "skipToCritical" }, off: !(ph === "READY" || ((ph === "RUNNING" || ph === "WARNING") && snap.t < CRIT_T - 6)) },
  ];
  // próxima ação recomendada (destacada)
  const recommended: Record<Phase, string | null> = {
    LOBBY: null,
    READY: "start",
    RUNNING: manual ? "resume" : null,
    WARNING: manual ? "resume" : null,
    CRITICAL_PAUSED: "open",
    VOTING_OPEN: votedCount >= teamsTotal && teamsTotal > 0 ? "close" : null,
    VOTING_CLOSED: "reveal",
    RESULTS: "cons",
    CONSEQUENCES: "explain",
    EXPLANATION: "resumeFactory",
    RESUMING: manual ? "resume" : "next",
    SCENARIO_COMPLETED: "next",
    SESSION_COMPLETED: null,
  };
  const recKey = recommended[ph];

  const exec = async (c: Ctl) => {
    if (c.confirm && !confirm(c.confirm)) return;
    await run(c.cmd, c.expect);
  };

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
          <button className="rounded-lg border border-line-3 bg-transparent px-3 py-2 text-[13px] font-medium text-ink-2 hover:border-info" onClick={() => openWindow(links.screen)}>
            Abrir telão ↗
          </button>
          <button className="rounded-lg border border-line-3 bg-transparent px-3 py-2 text-[13px] font-medium text-ink-2 hover:border-info" onClick={() => openWindow(links.monitor)}>
            Fábrica ↗
          </button>
        </nav>
      </header>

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
          <MiniMonitor v={v} snap={snap} run={run} links={links} />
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

      {!isSessionDone && (
        // sticky: em notebook/tablet (página com rolagem) a próxima ação continua sempre à vista
        <section
          aria-label="Controles da apresentação"
          className="z-20 box-border flex shrink-0 sm:sticky sm:bottom-0 flex-col gap-2.5 rounded-xl border border-line bg-panel px-4 py-3 shadow-[0_-8px_24px_rgba(7,12,23,.85)]"
        >
          <div className="flex flex-wrap items-center gap-3 text-[13px]">
            <span className="text-[11px] uppercase tracking-[.08em] text-muted">Próxima ação recomendada</span>
            <span className="rounded-md bg-[#172554] px-2 py-1 font-semibold text-ink" aria-live="polite">
              ➜ {nextHint(ph, manual, last)}
            </span>
            <div className="grow" />
            <span className="text-dim">Botões desabilitados não se aplicam à etapa atual</span>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-11">
            {controls.map((c) => {
              const isRec = c.key === recKey && !c.off;
              const prim = c.tone === "primary" && !c.off;
              const go = c.tone === "go" && !c.off;
              return (
                <button
                  key={c.key}
                  onClick={() => exec(c)}
                  disabled={c.off}
                  className="relative flex min-h-[54px] flex-col items-start justify-center gap-[3px] rounded-[10px] border-[1.5px] px-2.5 py-1.5 text-left 2xl:min-h-[64px] 2xl:px-3 2xl:py-2"
                  style={{
                    background: go ? "#22C55E" : prim ? "#1D4ED8" : "#1C2940",
                    borderColor: isRec ? "#FDE68A" : go ? "#22C55E" : prim ? "#3B82F6" : "#33466A",
                    color: go ? "#052E16" : "#F8FAFC",
                    boxShadow: isRec ? "0 0 0 3px rgba(253,230,138,.35)" : "none",
                  }}
                >
                  {isRec && <span className="absolute -top-2.5 right-2 rounded bg-[#FDE68A] px-1.5 text-[9px] font-bold tracking-[.08em] text-[#1A1405]">PRÓXIMO</span>}
                  <span className="text-[13px] font-bold leading-tight 2xl:text-sm">{c.label}</span>
                  <span className="text-[11px] leading-snug" style={{ color: go ? "#14532D" : prim ? "#BFDBFE" : "#94A3B8" }}>
                    {c.desc}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}

function TeamsPanel({ ctrl, v, run }: { ctrl: PresenterController; v: PresenterView; run: Run }) {
  const rehearsal = ctrl.kind === "rehearsal";
  const ph = v.phase;
  const votes = v.votedCount;
  const total = v.teams.length;
  const pct = total ? (votes / total) * 100 : 0;
  const [manage, setManage] = useState(false);
  return (
    <section aria-label="Equipes" className="flex min-h-0 grow flex-col gap-2.5 rounded-xl border border-line bg-panel p-3.5">
      <div className="flex items-center justify-between">
        <span className="text-[11px] uppercase tracking-[.08em] text-muted">Equipes</span>
        <span className="mono text-xs" style={{ color: votes === total && total > 0 ? "#4ADE80" : "#94A3B8" }}>
          {votes}/{total} votos
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded bg-bg">
        <div className="bar h-1.5 bg-info" style={{ width: `${pct}%` }} />
      </div>
      <div className="scroll flex min-h-[76px] shrink flex-col gap-2 overflow-y-auto">
        {v.teams.map((t) => {
          let vLabel = "Aguardando rodada";
          let vColor = "#64748B";
          if (ph === "VOTING_OPEN") {
            vLabel = t.voted ? "Voto recebido" : "Votando…";
            vColor = t.voted ? "#4ADE80" : "#FCD34D";
          } else if (v.privateVotes) {
            const l = v.privateVotes[t.id];
            vLabel = l ? `Votou ${l}` : "Sem voto";
            vColor = l ? "#C4B5FD" : "#F87171";
          }
          return (
            <div key={t.id} className="flex flex-col gap-1.5 rounded-[10px] border border-line-2 bg-panel-2 px-3 py-2.5">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full" style={{ background: t.online ? "#22C55E" : "#64748B" }} aria-hidden="true" />
                <span className="grow text-sm font-semibold">{t.name}</span>
                <span className="mono text-[13px] text-ink-2">{t.total} pts</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-muted">{t.fake ? "Equipe simulada" : t.online ? `Conectada${ctrl.latency != null ? "" : ""}` : "Desconectada"}</span>
                <span className="font-semibold" style={{ color: vColor }}>
                  {vLabel}
                </span>
              </div>
              {rehearsal && ph === "VOTING_OPEN" && !t.voted && (
                <div className="flex gap-1.5" role="group" aria-label={`Registrar voto simulado de ${t.name}`}>
                  {(["A", "B", "C"] as Letter[]).map((l) => (
                    <button
                      key={l}
                      onClick={() => run({ type: "fakeVote", teamId: t.id, letter: l })}
                      className="h-8 grow rounded-md border text-xs font-bold"
                      style={{ background: LETTER_STYLE[l].bg, color: LETTER_STYLE[l].ink, borderColor: LETTER_STYLE[l].border }}
                    >
                      {l}
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
      {rehearsal && ph === "VOTING_OPEN" && (
        <button onClick={() => run({ type: "autoFakeVotes" })} className="h-10 rounded-lg border border-info bg-[#172554] text-[13px] font-semibold text-[#BFDBFE]">
          Gerar votos simulados
        </button>
      )}
      {!rehearsal && (
        <button onClick={() => setManage((m) => !m)} className="self-start border-none bg-transparent p-0 text-xs text-[#93C5FD] underline">
          {manage ? "Fechar gerenciamento" : "Gerenciar equipes (trocar celular, remover)"}
        </button>
      )}
      {manage && <TeamTable ctrl={ctrl} v={v} run={run} />}
      <div className="text-[11px] leading-snug text-dim">
        {rehearsal ? "Modo ensaio: sem celulares. Votos e equipes são simulados." : "Modo apresentação: votos chegam dos celulares em tempo real e ficam ocultos até o encerramento."}
      </div>
    </section>
  );
}

function MiniMonitor({ v, snap, run, links }: { v: PresenterView; snap: ReturnType<typeof snapshot>; run: Run; links: Links }) {
  const sc = getScenario(v.scenario);
  const keys: MetricKey[] = [...sc.alertMetrics.slice(0, 3), "eff"].filter((k, i, a) => a.indexOf(k) === i).slice(0, 4) as MetricKey[];
  if (keys.length < 4) keys.push("rate");
  const pause = metricsAtPause(v.scenario);
  const start = metrics(v.scenario, 0, 0);
  const progress = snap.ready ? 0 : v.sim.stage === "post" ? 100 : Math.min(100, (snap.t / CRIT_T) * 100);
  const pColor = progress >= 100 ? "#EF4444" : snap.t > 25 ? "#F59E0B" : "#22C55E";
  return (
    <section aria-label="Monitor da fábrica" className="flex flex-col gap-2.5 rounded-xl border border-line bg-panel px-4 py-3.5">
      <div className="flex items-center justify-between">
        <span className="text-[11px] uppercase tracking-[.08em] text-muted">Monitor da fábrica · {clockLabel(snap.t)}</span>
        <button onClick={() => openWindow(links.monitor)} className="border-none bg-transparent p-0 text-xs text-[#93C5FD] underline">
          abrir dashboard
        </button>
      </div>
      <div className="overflow-hidden rounded-lg border border-line-2">
        <FactoryScene
          scenario={v.scenario}
          sev={snap.sev}
          t={snap.t}
          ctx={snap.ctx}
          states={snap.states}
          m={snap.m}
          running={snap.running}
          ready={snap.ready}
          highlight={["CRITICAL_PAUSED", "VOTING_OPEN", "VOTING_CLOSED"].includes(v.phase)}
          height={190}
        />
      </div>
      <div className="grid grid-cols-2 gap-2">
        {keys.map((k) => {
          const val = snap.m[k];
          const meta = METRIC_META[k];
          const range = pause[k] - start[k];
          const frac = range === 0 ? 0 : (val - start[k]) / range;
          const color = frac > 0.85 ? "#F87171" : frac > 0.3 ? "#FBBF24" : "#F8FAFC";
          return (
            <div key={k} className="rounded-lg border bg-panel-2 px-3 py-2.5" style={{ borderColor: frac > 0.85 ? "#7F1D1D" : "#1E2B44" }}>
              <div className="text-[11px] text-muted">{meta.label}</div>
              <div className="mono text-xl font-bold" style={{ color }}>
                {metricText(k, val)}
              </div>
            </div>
          );
        })}
      </div>
      <div>
        <div className="mb-1 flex justify-between text-[11px] text-muted">
          <span>Evolução do cenário</span>
          <span className="mono">{snap.ready ? "aguardando início" : v.sim.stage === "post" ? `recuperação ${Math.round((snap.rt / 40) * 100)}%` : progress >= 100 ? "limite atingido" : `${fmt(progress)}%`}</span>
        </div>
        <div className="relative h-2 overflow-hidden rounded-md bg-bg">
          <div className="bar h-2" style={{ width: `${progress}%`, background: pColor }} />
        </div>
        <div className="mt-1 flex justify-between text-[10px] text-dim">
          <span>normal</span>
          <span>anomalia</span>
          <span>limite crítico</span>
        </div>
      </div>
      <div className="flex items-center gap-2 text-xs text-muted">
        <label htmlFor="velocidade">Velocidade</label>
        <select
          id="velocidade"
          value={v.sim.speed}
          onChange={(e) => run({ type: "setSpeed", speed: e.target.value as "lenta" | "normal" | "rapida" | "turbo" })}
          className="rounded-md border border-line-3 bg-bg px-2 py-1 text-xs text-ink"
        >
          <option value="lenta">Lenta</option>
          <option value="normal">Normal</option>
          <option value="rapida">Rápida</option>
          <option value="turbo">Acelerada ×3</option>
        </select>
      </div>
    </section>
  );
}

function Notes({ code, scenario }: { code: string; scenario: number }) {
  const key = notesKey(code, scenario);
  const [text, setText] = useState(() => load(key) ?? getScenario(scenario).defaultNote);
  useEffect(() => setText(load(key) ?? getScenario(scenario).defaultNote), [key, scenario]);
  return (
    <section aria-label="Anotações privadas" className="flex min-h-[140px] grow flex-col gap-2 rounded-xl border border-line bg-panel px-4 py-3.5">
      <label htmlFor="notas" className="text-[11px] uppercase tracking-[.08em] text-muted">
        Anotações privadas · cenário {scenario + 1} <span className="normal-case tracking-normal text-dim">(salvas só neste navegador)</span>
      </label>
      <textarea
        id="notas"
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          save(key, e.target.value);
        }}
        className="grow resize-none rounded-lg border border-line-3 bg-bg p-3 text-sm leading-normal text-[#E2E8F0]"
      />
    </section>
  );
}

// ───────────────────────────── Abas ─────────────────────────────

function Card({ title, color = "#93C5FD", children, className = "" }: { title: string; color?: string; children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-[10px] border border-line-2 bg-panel-2 px-[18px] py-4 ${className}`}>
      <div className="mb-2 text-xs font-bold uppercase tracking-[.06em]" style={{ color }}>
        {title}
      </div>
      {children}
    </div>
  );
}

function TabOverview({ v, stage }: { v: PresenterView; stage: ReturnType<typeof stageInfo> }) {
  const sc = getScenario(v.scenario);
  const occurred = after(v.phase, "CRITICAL_PAUSED");
  const start = metrics(v.scenario, 0, 0);
  const pause = metricsAtPause(v.scenario);
  const lim = (k: MetricKey) => {
    if (k === sc.focus.key) return `atenção ${fmt(sc.focus.warn)}${sc.focus.unit === "%" ? "%" : " " + sc.focus.unit} · crítico ${fmt(sc.focus.limit)}${sc.focus.unit === "%" ? "%" : " " + sc.focus.unit}`;
    if (k === "eff") return "meta ≥ 88%";
    if (k === "qual") return "meta ≥ 96%";
    if (k === "vib") return "normal até 4,5 mm/s";
    if (k === "pedidos") return "normal até 10";
    if (k === "risco") return "crítico acima de 70";
    if (k === "latency") return "normal até 40 ms";
    if (k === "down") return "e aumentando";
    return "";
  };
  const tl = [sc.events[0]!, sc.events[1]!, sc.events[3]!, sc.events[4]!];
  const tlColor = ["#3B82F6", "#F59E0B", "#F59E0B", "#EF4444"];
  return (
    <div className="fade flex flex-col gap-[18px]">
      <section
        aria-label="Entenda o que aconteceu"
        className="flex flex-col gap-3 rounded-xl border-[1.5px] px-[18px] py-4"
        style={occurred ? { background: "rgba(239,68,68,.07)", borderColor: "#7F1D1D" } : { background: "#0F182B", borderColor: "#26354F" }}
      >
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-bold tracking-[.08em]" style={{ color: occurred ? "#FCA5A5" : "#93C5FD" }}>
            ENTENDA O QUE ACONTECEU
          </span>
          <span className="mono rounded-md bg-bg px-2 py-0.5 text-xs text-ink-2">{sc.area}</span>
          <div className="grow" />
          <span className="text-xs text-muted">{occurred ? "Situação ocorrida · simulação pausada · consulte antes de abrir a votação" : "Prévia · a situação ainda não ocorreu nesta simulação"}</span>
        </div>
        <p className="m-0 text-base leading-[1.55]">{sc.understand}</p>
        <div className="grid gap-2.5 md:grid-cols-3">
          {sc.alertMetrics.map((k) => (
            <div key={k} className="rounded-lg bg-bg px-3 py-2.5">
              <div className="text-xs text-muted">{METRIC_META[k].label}</div>
              <div className="mono text-[17px] font-bold">
                <span className="text-muted">{metricText(k, start[k])}</span> → <span className="text-[#F87171]">{metricText(k, pause[k])}</span>
              </div>
              <div className="text-[11px] text-muted">{lim(k)}</div>
            </div>
          ))}
        </div>
        <ol aria-label="Histórico da evolução" className="m-0 grid list-none gap-2.5 p-0 md:grid-cols-4">
          {tl.map((e, i) => (
            <li key={e[2]} className="pt-1.5 text-[13px] leading-[1.4]" style={{ borderTop: `3px solid ${tlColor[i]}` }}>
              <span className="mono text-xs text-muted">{clockLabel(tickForSev(e[0]), false)}</span>
              <br />
              {e[2]}
            </li>
          ))}
        </ol>
      </section>
      <div className="grid gap-4 md:grid-cols-2">
        <Card title="Objetivo de aprendizagem">
          <p className="m-0 text-base leading-[1.55]">{sc.objective}</p>
        </Card>
        <Card title="Resumo do problema">
          <p className="m-0 text-base leading-[1.55]">{sc.summary}</p>
        </Card>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <div>
          <div className="mb-2.5 text-xs uppercase tracking-[.06em] text-muted">Tecnologias envolvidas</div>
          <div className="flex flex-wrap gap-2">
            {sc.tech.map((t) => (
              <span key={t.name} className="rounded-lg border border-[#1E40AF] bg-[#172554] px-3 py-2 text-sm text-[#BFDBFE]">
                {t.name}
              </span>
            ))}
          </div>
        </div>
        <div>
          <div className="mb-2.5 text-xs uppercase tracking-[.06em] text-muted">Indicadores afetados · {sc.equip}</div>
          <div className="flex flex-wrap gap-2">
            {sc.affected.map((a) => (
              <span key={a} className="rounded-lg border border-line-3 bg-bg px-3 py-2 text-sm">
                {a}
              </span>
            ))}
          </div>
        </div>
        <div>
          <div className="mb-2.5 text-xs uppercase tracking-[.06em] text-muted">Estado atual da simulação</div>
          <div className="rounded-[10px] border bg-bg px-3.5 py-3" style={{ borderColor: stage.color }}>
            <div className="text-base font-bold" style={{ color: stage.color }}>
              {stage.label}
            </div>
            <div className="mt-1 text-[13px] text-muted">{stage.hint}</div>
          </div>
        </div>
      </div>
      <div>
        <div className="mb-2.5 text-xs uppercase tracking-[.06em] text-muted">Como o problema evolui na tela</div>
        <div className="grid gap-2.5 md:grid-cols-2 2xl:grid-cols-4">
          {sc.problem.signals.map((s) => (
            <div key={s} className="flex gap-2.5 rounded-[10px] border border-line-2 bg-panel-2 px-3.5 py-3">
              <span className="font-bold text-warn">▲</span>
              <span className="text-sm leading-[1.45]">{s}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function TabProblem({ v }: { v: PresenterView }) {
  const p = getScenario(v.scenario).problem;
  return (
    <div className="fade grid gap-4 md:grid-cols-2">
      <Card title="O que está acontecendo na fábrica" className="md:col-span-2">
        <p className="m-0 text-[17px] leading-[1.55]">{p.what}</p>
      </Card>
      <Card title="Como o problema surgiu">
        <p className="m-0 text-[15px] leading-[1.55]">{p.how}</p>
      </Card>
      <Card title="Como interpretar os gráficos">
        <p className="m-0 text-[15px] leading-[1.55]">{p.charts}</p>
      </Card>
      <Card title="Sinais nos indicadores" color="#FCD34D">
        <ul className="m-0 flex flex-col gap-2 pl-[18px] text-[15px] leading-[1.45]">
          {p.signals.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      </Card>
      <Card title="Possíveis causas">
        <ul className="m-0 flex flex-col gap-2 pl-[18px] text-[15px] leading-[1.45]">
          {p.causes.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      </Card>
      <div className="rounded-[10px] border border-[#7F1D1D] bg-[#1A1420] px-[18px] py-4 md:col-span-2">
        <div className="mb-2.5 text-xs font-bold uppercase tracking-[.06em] text-[#FCA5A5]">Riscos e consequências</div>
        <div className="grid gap-2.5 md:grid-cols-2 2xl:grid-cols-4">
          {p.risks.map((x) => (
            <div key={x} className="rounded-lg bg-[rgba(239,68,68,.08)] px-3 py-2.5 text-sm leading-[1.45]">
              {x}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function TabTech({ v }: { v: PresenterView }) {
  const sc = getScenario(v.scenario);
  return (
    <div className="fade flex flex-col gap-3.5">
      {sc.tech.map((t) => (
        <article key={t.name} className="grid gap-[18px] rounded-xl border border-line-2 bg-panel-2 px-5 py-[18px] lg:grid-cols-[240px_repeat(2,minmax(0,1fr))]">
          <div>
            <div className="disp text-xl font-bold text-[#BFDBFE]">{t.name}</div>
            <p className="mb-0 mt-2 text-sm leading-normal text-ink-2">
              <b>Definição:</b> {t.what}
            </p>
          </div>
          <div className="flex flex-col gap-3">
            <div>
              <div className="text-[11px] uppercase tracking-[.06em] text-muted">Como funciona</div>
              <p className="mb-0 mt-1 text-sm leading-normal">{t.how}</p>
            </div>
            <div>
              <div className="text-[11px] uppercase tracking-[.06em] text-muted">Aplicação industrial</div>
              <p className="mb-0 mt-1 text-sm leading-normal">{t.industry}</p>
            </div>
          </div>
          <div className="flex flex-col gap-3">
            <div>
              <div className="text-[11px] uppercase tracking-[.06em] text-[#FCD34D]">Relação com esta situação</div>
              <p className="mb-0 mt-1 text-sm leading-normal">{t.relation}</p>
            </div>
            <div>
              <div className="text-[11px] uppercase tracking-[.06em] text-muted">Exemplo prático</div>
              <p className="mb-0 mt-1 text-sm leading-normal">{t.example}</p>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}

function TabOptions({ v }: { v: PresenterView }) {
  const sc = getScenario(v.scenario);
  return (
    <div className="fade flex flex-col gap-3.5">
      <div className="grid gap-3.5 lg:grid-cols-3">
        {sc.options.map((o) => {
          const rec = o.letter === sc.recommended;
          const rc = RISK_COLOR[o.risk]!;
          return (
            <article key={o.letter} className="flex flex-col gap-3 rounded-xl border-[1.5px] bg-panel-2 px-[18px] py-4" style={{ borderColor: rec ? "#166534" : "#1E2B44" }}>
              <div className="flex items-center gap-2.5">
                <span className="disp flex h-9 w-9 items-center justify-center rounded-[9px] text-lg font-bold" style={{ background: rec ? "#14532D" : "#1C2940", color: rec ? "#86EFAC" : "#CBD5E1" }}>
                  {o.letter}
                </span>
                <span className="text-xs font-bold uppercase tracking-[.06em]" style={{ color: rc }}>
                  Risco {o.risk}
                </span>
                <div className="grow" />
                {rec && <span className="rounded-md bg-[rgba(34,197,94,.15)] px-2 py-1 text-[11px] font-bold tracking-[.06em] text-[#4ADE80]">RECOMENDADA</span>}
              </div>
              <div className="text-[17px] font-bold leading-[1.3]">{o.text}</div>
              <p className="m-0 text-sm leading-normal text-ink-2">{o.consequence}</p>
              <div>
                <div className="mb-1 text-[11px] uppercase tracking-[.06em] text-[#4ADE80]">Vantagens</div>
                <ul className="m-0 pl-[18px] text-[13px] leading-normal">
                  {o.pros.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              </div>
              <div>
                <div className="mb-1 text-[11px] uppercase tracking-[.06em] text-[#F87171]">Desvantagens e prejuízos</div>
                <ul className="m-0 pl-[18px] text-[13px] leading-normal">
                  {o.cons.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              </div>
              <div className="text-[12px] text-muted">
                Parada: {o.downtime} · Custo simulado: {formatCost(o.costK)}
              </div>
              <div className="mt-auto flex items-center justify-between border-t border-line-2 pt-2.5">
                <span className="text-xs text-muted">Pontuação da decisão</span>
                <span className="mono text-lg font-bold" style={{ color: rc }}>
                  {optionScore(v.scenario, o.letter)} pts
                </span>
              </div>
            </article>
          );
        })}
      </div>
      <div className="rounded-xl border border-[#166534] bg-[rgba(34,197,94,.08)] px-[18px] py-4">
        <div className="mb-1.5 text-xs font-bold uppercase tracking-[.06em] text-[#4ADE80]">Justificativa da recomendação · alternativa {sc.recommended}</div>
        <p className="m-0 text-base leading-[1.55]">{sc.recJust}</p>
      </div>
    </div>
  );
}

function TabScript({ v }: { v: PresenterView }) {
  const s = getScenario(v.scenario).script;
  const sc = getScenario(v.scenario);
  return (
    <div className="fade grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
      <div className="flex flex-col gap-3.5">
        <Card title="1 · Fala sugerida para abrir a situação">
          <p className="disp m-0 text-[21px] font-medium leading-[1.45]">{s.intro}</p>
        </Card>
        <Card title="3 · Explicação das tecnologias">
          <p className="m-0 text-base leading-[1.55]">{s.techExplain}</p>
        </Card>
        <Card title="4 · Interpretação dos gráficos">
          <p className="m-0 text-base leading-[1.55]">{sc.problem.charts}</p>
        </Card>
        <Card title="6 · Como apresentar o resultado">
          <p className="m-0 text-base leading-[1.55]">{s.resultHow}</p>
        </Card>
        <div className="rounded-xl border border-[#1E40AF] bg-[rgba(59,130,246,.1)] px-5 py-[18px]">
          <div className="mb-2 text-xs font-bold uppercase tracking-[.06em] text-[#93C5FD]">7 · Conclusão educativa</div>
          <p className="disp m-0 text-[19px] font-medium leading-[1.45]">{s.summary}</p>
        </div>
      </div>
      <div className="flex flex-col gap-3.5">
        <Card title="2 · Perguntas para a turma" color="#FCD34D">
          <ol className="m-0 flex flex-col gap-2.5 pl-5 text-base leading-[1.45]">
            {s.questions.map((q) => (
              <li key={q}>{q}</li>
            ))}
          </ol>
        </Card>
        <Card title="5 · Pontos que devem ser destacados" color="#4ADE80">
          <ul className="m-0 flex flex-col gap-2.5 pl-5 text-base leading-[1.45]">
            {s.highlights.map((h) => (
              <li key={h}>{h}</li>
            ))}
          </ul>
        </Card>
        <Card title="Explicação das respostas" color="#C4B5FD">
          <ul className="m-0 flex flex-col gap-2 pl-5 text-sm leading-[1.45]">
            {sc.options.map((o) => (
              <li key={o.letter}>
                <b>{o.letter}.</b> {o.fx}
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}

function TabResults({ v, run, teamName }: { v: PresenterView; run: Run; teamName: Record<string, string> }) {
  const sc = getScenario(v.scenario);
  const shown = !!v.privateVotes;
  const pause = metricsAtPause(v.scenario);
  const afterM = { A: metricsAfter(v.scenario, "A"), B: metricsAfter(v.scenario, "B"), C: metricsAfter(v.scenario, "C") };
  const rows: { ind: string; before: string; a: string; b: string; c: string }[] = [
    ...sc.outcomeMetrics.map((k) => ({
      ind: METRIC_META[k].label,
      before: metricText(k, pause[k]),
      a: metricText(k, afterM.A[k]),
      b: metricText(k, afterM.B[k]),
      c: metricText(k, afterM.C[k]),
    })),
    { ind: "Tempo de parada", before: "—", a: sc.options[0].downtime, b: sc.options[1].downtime, c: sc.options[2].downtime },
    { ind: "Custo simulado", before: "—", a: formatCost(sc.options[0].costK), b: formatCost(sc.options[1].costK), c: formatCost(sc.options[2].costK) },
  ];
  return (
    <div className="fade flex flex-col gap-4">
      {!shown ? (
        <div className="flex items-center gap-4 rounded-xl border border-dashed border-line-4 bg-panel-2 p-[22px]">
          <svg width="28" height="32" viewBox="0 0 12 14" aria-hidden="true" fill="none" stroke="#94A3B8" strokeWidth="1.2">
            <rect x="1" y="6" width="10" height="7" rx="1.5" />
            <path d="M3.5 6V4a2.5 2.5 0 0 1 5 0v2" />
          </svg>
          <div>
            <div className="text-[17px] font-bold">Decisões das equipes ocultas</div>
            <div className="mt-1 text-sm text-muted">
              Elas aparecem aqui quando a votação for encerrada. O telão só mostra depois que você clicar em “Revelar decisões”. Votos recebidos: {v.votedCount} de {v.teams.length}.
            </div>
          </div>
        </div>
      ) : (
        <div className="grid gap-3.5 md:grid-cols-2 2xl:grid-cols-3">
          {v.teams.map((t) => {
            const l = v.privateVotes?.[t.id];
            const o = l ? sc.options.find((x) => x.letter === l)! : null;
            const color = o ? RISK_COLOR[o.risk]! : "#64748B";
            return (
              <div key={t.id} className="flex flex-col gap-2 rounded-xl border-[1.5px] bg-panel-2 px-[18px] py-4" style={{ borderColor: color }}>
                <div className="flex items-center justify-between">
                  <span className="text-base font-bold">{teamName[t.id]}</span>
                  <span className="mono text-xl font-bold" style={{ color }}>
                    +{l ? optionScore(v.scenario, l) : 0}
                  </span>
                </div>
                <div className="text-sm">{o ? <><b>{o.letter}.</b> {o.text}</> : <i className="text-muted">Sem voto registrado nesta rodada</i>}</div>
                {o && <div className="text-[13px] leading-[1.45] text-muted">{o.consequence}</div>}
              </div>
            );
          })}
        </div>
      )}
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="overflow-x-auto rounded-xl border border-line-2 bg-panel-2 px-[18px] py-4">
          <div className="mb-2.5 text-xs font-bold uppercase tracking-[.06em] text-[#93C5FD]">Indicadores antes e depois (comparação)</div>
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="text-left text-muted">
                <th className="px-1.5 py-2 font-medium">Indicador</th>
                <th className="px-1.5 py-2 font-medium">Na pausa</th>
                <th className="px-1.5 py-2 font-medium text-[#4ADE80]">Após A</th>
                <th className="px-1.5 py-2 font-medium text-[#FCD34D]">Após B</th>
                <th className="px-1.5 py-2 font-medium text-[#F87171]">Após C</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((b) => (
                <tr key={b.ind} className="border-t border-line-2">
                  <td className="px-1.5 py-2.5">{b.ind}</td>
                  <td className="mono px-1.5 py-2.5 text-[#F87171]">{b.before}</td>
                  <td className="mono px-1.5 py-2.5">{b.a}</td>
                  <td className="mono px-1.5 py-2.5">{b.b}</td>
                  <td className="mono px-1.5 py-2.5">{b.c}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex flex-col gap-2.5 rounded-xl border border-line-2 bg-panel-2 px-[18px] py-4">
          <div className="text-xs font-bold uppercase tracking-[.06em] text-[#93C5FD]">Pontuação por decisão</div>
          {sc.options.map((o) => (
            <div key={o.letter} className="flex items-center gap-2.5 text-[13px]">
              <span className="w-[18px] font-bold">{o.letter}</span>
              <div className="h-2.5 grow overflow-hidden rounded-md bg-bg">
                <div className="h-2.5" style={{ width: `${optionScore(v.scenario, o.letter)}%`, background: RISK_COLOR[o.risk] }} />
              </div>
              <span className="mono w-[54px] text-right">{optionScore(v.scenario, o.letter)} pts</span>
            </div>
          ))}
          <div className="text-xs leading-[1.45] text-muted">
            Produtividade, custo, qualidade e segurança valem até 25 pontos cada. Decisões perigosas zeram o componente de segurança. Equipe sem voto recebe 0 ponto.
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-[18px] rounded-xl border border-[#1E40AF] bg-[rgba(59,130,246,.1)] px-[18px] py-4">
        <div className="min-w-[260px] grow">
          <div className="mb-1.5 text-xs font-bold uppercase tracking-[.06em] text-[#93C5FD]">Explicação final</div>
          <p className="m-0 text-base leading-normal">{sc.final}</p>
        </div>
        <button onClick={() => run({ type: "reveal" }, "VOTING_CLOSED")} disabled={v.phase !== "VOTING_CLOSED"} className="h-12 whitespace-nowrap rounded-[10px] border-none bg-info px-[18px] text-sm font-bold text-white">
          Revelar decisões no telão
        </button>
        <button
          onClick={() => run({ type: "showExplanation" }, "CONSEQUENCES")}
          disabled={v.phase !== "CONSEQUENCES"}
          className="h-12 whitespace-nowrap rounded-[10px] border border-info bg-transparent px-[18px] text-sm font-bold text-[#BFDBFE]"
        >
          Exibir explicação no telão
        </button>
      </div>
    </div>
  );
}

function SessionSummary({ v, run }: { v: PresenterView; run: Run }) {
  return (
    <div className="scroll flex flex-col gap-5 overflow-y-auto p-7">
      <div>
        <div className="text-sm font-bold tracking-[.12em] text-[#93C5FD]">ENCERRAMENTO · {v.history.length} DE 5 SIMULAÇÕES CONCLUÍDAS</div>
        <h1 className="disp mb-0 mt-1.5 text-[40px] font-bold">Ranking final das fábricas</h1>
        <p className="text-muted">O telão está exibindo o ranking final e o resumo educativo.</p>
      </div>
      <ol className="m-0 flex list-none flex-col gap-3 p-0">
        {v.teams.map((t) => (
          <li key={t.id} className="flex items-center gap-4 rounded-xl border border-line-3 bg-panel-2 px-5 py-4">
            <span className="disp w-14 text-3xl font-bold" style={{ color: t.pos === 1 ? "#FCD34D" : "#CBD5E1" }}>
              {t.pos}º
            </span>
            <span className="grow text-xl font-semibold">
              {t.name} {t.tied && <span className="ml-2 rounded bg-[#172554] px-2 py-0.5 text-xs text-[#BFDBFE]">empate</span>}
            </span>
            <span className="mono text-2xl font-bold">{t.total} pts</span>
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap gap-3">
        <button
          onClick={() => {
            if (confirm("Reiniciar a experiência? As equipes continuam na sala, mas toda a pontuação é zerada.")) void run({ type: "resetSession" }, "SESSION_COMPLETED");
          }}
          className="h-12 rounded-[10px] border-none bg-info px-5 text-sm font-bold text-white"
        >
          ↺ Reiniciar experiência para nova apresentação
        </button>
        <Link to="/sala" className="inline-flex h-12 items-center rounded-[10px] border border-line-4 px-5 text-sm font-semibold no-underline">
          Criar uma nova sala
        </Link>
      </div>
    </div>
  );
}
