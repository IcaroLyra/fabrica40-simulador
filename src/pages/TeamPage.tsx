/**
 * Interface das equipes (celular). A identificação da equipe (token privado emitido
 * pelo servidor) fica salva no aparelho e vinculada à ABA (src/lib/teamIdentity.ts):
 * recarregar a aba recupera a mesma equipe; uma aba nova pede confirmação explícita.
 */
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useNavigate } from "react-router";
import { metricsAfter, metricsAtPause } from "../../shared/engine";
import { normalizeRoomCode, ROOM_CODE_RE } from "../../shared/codes";
import { getScenario } from "../../shared/scenarios";
import type { Letter } from "../../shared/types";
import type { TeamView } from "../../shared/views";
import { ConnectionBadge, Logo } from "../components/ui";
import { metricLevel } from "../lib/aggregate";
import { useLiveTeam } from "../lib/controller";
import { fmt, METRIC_META, metricText, TONE } from "../lib/format";
import { TEAM_STAGE_TEXT, teamStage } from "../lib/phases";
import { decisionsPlan, useElapsed } from "../lib/reveal";
import { LAST_TEAM_ROOM, load, save } from "../lib/storage";

const BTN_MAIN = "h-[58px] rounded-[14px] border-none text-[17px] font-bold";
const INPUT = "rounded-xl bg-panel px-4 text-ink";

function Shell({ children, header }: { children: ReactNode; header?: ReactNode }) {
  return (
    <div className="mx-auto flex min-h-[100dvh] max-w-[480px] flex-col bg-bg text-ink">
      {header}
      <main className="box-border flex grow flex-col gap-4 px-[18px] pt-[22px] pb-[max(22px,env(safe-area-inset-bottom))]">{children}</main>
    </div>
  );
}

function TopBar({ right }: { right?: ReactNode }) {
  return (
    <header className="flex h-[60px] shrink-0 items-center gap-2.5 border-b border-line-2 px-[18px]">
      <Logo size={28} />
      <span className="disp text-[17px] font-bold">Fábrica 4.0</span>
      <div className="grow" />
      {right}
    </header>
  );
}

export function TeamPage({ code }: { code: string | null }) {
  if (!code) return <EnterCode />;
  return <TeamRoom code={code} />;
}

