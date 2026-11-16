/**
 * Controle remoto do apresentador no celular: só os comandos da apresentação
 * (iniciar, abrir/encerrar votação, revelar, avançar...), sem a fábrica.
 *
 * O celular é pareado pelo QR Code da Central, que leva a credencial do apresentador
 * no fragmento da URL (`#t=...`). O fragmento nunca é enviado ao servidor; ao abrir,
 * a credencial é guardada neste navegador e removida da barra de endereço.
 */
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router";
import type { Command } from "../../shared/room";
import { getScenario, optionScore, SCENARIOS, type ScenarioDef } from "../../shared/scenarios";
import { getSlideMeta, SLIDE_COUNT } from "../../shared/slides";
import type { Phase } from "../../shared/types";
import type { PublicView } from "../../shared/views";
import { CenterMessage, ConnectionBadge, Logo, Toast } from "../components/ui";
import { useLivePresenter, useLiveRoom } from "../lib/controller";
import { nextHint, stageInfo } from "../lib/phases";
import { snapshot, useNow } from "../lib/sim";
import { followKey, load, presenterKey, save } from "../lib/storage";
import { controlStyle, execControl, presenterControls } from "./presenter/ControlBar";

function safeDecode(s: string): string | null {
  try {
    return decodeURIComponent(s);
  } catch {
    return null;
  }
}