function EnterCode() {
  const nav = useNavigate();
  const last = load(LAST_TEAM_ROOM);
  const [raw, setRaw] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function go() {
    const c = normalizeRoomCode(raw);
    if (!ROOM_CODE_RE.test(c)) {
      setError("Código inválido. Ele tem o formato F4-XXXX e aparece no telão.");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(`/api/rooms/${encodeURIComponent(c)}`);
      if (res.status === 404) throw new Error("Sala não encontrada. Confira o código no telão.");
      if (!res.ok) throw new Error("Não foi possível consultar a sala. Tente novamente.");
      nav(`/entrar/${c}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Falha de conexão.");
      setBusy(false);
    }
  }
  return (
    <Shell header={<TopBar />}>
      <div>
        <div className="text-xs font-bold tracking-[.1em] text-[#93C5FD]">SIMULADOR INDUSTRIAL</div>
        <h1 className="disp m-0 mt-1.5 text-[30px] font-bold leading-[1.1]">Entre na sala da sua equipe</h1>
      </div>
      <p className="m-0 text-[15px] leading-normal text-ink-2">Digite o código mostrado no telão ou leia o QR Code com a câmera do celular.</p>
      <form
        className="flex grow flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          void go();
        }}
      >
        <div className="flex flex-col gap-2">
          <label htmlFor="codigo" className="text-[13px] text-muted">
            Código da sala
          </label>
          <input
            id="codigo"
            value={raw}
            onChange={(e) => {
              setRaw(e.target.value.toUpperCase());
              setError(null);
            }}
            autoComplete="off"
            autoCapitalize="characters"
            inputMode="text"
            placeholder="F4-XXXX"
            maxLength={8}
            className={`${INPUT} mono h-[58px] border-[1.5px] border-info text-2xl font-bold tracking-[.14em]`}
          />
          {error && (
            <span role="alert" className="text-[13px] text-[#F87171]">
              {error}
            </span>
          )}
        </div>
        <div className="grow" />
        {last && (
          <button type="button" onClick={() => nav(`/entrar/${last}`)} className="h-12 rounded-xl border border-dashed border-line-4 bg-transparent text-[15px] text-ink-2">
            Voltar para a sala {last}
          </button>
        )}
        <button type="submit" disabled={busy || raw.length < 4} className={`${BTN_MAIN} bg-info text-white`}>
          {busy ? "Procurando sala…" : "Continuar"}
        </button>
      </form>
    </Shell>
  );
}

function TeamRoom({ code }: { code: string }) {
  const room = useLiveTeam(code);
  const v = room.view;
  const [info, setInfo] = useState<{ className: string } | null>(null);
  useEffect(() => {
    fetch(`/api/rooms/${encodeURIComponent(code)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { className?: string } | null) => setInfo(d ? { className: d.className ?? "" } : null))
      .catch(() => undefined);
  }, [code]);
  useEffect(() => {
    if (v?.me) save(LAST_TEAM_ROOM, code);
  }, [v?.me, code]);

  const right = <ConnectionBadge status={room.status} latency={room.latency} />;
  const header = (
    <>
      <TopBar right={right} />
      {v?.me && (
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-line-2 bg-panel px-[18px] py-2.5 text-[13px]">
          <span className="flex min-w-0 items-center gap-2 font-bold">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: v.me.color }} />
            <span className="truncate">{v.me.name}</span>
          </span>
          <span className="shrink-0 whitespace-nowrap text-muted">
            <span className="mono text-ink">{code}</span>
            {v.phase !== "LOBBY" && v.phase !== "SESSION_COMPLETED" ? ` · ${v.scenario + 1}/5` : ""}
          </span>
        </div>
      )}
      {room.status !== "open" && room.status !== "connecting" && (
        <div role="status" className="bg-[#2A1A05] px-[18px] py-2 text-[13px] text-[#FCD34D]">
          {room.status === "offline" ? "Sem internet. Assim que a conexão voltar, o celular reconecta sozinho." : room.status === "not_found" ? "Sala não encontrada." : "Conexão perdida. Reconectando automaticamente…"}
        </div>
      )}
    </>
  );

  if (room.status === "not_found")
    return (
      <Shell header={header}>
        <Notice title="Sala não encontrada" text={`A sala ${code} não existe ou expirou. Confira o código no telão.`} />
        <a href="/entrar" className="text-center text-sm">
          Digitar outro código
        </a>
      </Shell>
    );
  if (!v)
    return (
      <Shell header={header}>
        <Notice title="Conectando à sala…" text="Aguarde um instante." />
      </Shell>
    );

  if (!v.me) return <JoinForm code={code} room={room} className={info?.className ?? v.className} header={header} closed={v.phase === "SESSION_COMPLETED"} />;
  return (
    <Shell header={header}>
      <TeamState v={v} vote={room.vote} />
      <button
        type="button"
        onClick={() => {
          if (window.confirm(`Desvincular esta aba da ${v.me!.name}? A equipe continua na sala e pode ser retomada depois.`)) room.leaveTab();
        }}
        className="mt-auto min-h-[44px] self-center border-none bg-transparent px-3 py-2 text-[13px] text-muted underline"
      >
        Esta não é a sua equipe?
      </button>
    </Shell>
  );
}

function Notice({ title, text, children }: { title: string; text: string; children?: ReactNode }) {
  return (
    <div className="flex grow flex-col items-center justify-center gap-3 text-center">
      <h1 className="disp m-0 text-2xl font-bold">{title}</h1>
      <p className="m-0 text-[15px] leading-normal text-ink-2">{text}</p>
      {children}
    </div>
  );
}

function JoinForm({ code, room, className, header, closed }: { code: string; room: ReturnType<typeof useLiveTeam>; className: string; header: ReactNode; closed: boolean }) {
  const [name, setName] = useState("");
  const [mode, setMode] = useState<"join" | "reclaim">("join");
  const [rcode, setRcode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(room.error?.code === "token_invalid" ? room.error.message : null);
  const identity = room.identity;
  const [skipChoice, setSkipChoice] = useState(false);
  useEffect(() => {
    if (room.error?.code === "token_invalid") setError(room.error.message);
  }, [room.error]);
  const choosing = identity.kind === "choose" && !skipChoice && mode === "join";

  async function submit() {
    setBusy(true);
    setError(null);
    const r = mode === "join" ? await room.join(name) : await room.reclaim(name, rcode);
    if (!r.ok) setError(r.message ?? "Não foi possível entrar.");
    setBusy(false);
  }
  if (closed)
    return (
      <Shell header={header}>
        <Notice title="Apresentação encerrada" text="Esta sala já mostrou o ranking final. Aguarde o apresentador iniciar uma nova sessão." />
      </Shell>
    );
  return (
    <Shell header={header}>
      <div>
        <div className="text-xs font-bold tracking-[.1em] text-[#93C5FD]">SALA {code}</div>
        <h1 className="disp m-0 mt-1.5 text-[28px] font-bold leading-[1.1]">{mode === "join" ? "Identifique sua equipe" : "Trocar de celular"}</h1>
      </div>
      <span className="text-[13px] text-[#4ADE80]">Sala encontrada{className ? `: ${className}` : ""}</span>
      {identity.kind === "tab" && (
        <div role="status" className="rounded-lg border border-line-3 bg-panel px-3 py-2 text-[13px] text-muted">
          Verificando a identificação da {identity.team.name || "equipe"} nesta aba…
        </div>
      )}
      {identity.kind === "choose" && choosing && (
        <section aria-labelledby="salvas" className="flex flex-col gap-2.5 rounded-xl border border-line-3 bg-panel p-3.5">
          <h2 id="salvas" className="m-0 text-[15px] font-bold">
            Este aparelho já entrou nesta sala
          </h2>
          <p className="m-0 text-[13px] leading-normal text-muted">Confirme qual é a sua equipe. Escolha somente o nome da SUA equipe.</p>
          {identity.candidates.map((t) => (
            <button
              key={t.teamId}
              type="button"
              disabled={room.status !== "open"}
              onClick={() => room.continueAs(t)}
              className="h-[52px] rounded-[12px] border-none bg-info px-4 text-left text-[16px] font-bold text-white"
            >
              Continuar como {t.name || "equipe salva"}
            </button>
          ))}
          <button type="button" onClick={() => setSkipChoice(true)} className="h-11 rounded-[10px] border border-line-3 bg-transparent text-[13px] text-ink-2">
            Minha equipe não está na lista
          </button>
        </section>
      )}
      {!choosing && (
      <form
        className="flex grow flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <div className="flex flex-col gap-2">
          <label htmlFor="nome" className="text-[13px] text-muted">
            Nome da equipe
          </label>
          <input id="nome" value={name} onChange={(e) => setName(e.target.value)} maxLength={24} placeholder="Ex.: Equipe Byte" autoComplete="off" className={`${INPUT} h-[54px] border border-line-4 text-[17px]`} />
        </div>
        {mode === "reclaim" && (
          <div className="flex flex-col gap-2">
            <label htmlFor="rcode" className="text-[13px] text-muted">
              Código de reconexão (6 dígitos, gerado pelo apresentador)
            </label>
            <input
              id="rcode"
              value={rcode}
              onChange={(e) => setRcode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              inputMode="numeric"
              autoComplete="one-time-code"
              className={`${INPUT} mono h-[54px] border border-line-4 text-2xl tracking-[.2em]`}
            />
          </div>
        )}
        {error && (
          <div role="alert" className="rounded-lg border border-[#7F1D1D] bg-[#2A0E0E] px-3 py-2 text-sm text-[#FCA5A5]">
            {error}
          </div>
        )}
        <div className="grow" />
        <button type="button" onClick={() => setMode(mode === "join" ? "reclaim" : "join")} className="h-11 rounded-[10px] border border-line-3 bg-transparent text-[13px] text-muted">
          {mode === "join" ? "Minha equipe já entrou em outro celular" : "Entrar como equipe nova"}
        </button>
        <button type="submit" disabled={busy || name.trim().length < 2 || (mode === "reclaim" && rcode.length !== 6) || room.status !== "open"} className={`${BTN_MAIN} bg-info text-white`}>
          {busy ? "Entrando…" : mode === "join" ? "Entrar na sala" : "Recuperar equipe"}
        </button>
      </form>
      )}
    </Shell>
  );
}

function StatRow({ k, v, color }: { k: string; v: ReactNode; color?: string }) {
  return (
    <div className="flex justify-between rounded-xl border border-line bg-panel px-4 py-3.5 text-[15px]">
      <span className="text-muted">{k}</span>
      <span className="font-semibold" style={color ? { color } : undefined}>
        {v}
      </span>
    </div>
  );
}

function TeamState({ v, vote }: { v: TeamView; vote: (s: number, l: Letter) => Promise<{ ok: boolean; message?: string }> }) {
  const sc = getScenario(v.scenario);
  const me = v.me!;
  const myTeam = v.teams.find((t) => t.id === me.id);
  const ph = v.phase;
  const [pick, setPick] = useState<Letter | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    setPick(null);
    setErr(null);
  }, [v.scenario, ph]);
  const pause = useMemo(() => metricsAtPause(v.scenario), [v.scenario]);
  const total = v.teams.length;
  // Sincroniza com a coreografia do telão para não estragar a surpresa.
  const plan = decisionsPlan(v.decisions?.length ?? total);
  const revealEl = useElapsed(`${v.code}-${v.scenario}-${ph === "RESULTS" ? "results" : "idle"}`, plan.total);

  const stage = teamStage(ph, { voted: !!me.vote, manualPause: v.sim.manualPause });
  const stageText = stage ? TEAM_STAGE_TEXT[stage] : null;

  if (ph === "LOBBY" || ph === "READY" || ph === "RUNNING" || ph === "WARNING") {
    return (
      <div className="flex grow flex-col items-center justify-center gap-[18px] text-center">
        <span role="status" className="text-xs font-bold tracking-[.1em]" style={{ color: ph === "WARNING" ? "#FBBF24" : "#93C5FD" }}>
          {stageText?.tag}
        </span>
        <div className="flex h-[120px] w-[120px] items-center justify-center rounded-full border-2 border-[#1E40AF]" style={{ background: "radial-gradient(circle, rgba(59,130,246,.18), transparent 70%)" }}>
          <svg width="56" height="56" viewBox="0 0 64 48" aria-hidden="true" fill="none" stroke="#60A5FA" strokeWidth="2">
            <rect x="4" y="6" width="56" height="38" rx="4" />
            <rect x="12" y="14" width="30" height="22" rx="2" strokeOpacity=".6" />
            <line x1="27" y1="14" x2="27" y2="24" />
            <circle cx="51" cy="16" r="2.5" />
            <circle cx="51" cy="25" r="2.5" />
          </svg>
        </div>
        <div>
          <div className="text-[13px] text-muted">Você está na sala como</div>
          <div className="disp text-[30px] font-bold">{me.name}</div>
        </div>
        <div className="flex w-full flex-col gap-2.5 text-left">
          <StatRow k="Rodada atual" v={ph === "LOBBY" ? "Aguardando início" : `${v.scenario + 1} de 5 · ${sc.short}`} />
          <StatRow k="Sua pontuação" v={<span className="mono">{myTeam?.total ?? 0} pts</span>} />
          {ph === "WARNING" && <StatRow k="Fábrica" v="▲ Alerta preventivo" color="#FBBF24" />}
        </div>
        <p className="m-0 text-base leading-normal text-ink-2">
          {stageText?.text}
        </p>
      </div>
    );
  }

  const alertBox = (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(96px,1fr))] gap-2">
      {sc.alertMetrics.map((k) => {
        const lvl = metricLevel(v.scenario, k, pause[k]);
        const c = TONE[lvl].color;
        return (
          <div key={k} className="rounded-[10px] border bg-panel p-2.5" style={{ borderColor: lvl === "crit" ? "#7F1D1D" : lvl === "warn" ? "#78350F" : "#23314A" }}>
            <div className="text-[11px] text-muted">{METRIC_META[k].label}</div>
            <div className="mono whitespace-nowrap text-[17px] font-bold" style={{ color: c }}>
              {metricText(k, pause[k])}
            </div>
          </div>
        );
      })}
    </div>
  );

  if (ph === "CRITICAL_PAUSED") {
    return (
      <div className="flex flex-col gap-3.5">
        <span role="status" className="text-xs font-bold tracking-[.1em] text-[#F87171]">
          ■ {TEAM_STAGE_TEXT.paused.tag}
        </span>
        <h1 className="disp m-0 text-2xl font-bold leading-[1.2]">{sc.screenCritTitle}</h1>
        <p className="m-0 text-sm leading-normal text-ink-2">{sc.phoneIntro}</p>
        {alertBox}
        <div className="flex items-center justify-center gap-2.5 rounded-xl border border-dashed border-line-3 p-3.5 text-sm text-muted">
          <span className="blink h-2 w-2 rounded-full bg-info" aria-hidden="true" />
          {TEAM_STAGE_TEXT.paused.text}
        </div>
      </div>
    );
  }

  if (ph === "VOTING_OPEN" && !me.vote) {
    return (
      <div className="flex flex-col gap-3.5">
        <span role="status" className="text-xs font-bold tracking-[.1em] text-[#60A5FA]">
          ● {TEAM_STAGE_TEXT.votingOpen.tag}
        </span>
        <h1 className="disp m-0 text-2xl font-bold leading-[1.2]">{sc.question}</h1>
        <p className="m-0 text-sm leading-normal text-ink-2">{sc.phoneIntro}</p>
        {alertBox}
        <div role="radiogroup" aria-label="Alternativas" className="flex flex-col gap-2.5">
          {sc.options.map((o) => {
            const on = pick === o.letter;
            return (
              <button
                key={o.letter}
                role="radio"
                aria-checked={on}
                onClick={() => setPick(o.letter)}
                className="flex min-h-[76px] items-center gap-3.5 rounded-[14px] border-2 px-3.5 py-3 text-left text-ink"
                style={{ background: on ? "#172554" : "#151F32", borderColor: on ? "#3B82F6" : "#26354F" }}
              >
                <span className="disp flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-[10px] text-xl font-bold" style={{ background: on ? "#3B82F6" : "#1C2940", color: on ? "#fff" : "#CBD5E1" }}>
                  {o.letter}
                </span>
                <span className="grow text-base font-semibold leading-[1.3]">{o.text}</span>
                <span className="flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full border-2" style={{ borderColor: on ? "#3B82F6" : "#475569" }}>
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: on ? "#3B82F6" : "transparent" }} />
                </span>
              </button>
            );
          })}
        </div>
        {err && (
          <div role="alert" className="rounded-lg border border-[#7F1D1D] bg-[#2A0E0E] px-3 py-2 text-sm text-[#FCA5A5]">
            {err}
          </div>
        )}
        <button
          disabled={!pick || busy}
          onClick={async () => {
            if (!pick) return;
            setBusy(true);
            const r = await vote(v.scenario, pick);
            if (!r.ok) setErr(r.message ?? "Não foi possível registrar o voto.");
            setBusy(false);
          }}
          className={BTN_MAIN}
          style={{ background: pick ? "#22C55E" : "#1C2940", color: pick ? "#052E16" : "#A9B6C8" }}
        >
          {busy ? "Enviando…" : pick ? `Confirmar voto ${pick}` : "Escolha uma alternativa"}
        </button>
        <div className="text-center text-xs text-dim">Depois de confirmado, o voto não pode ser alterado.</div>
      </div>
    );
  }

  if (ph === "VOTING_OPEN" || ph === "VOTING_CLOSED") {
    const o = me.vote ? sc.options.find((x) => x.letter === me.vote) : null;
    return (
      <div className="flex grow flex-col items-center justify-center gap-[18px] text-center">
        {o ? (
          <div className="flex h-[104px] w-[104px] items-center justify-center rounded-full border-2 border-ok bg-[rgba(34,197,94,.14)]">
            <svg width="48" height="48" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="#4ADE80" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12.5l4.5 4.5L19 7.5" />
            </svg>
          </div>
        ) : (
          <div className="flex h-[104px] w-[104px] items-center justify-center rounded-full border-2 border-[#64748B] text-4xl text-muted">—</div>
        )}
        <div>
          {ph === "VOTING_CLOSED" && <div className="text-xs font-bold tracking-[.1em] text-[#93C5FD]">{stageText?.tag}</div>}
          <div className="disp text-[28px] font-bold">{o ? "Voto registrado" : "Votação encerrada"}</div>
          <div className="mt-1 text-[15px] text-muted">{o ? "O servidor confirmou a decisão da sua equipe." : "Sua equipe não votou nesta rodada (0 ponto)."}</div>
        </div>
        {o && (
          <div className="flex w-full items-center gap-3.5 rounded-[14px] border border-line bg-panel px-4 py-3.5 text-left">
            <span className="disp flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-[10px] bg-[#1E3A8A] text-xl font-bold text-[#BFDBFE]">{o.letter}</span>
            <span className="text-[15px] font-semibold leading-[1.35]">{o.text}</span>
          </div>
        )}
        <div className="w-full">
          <div className="mb-1.5 flex justify-between text-[13px] text-muted">
            <span>Equipes que já votaram</span>
            <span className="mono text-ink">
              {v.votedCount} de {total}
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-md bg-panel">
            <div className="bar h-2 bg-info" style={{ width: `${total ? (v.votedCount / total) * 100 : 0}%` }} />
          </div>
        </div>
        <p className="m-0 text-[15px] leading-normal text-ink-2">
          {ph === "VOTING_OPEN" ? TEAM_STAGE_TEXT.voted.text : TEAM_STAGE_TEXT.votingClosed.text}
        </p>
      </div>
    );
  }

  if (ph === "RESULTS" && revealEl < plan.barsAt) {
    return (
      <div className="flex grow flex-col items-center justify-center gap-5 text-center">
        <div className="drumroll disp flex h-[120px] w-[120px] items-center justify-center rounded-full border-2 border-dashed border-[#7C3AED] bg-[#1E1336] text-[64px] font-bold text-[#A78BFA]">?</div>
        <div className="disp text-[28px] font-bold">Revelando as decisões…</div>
        <p className="m-0 text-[16px] leading-normal text-ink-2">Olhe para o telão! As escolhas de cada equipe estão sendo reveladas agora.</p>
      </div>
    );
  }

  if (ph === "RESULTS") {
    const mine = v.decisions?.find((d) => d.teamId === me.id)?.letter ?? null;
    const o = mine ? sc.options.find((x) => x.letter === mine) : null;
    return (
      <div className="flex flex-col gap-3.5">
        <span className="text-xs font-bold tracking-[.1em] text-[#C4B5FD]">DECISÕES REVELADAS · RODADA {v.scenario + 1}</span>
        <div className="rounded-2xl border-2 border-[#3B2F6B] bg-panel p-[18px]">
          <div className="text-[13px] text-muted">Decisão da sua equipe</div>
          <div className="mt-2 flex items-center gap-3">
            <span className="disp flex h-[42px] w-[42px] items-center justify-center rounded-[10px] bg-[#2E1065] text-xl font-bold text-[#DDD6FE]">{mine ?? "—"}</span>
            <span className="text-[15px] font-semibold">{o?.text ?? "Sem voto nesta rodada"}</span>
          </div>
        </div>
        {sc.options.map((op) => {
          const c = v.decisions?.filter((d) => d.letter === op.letter).length ?? 0;
          return (
            <div key={op.letter} className="flex items-center gap-3 text-sm">
              <span className="w-5 font-bold">{op.letter}</span>
              <div className="h-2.5 grow overflow-hidden rounded-md bg-panel">
                <div className="bar h-2.5 bg-[#8B5CF6]" style={{ width: `${total ? (c / total) * 100 : 0}%` }} />
              </div>
              <span className="mono shrink-0 whitespace-nowrap text-right">
                {c} {c === 1 ? "voto" : "votos"}
              </span>
            </div>
          );
        })}
        <div className="flex items-center justify-center gap-2.5 rounded-xl border border-dashed border-line-3 p-3.5 text-sm text-muted">
          <span className="h-2 w-2 rounded-full bg-info" />
          Aguarde as consequências no telão
        </div>
      </div>
    );
  }

  if (ph === "SESSION_COMPLETED") {
    const rounds = v.history;
    return (
      <div className="flex flex-col gap-3.5">
        <span className="text-xs font-bold tracking-[.1em] text-[#93C5FD]">RESULTADO FINAL</span>
        <div className="flex flex-col items-center gap-1 rounded-2xl border-2 bg-panel p-5 text-center" style={{ borderColor: myTeam?.pos === 1 ? "#FCD34D" : "#26354F" }}>
          <div className="text-[13px] text-muted">Posição da {me.name}</div>
          <div className="disp text-[56px] font-bold" style={{ color: myTeam?.pos === 1 ? "#FCD34D" : "#F8FAFC" }}>
            {myTeam?.pos}º
          </div>
          {myTeam?.tied && <div className="text-sm font-semibold text-muted">empate na posição</div>}
          <div className="mono text-2xl font-bold">{myTeam?.total ?? 0} pts</div>
        </div>
        <div className="flex flex-col gap-2">
          {rounds.map((r) => {
            const l = r.picks[me.id] ?? null;
            return (
              <div key={r.scenario} className="flex items-center justify-between rounded-xl border border-line bg-panel px-4 py-3 text-sm">
                <span className="min-w-0">
                  S{r.scenario + 1} · {getScenario(r.scenario).short}
                </span>
                <span className="mono shrink-0 whitespace-nowrap font-bold">
                  {l ?? "—"} · +{r.points[me.id] ?? 0}
                </span>
              </div>
            );
          })}
        </div>
        <div className="rounded-[14px] border border-[#166534] bg-[rgba(34,197,94,.08)] px-4 py-3.5 text-sm leading-normal">
          <b className="text-[#4ADE80]">Mensagem final:</b> na Indústria 4.0, dados conectados ajudam a decidir antes do problema crescer. As melhores decisões equilibram produtividade, custo, qualidade e
          segurança.
        </div>
      </div>
    );
  }

  // CONSEQUENCES · EXPLANATION · RESUMING · SCENARIO_COMPLETED
  const res = v.results?.find((r) => r.teamId === me.id) ?? null;
  const hist = v.history.find((h) => h.scenario === v.scenario);
  const letter = res?.letter ?? hist?.picks[me.id] ?? null;
  const points = res?.points ?? hist?.points[me.id] ?? 0;
  const o = letter ? sc.options.find((x) => x.letter === letter)! : null;
  const color = o ? TONE[o.status.tone].color : "#64748B";
  const afterM = letter ? metricsAfter(v.scenario, letter) : null;
  return (
    <div className="flex flex-col gap-3.5">
      <span className="text-xs font-bold tracking-[.1em] text-[#C4B5FD]">RESULTADO DA RODADA {v.scenario + 1}</span>
      <div className="flex flex-col gap-3 rounded-2xl border-2 bg-panel p-[18px]" style={{ borderColor: color }}>
        <div className="flex items-center gap-3">
          <span className="disp flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-[10px] bg-bg text-xl font-bold">{letter ?? "—"}</span>
          <span className="text-[15px] font-semibold leading-[1.35]">{o?.text ?? "Sem voto nesta rodada"}</span>
        </div>
        <div className="text-[15px] font-bold" style={{ color }}>
          {o ? `${o.status.icon} ${o.status.label}` : "○ Sem decisão"}
        </div>
        <p className="m-0 text-sm leading-normal text-ink-2">{o ? o.consequence : "Sem decisão registrada, a equipe não pontuou nesta rodada."}</p>
        {o && ph !== "CONSEQUENCES" && (
          <p className="m-0 text-sm leading-normal">
            <b>{o.letter === sc.recommended ? "Por que foi a melhor escolha:" : "Por que não foi a melhor escolha:"}</b> {o.why}
          </p>
        )}
        {afterM && (
          <div className="grid grid-cols-[repeat(auto-fit,minmax(130px,1fr))] gap-2">
            {sc.outcomeMetrics.map((k) => (
              <div key={k} className="rounded-[10px] bg-bg px-3 py-2.5">
                <div className="text-[11px] text-muted">{METRIC_META[k].label}</div>
                <div className="mono whitespace-nowrap text-base font-bold">
                  <span className="text-[#F87171]">{fmt(pause[k], METRIC_META[k].dec)}</span> → <span style={{ color }}>{metricText(k, afterM[k])}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="grid grid-cols-3 gap-2">
        {[
          ["Pontos", `+${points}`, color],
          ["Acumulado", String(myTeam?.total ?? 0), "#F8FAFC"],
          ["Posição", `${myTeam?.pos ?? "-"}º`, "#F8FAFC"],
        ].map(([a, b, c]) => (
          <div key={a} className="rounded-xl border border-line bg-panel p-3 text-center">
            <div className="text-[11px] text-muted">{a}</div>
            <div className="mono text-2xl font-bold" style={{ color: c }}>
              {b}
            </div>
          </div>
        ))}
      </div>
      {(ph === "EXPLANATION" || ph === "RESUMING" || ph === "SCENARIO_COMPLETED") && (
        <div className="rounded-[14px] border border-[#1E40AF] bg-[rgba(59,130,246,.1)] px-4 py-3.5">
          <div className="mb-1.5 text-xs font-bold tracking-[.08em] text-[#93C5FD]">APRENDIZADO DA RODADA</div>
          <p className="m-0 text-sm leading-normal">{sc.script.summary}</p>
        </div>
      )}
      <div className="flex items-center justify-center gap-2.5 rounded-xl border border-dashed border-line-3 p-3.5 text-sm text-muted">
        <span className="h-2 w-2 rounded-full bg-info" />
        {ph === "CONSEQUENCES" ? "Acompanhe a explicação no telão" : "Aguarde a próxima rodada"}
      </div>
      <p className="m-0 text-center text-xs leading-normal text-muted">
        O telão mostra a decisão coletiva da turma (a mais votada). Os pontos acima seguem a escolha da sua equipe.
      </p>
    </div>
  );
}