/** Lê a credencial vinda do QR Code (uma única vez) e limpa a URL. */
function useTokenFromFragment(code: string): boolean {
  const [has, setHas] = useState(() => {
    const m = /(?:^#|&)t=([^&]+)/.exec(window.location.hash);
    if (m) {
      // Um QR novo sempre vale mais que uma credencial antiga/inválida guardada para a sala.
      const t = safeDecode(m[1]!);
      if (t) save(presenterKey(code), t);
      window.history.replaceState(null, "", window.location.pathname);
    }
    return !!load(presenterKey(code));
  });
  useEffect(() => {
    setHas(!!load(presenterKey(code)));
  }, [code]);
  return has;
}

export function RemotePage({ code }: { code: string }) {
  const paired = useTokenFromFragment(code);
  if (!paired) {
    return (
      <CenterMessage title="Celular não pareado">
        <p className="m-0 text-sm leading-relaxed text-muted">
          Para controlar a sala <b className="mono text-ink">{code}</b> pelo celular, abra a Central no computador, toque em <b className="text-ink">Controlar pelo celular</b> e leia o QR Code.
        </p>
      </CenterMessage>
    );
  }
  return <Remote code={code} />;
}

function Remote({ code }: { code: string }) {
  const ctrl = useLivePresenter(code);
  const [toast, setToast] = useState<string | null>(null);
  const run = useCallback(
    async (cmd: Command, expect?: Phase) => {
      const r = await ctrl.command(cmd, expect);
      if (!r.ok && r.message) setToast(r.message);
      return r.ok;
    },
    [ctrl],
  );
  const v = ctrl.view;
  const now = useNow(ctrl.offset, !!v && v.sim.startedAt != null, 2);

  if (ctrl.status === "denied")
    return (
      <CenterMessage title="Pareamento inválido">
        <p className="m-0 text-sm text-muted">A credencial deste celular não vale para a sala {code}. Leia de novo o QR Code na Central.</p>
      </CenterMessage>
    );
  if (ctrl.status === "not_found") return <CenterMessage title="Sala não encontrada">A sala {code} não existe ou expirou.</CenterMessage>;
  if (!v) return <CenterMessage title="Conectando ao controle…">{<ConnectionBadge status={ctrl.status} />}</CenterMessage>;

  const snap = snapshot(v, now);
  const remaining = SCENARIOS.map((_, i) => i).filter((i) => !v.completed.includes(i) && i !== v.scenario);
  const last = remaining.length === 0;
  const ph = v.phase;
  const stg = stageInfo(ph, v.sim.manualPause, last);
  const { controls, recKey } = presenterControls(v, snap, last, remaining);
  // a próxima ação recomendada vem primeiro, maior
  const ordered = [...controls].sort((a, b) => (b.key === recKey ? 1 : 0) - (a.key === recKey ? 1 : 0));
  const online = v.teams.filter((t) => t.online).length;
  const slideIdx = v.slide;
  const slideMeta = slideIdx != null ? getSlideMeta(slideIdx) : null;

  return (
    <div className="mx-auto flex min-h-[100dvh] max-w-[480px] flex-col bg-bg text-ink">
      <header className="flex h-[56px] shrink-0 items-center gap-2.5 border-b border-line-2 px-[18px]">
        <Logo size={26} />
        <span className="disp text-base font-bold">Controle remoto</span>
        <div className="grow" />
        <ConnectionBadge status={ctrl.status} latency={ctrl.latency} />
      </header>
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-line-2 bg-panel px-[18px] py-2.5 text-[13px]">
        <span className="min-w-0 truncate font-semibold">
          {ph === "LOBBY" ? "Sala de espera" : ph === "SESSION_COMPLETED" ? "Encerramento" : `${v.scenario + 1}/5 · ${getScenario(v.scenario).short}`}
        </span>
        <span className="shrink-0 whitespace-nowrap text-muted">
          <span className="mono text-ink">{code}</span> · {online} {online === 1 ? "equipe" : "equipes"}
        </span>
      </div>

      <main className="box-border flex grow flex-col gap-3.5 px-[18px] pt-4 pb-[max(18px,env(safe-area-inset-bottom))]">
        {slideIdx != null && slideMeta && (
          <section aria-label="Controle dos slides" className="flex flex-col gap-3 rounded-xl border border-[#1E40AF] bg-[#172554]/50 px-4 py-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="rounded bg-[#F2BF00] px-2 py-0.5 text-[11px] font-bold tracking-[.08em] text-[#1D2632]">
                SLIDE {slideMeta.num}/{SLIDE_COUNT}
              </span>
              <span className="text-xs text-[#BFDBFE]">Exibindo no telão</span>
            </div>
            <div>
              <div className="text-base font-bold text-ink">{slideMeta.title}</div>
              <div className="text-xs text-ink-2">{slideMeta.subtitle}</div>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                onClick={() => void run({ type: "stepSlide", delta: -1 })}
                disabled={slideIdx <= 0}
                className="min-h-[54px] rounded-xl border border-line-4 bg-panel px-3 text-base font-bold text-ink"
              >
                ← Anterior
              </button>
              <button
                onClick={() => void run({ type: "stepSlide", delta: 1 })}
                disabled={slideIdx >= SLIDE_COUNT - 1}
                className="min-h-[54px] rounded-xl border border-info bg-info px-3 text-base font-bold text-white"
              >
                Próximo →
              </button>
            </div>
            <button
              onClick={() => void run({ type: "setSlide", slide: null })}
              className="min-h-[52px] rounded-xl border-none bg-ok px-4 text-base font-bold text-[#052E16]"
            >
              {ph === "LOBBY" ? "Mostrar como jogar →" : "Voltar telão para o simulador →"}
            </button>
            <Note title="Fala sugerida para este slide">
              <p className="m-0 text-[15px] leading-snug">{slideMeta.speakerNote}</p>
            </Note>
          </section>
        )}

        <div className="flex flex-col gap-1.5 rounded-xl border border-line bg-panel px-4 py-3">
          <span className="text-[11px] font-bold uppercase tracking-[.08em]" style={{ color: stg.color }}>
            ● {stg.label}
          </span>
          <span className="text-[15px] leading-snug text-ink-2" aria-live="polite">
            {slideMeta ? `Telão no slide ${slideMeta.num}/${SLIDE_COUNT}. Passe os slides acima ou mostre como jogar.` : ph === "LOBBY" ? "Explique o jogo e inicie quando as equipes estiverem prontas." : `➜ ${nextHint(ph, v.sim.manualPause, last)}`}
          </span>
          <span className="text-xs text-muted">Telão: {slideMeta ? `Slide ${slideMeta.num}/${SLIDE_COUNT}` : stg.screenTitle}</span>
        </div>

        {ph !== "LOBBY" && ph !== "SESSION_COMPLETED" && (
          <section aria-label="Resumo da situação" className="flex flex-col gap-1.5 rounded-xl border border-line bg-panel px-4 py-3">
            <span className="text-[11px] font-bold uppercase tracking-[.08em] text-[#93C5FD]">Resumo da situação</span>
            <p className="m-0 text-[15px] leading-snug">{getScenario(v.scenario).summary}</p>
          </section>
        )}

        {ph === "VOTING_OPEN" && (
          <div className="flex items-center justify-between rounded-xl border border-info bg-[#172554] px-4 py-3">
            <span className="text-sm text-[#BFDBFE]">Equipes que já votaram</span>
            <span className="mono text-2xl font-bold">
              {v.votedCount}/{v.teams.length}
            </span>
          </div>
        )}

        {ph === "LOBBY" && slideIdx == null && (
          <div className="flex flex-col gap-2.5">
            <button
              onClick={() => void run({ type: "startSession" }, "LOBBY")}
              disabled={v.teams.length === 0}
              className="min-h-[64px] rounded-xl border-none bg-info px-4 text-lg font-bold text-white disabled:opacity-40"
            >
              Iniciar apresentação · Simulação 1
            </button>
            <button
              onClick={() => void run({ type: "setSlide", slide: 0 })}
              className="min-h-[48px] rounded-xl border border-line-4 bg-panel px-4 text-sm font-semibold text-ink"
            >
              Exibir slides no telão (1/13)
            </button>
            <section aria-label="Apoio para explicar o jogo" className="rounded-xl border border-line bg-panel px-4 py-3">
              <Note title="Fala sugerida antes do jogo">
                <p className="m-0 text-[15px] leading-snug">Cada equipe observa o alerta, discute e confirma um voto por rodada. Use o exemplo do telão para explicar os quatro critérios e diga que vence quem somar mais pontos.</p>
              </Note>
            </section>
          </div>
        )}

        <div className="flex flex-col gap-2.5">
          {ordered.map((c) => {
            const isRec = c.key === recKey;
            const st = controlStyle(c, isRec);
            return (
              <button
                key={c.key}
                onClick={() => void execControl(c, run)}
                className={`relative flex flex-col items-start justify-center gap-1 rounded-xl border-[1.5px] px-4 text-left ${isRec ? "min-h-[84px] py-3" : "min-h-[60px] py-2"}`}
                style={st.button}
              >
                {isRec && <span className="absolute -top-2.5 right-3 rounded bg-[#FDE68A] px-1.5 text-[10px] font-bold tracking-[.08em] text-[#1A1405]">PRÓXIMO</span>}
                <span className={`font-bold leading-tight ${isRec ? "text-xl" : "text-base"}`}>{c.label}</span>
                <span className="text-[13px] leading-snug" style={st.desc}>
                  {c.desc}
                </span>
              </button>
            );
          })}
        </div>

        <SpeakerNotes v={v} />

        {ph === "SESSION_COMPLETED" && <p className="m-0 text-center text-sm text-muted">O telão mostra o ranking final. Reinicie a experiência pela Central.</p>}

        <div className="mt-auto pt-2 text-center">
          <Link to={`/apresentador/${code}`} className="inline-block min-h-[44px] px-3 py-3 text-[13px] text-muted underline">
            Abrir a Central completa neste celular
          </Link>
        </div>
      </main>
      <Toast message={toast ?? ctrl.error} onClose={() => setToast(null)} />
    </div>
  );
}

/** Bloco de apoio com título e conteúdo. */
function Note({ title, color = "#93C5FD", children }: { title: string; color?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[11px] font-bold uppercase tracking-[.08em]" style={{ color }}>
        {title}
      </span>
      {children}
    </div>
  );
}

function List({ items }: { items: string[] }) {
  return (
    <ul className="m-0 flex flex-col gap-1.5 pl-5 text-[15px] leading-snug">
      {items.map((x) => (
        <li key={x}>{x}</li>
      ))}
    </ul>
  );
}

/** Perguntas para a turma, cada uma com a resposta esperada logo abaixo, para comparar. */
function QuestionList({ questions, answers }: { questions: string[]; answers: string[] }) {
  return (
    <ol className="m-0 flex flex-col gap-3 pl-5 text-[15px] leading-snug">
      {questions.map((q, i) => (
        <li key={q}>
          <span className="font-semibold">{q}</span>
          {answers[i] && (
            <p className="m-0 mt-1 border-l-2 border-[#166534] pl-2.5 text-[14px] leading-snug text-ink-2">
              <b className="text-[#4ADE80]">Resposta esperada:</b> {answers[i]}
            </p>
          )}
        </li>
      ))}
    </ol>
  );
}

/**
 * Frases de apoio para quem apresenta, conforme a etapa: o que falar, o que perguntar
 * à turma e o que destacar. Vêm do roteiro de cada simulação (privado: nunca vai ao telão).
 */
function SpeakerNotes({ v }: { v: PublicView }) {
  const ph = v.phase;
  if (ph === "LOBBY") return null;
  const sc: ScenarioDef = getScenario(v.scenario);
  const rec = sc.options.find((o) => o.letter === sc.recommended)!;
  let body: ReactNode = null;
  if (ph === "READY" || ph === "RUNNING" || ph === "WARNING") {
    body = (
      <>
        <Note title="Objetivo desta simulação">
          <p className="m-0 text-[15px] leading-snug">{sc.objective}</p>
        </Note>
        <Note title="Enquanto a fábrica roda" color="#FCD34D">
          <p className="m-0 text-[15px] leading-snug">
            Peça à turma para observar os indicadores no telão: {sc.focus.short.toLowerCase()} e o equipamento {sc.equip}. O problema surge sozinho e a simulação pausa no limite crítico.
          </p>
        </Note>
      </>
    );
  } else if (ph === "CRITICAL_PAUSED" || ph === "VOTING_OPEN") {
    body = (
      <>
        <Note title="Fala sugerida">
          <p className="m-0 text-[15px] italic leading-snug">{sc.script.intro}</p>
          <p className="m-0 text-[15px] font-semibold leading-snug">{sc.question}</p>
        </Note>
        <Note title="Perguntas para a turma · com resposta esperada" color="#FCD34D">
          <QuestionList questions={sc.script.questions} answers={sc.script.answers} />
        </Note>
        {ph === "VOTING_OPEN" && (
          <Note title="Enquanto votam" color="#C4B5FD">
            <p className="m-0 text-[15px] leading-snug">Peça que cada equipe escolha uma pista do telão para justificar o voto. A votação fecha ao último voto. Você pode pedir a justificativa antes de revelar.</p>
          </Note>
        )}
      </>
    );
  } else if (ph === "VOTING_CLOSED" || ph === "RESULTS" || ph === "CONSEQUENCES") {
    body = (
      <>
        <Note title="Como apresentar o resultado">
          <p className="m-0 text-[15px] leading-snug">{sc.script.resultHow}</p>
        </Note>
        <Note title={`Resposta recomendada · ${rec.letter}`} color="#4ADE80">
          <p className="m-0 text-[15px] font-semibold leading-snug">{rec.text}</p>
          <p className="m-0 text-[15px] leading-snug text-ink-2">{sc.recJust}</p>
        </Note>
      </>
    );
  } else if (ph !== "SESSION_COMPLETED") {
    body = (
      <>
        <Note title="Pontos para destacar" color="#4ADE80">
          <List items={sc.script.highlights} />
        </Note>
        <Note title="Tecnologias">
          <p className="m-0 text-[15px] leading-snug">{sc.script.techExplain}</p>
        </Note>
        <Note title="Para fechar a rodada" color="#FCD34D">
          <p className="m-0 text-[15px] italic leading-snug">“{sc.lesson}”</p>
        </Note>
      </>
    );
  }
  return (
    <section aria-label="Frases de apoio" className="flex flex-col gap-3.5 rounded-xl border border-[#1E40AF] bg-[rgba(59,130,246,.08)] px-4 py-3.5">
      <span className="text-xs font-bold tracking-[.08em] text-[#93C5FD]">APOIO PARA APRESENTAR · não aparece no telão</span>
      {body}
      {(ph === "EXPLANATION" || ph === "SCENARIO_COMPLETED" || ph === "SESSION_COMPLETED") && (
        <Note title="Como explicar o placar" color="#FCD34D">
          <p className="m-0 text-[15px] leading-snug">Cada decisão vale até 25 pontos em produtividade, custo, qualidade e segurança. Em custo, mais pontos significam melhor controle dos gastos. A posição vem da soma das rodadas de cada equipe.</p>
          {ph !== "SESSION_COMPLETED" && (
            <p className="m-0 text-[15px] leading-snug text-ink-2">
              Exemplo da rodada: a alternativa {rec.letter} soma {rec.parts.produtividade} em produtividade, {rec.parts.custo} em custo, {rec.parts.qualidade} em qualidade e {rec.parts.seguranca} em segurança. Total: {optionScore(v.scenario, rec.letter)} pontos.
            </p>
          )}
        </Note>
      )}
    </section>
  );
}

// ───────────────────────────── Modo acompanhar (grupo) ─────────────────────────────

/** Lê a chave de acompanhamento vinda do link (#k=...) e limpa a URL. */
function useFollowKeyFromFragment(code: string): boolean {
  const [has] = useState(() => {
    const m = /(?:^#|&)k=([^&]+)/.exec(window.location.hash);
    if (m) {
      const k = safeDecode(m[1]!);
      if (k) save(followKey(code), k);
      window.history.replaceState(null, "", window.location.pathname);
    }
    return !!load(followKey(code));
  });
  return has;
}

/**
 * Modo acompanhar: o grupo de quem apresenta vê as mesmas informações de apoio
 * (resumo, fala, perguntas com respostas, resultado), mas sem nenhum botão.
 * O servidor só envia a visão pública e recusa comandos desta conexão.
 */
export function FollowPage({ code }: { code: string }) {
  const ok = useFollowKeyFromFragment(code);
  if (!ok) {
    return (
      <CenterMessage title="Link de acompanhamento necessário">
        <p className="m-0 text-sm leading-relaxed text-muted">
          Peça a quem apresenta o link do grupo: na Central, em <b className="text-ink">Link para o grupo</b>.
        </p>
      </CenterMessage>
    );
  }
  return <Follow code={code} />;
}

function Follow({ code }: { code: string }) {
  const room = useLiveRoom<PublicView>(code, "follow");
  const v = room.view;
  if (room.status === "denied")
    return (
      <CenterMessage title="Link inválido">
        <p className="m-0 text-sm text-muted">Este link de acompanhamento não vale para a sala {code}. Peça o link de novo a quem apresenta.</p>
      </CenterMessage>
    );
  if (room.status === "not_found") return <CenterMessage title="Sala não encontrada">A sala {code} não existe ou expirou.</CenterMessage>;
  if (!v) return <CenterMessage title="Conectando…">{<ConnectionBadge status={room.status} />}</CenterMessage>;

  const remaining = SCENARIOS.map((_, i) => i).filter((i) => !v.completed.includes(i) && i !== v.scenario);
  const last = remaining.length === 0;
  const ph = v.phase;
  const stg = stageInfo(ph, v.sim.manualPause, last);
  const online = v.teams.filter((t) => t.online).length;

  return (
    <div className="mx-auto flex min-h-[100dvh] max-w-[480px] flex-col bg-bg text-ink">
      <header className="flex h-[56px] shrink-0 items-center gap-2.5 border-b border-line-2 px-[18px]">
        <Logo size={26} />
        <span className="disp text-base font-bold">Acompanhar</span>
        <span className="rounded-md bg-[#172554] px-2 py-0.5 text-[11px] font-bold tracking-[.06em] text-[#BFDBFE]">SOMENTE LEITURA</span>
        <div className="grow" />
        <ConnectionBadge status={room.status} latency={room.latency} />
      </header>
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-line-2 bg-panel px-[18px] py-2.5 text-[13px]">
        <span className="min-w-0 truncate font-semibold">
          {ph === "LOBBY" ? "Sala de espera" : ph === "SESSION_COMPLETED" ? "Encerramento" : `${v.scenario + 1}/5 · ${getScenario(v.scenario).short}`}
        </span>
        <span className="shrink-0 whitespace-nowrap text-muted">
          <span className="mono text-ink">{code}</span> · {online} {online === 1 ? "equipe" : "equipes"}
        </span>
      </div>

      <main className="box-border flex grow flex-col gap-3.5 px-[18px] pt-4 pb-[max(18px,env(safe-area-inset-bottom))]">
        <div className="flex flex-col gap-1.5 rounded-xl border border-line bg-panel px-4 py-3">
          <span className="text-[11px] font-bold uppercase tracking-[.08em]" style={{ color: stg.color }}>
            ● {stg.label}
          </span>
          <span className="text-[15px] leading-snug text-ink-2" aria-live="polite">
            {ph === "LOBBY" ? "Aguardando quem apresenta iniciar." : `Próximo passo de quem apresenta: ${nextHint(ph, v.sim.manualPause, last)}`}
          </span>
          <span className="text-xs text-muted">Telão: {stg.screenTitle}</span>
        </div>

        {ph !== "LOBBY" && ph !== "SESSION_COMPLETED" && (
          <section aria-label="Resumo da situação" className="flex flex-col gap-1.5 rounded-xl border border-line bg-panel px-4 py-3">
            <span className="text-[11px] font-bold uppercase tracking-[.08em] text-[#93C5FD]">Resumo da situação</span>
            <p className="m-0 text-[15px] leading-snug">{getScenario(v.scenario).summary}</p>
          </section>
        )}

        {ph === "VOTING_OPEN" && (
          <div className="flex items-center justify-between rounded-xl border border-info bg-[#172554] px-4 py-3">
            <span className="text-sm text-[#BFDBFE]">Equipes que já votaram</span>
            <span className="mono text-2xl font-bold">
              {v.votedCount}/{v.teams.length}
            </span>
          </div>
        )}

        <SpeakerNotes v={v} />

        {ph === "SESSION_COMPLETED" && <p className="m-0 text-center text-sm text-muted">O telão mostra o ranking final.</p>}
      </main>
    </div>
  );
}
