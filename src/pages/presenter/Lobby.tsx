/** Sala de espera: acesso das equipes (QR Code) e lista de equipes conectadas. */
import { useEffect } from "react";
import { Link } from "react-router";
import { getSlideMeta, SLIDE_COUNT, SLIDES } from "../../../shared/slides";
import type { PresenterView } from "../../../shared/views";
import { SlideThumbnail } from "../../components/SlideView";
import { ConnectionBadge, JoinQr, Logo } from "../../components/ui";
import type { PresenterController } from "../../lib/controller";
import { displayHost, type PublicOrigin } from "../../lib/publicUrl";
import { FollowPairing, type Links, type Run, openWindow, PrivateBadge, RemotePairing } from "./common";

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

export function Lobby({ ctrl, v, run, links }: { ctrl: PresenterController; v: PresenterView; run: Run; links: Links }) {
  const rehearsal = ctrl.kind === "rehearsal";
  const online = v.teams.filter((t) => t.online).length;
  const ready = v.teams.length >= 1;
  const step = (on: boolean, done: boolean) => ({ background: done ? "#14532D" : on ? "#1D4ED8" : "#0B1120", color: done ? "#86EFAC" : on ? "#fff" : "#64748B" });
  const host = links.pub ? displayHost(links.pub.origin) : "";
  const loopback = !!links.pub?.loopback;
  const slideIdx = v.slide;
  const slideMeta = slideIdx != null ? getSlideMeta(slideIdx) : null;

  useEffect(() => {
    if (slideIdx == null) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "ArrowRight") {
        e.preventDefault();
        void run(slideIdx < SLIDE_COUNT - 1 ? { type: "stepSlide", delta: 1 } : { type: "setSlide", slide: null });
      } else if (e.key === "ArrowLeft" && slideIdx > 0) {
        e.preventDefault();
        void run({ type: "stepSlide", delta: -1 });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [slideIdx, run]);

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

        <section aria-label="Equipes e slides" className="box-border flex min-w-0 grow flex-col gap-[18px] rounded-[14px] border border-line bg-panel p-7">
          {slideIdx != null && slideMeta ? (
            <div aria-label="Controle dos slides" className="flex flex-col gap-3 rounded-xl border border-[#1E40AF] bg-[rgba(59,130,246,.08)] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="rounded bg-[#F2BF00] px-2 py-0.5 text-[11px] font-bold tracking-[.08em] text-[#1D2632]">
                    SLIDE {slideMeta.num}/{SLIDE_COUNT}
                  </span>
                  <span className="text-base font-bold text-ink">{slideMeta.title}</span>
                </div>
                <span className="text-xs text-muted">Atalho: setas ← → do teclado</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => run({ type: "stepSlide", delta: -1 })}
                  disabled={slideIdx <= 0}
                  className="min-h-10 rounded-lg border border-line-4 bg-panel-2 px-3.5 text-sm font-semibold text-ink"
                >
                  ← Anterior
                </button>
                <button
                  onClick={() => run({ type: "stepSlide", delta: 1 })}
                  disabled={slideIdx >= SLIDE_COUNT - 1}
                  className="min-h-10 rounded-lg border border-info bg-info px-4 text-sm font-bold text-white"
                >
                  Próximo slide →
                </button>
                <div className="grow" />
                <button
                  onClick={() => run({ type: "setSlide", slide: null })}
                  className="min-h-10 rounded-lg border-none bg-ok px-4 text-sm font-bold text-[#052E16] hover:bg-[#16A34A]"
                >
                  Mostrar como jogar →
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Ir para o slide">
                {SLIDES.map((s) => {
                  const active = s.index === slideIdx;
                  return (
                    <button
                      key={s.num}
                      onClick={() => run({ type: "setSlide", slide: s.index })}
                      title={`${s.num} · ${s.title}`}
                      aria-current={active ? "true" : undefined}
                      className="mono h-8 min-w-[34px] rounded-md border px-2 text-xs font-bold"
                      style={{
                        background: active ? "#F2BF00" : "#0F182B",
                        borderColor: active ? "#F2BF00" : "#26354F",
                        color: active ? "#1D2632" : "#CBD5E1",
                      }}
                    >
                      {s.num}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line-2 bg-panel-2 px-4 py-3">
              <div>
                <div className="text-sm font-semibold text-ink">Telão exibindo como jogar e entrar na sala</div>
                <div className="text-xs text-muted">Se quiser mostrar ou revisar os 13 slides teóricos antes de iniciar, abra no telão quando precisar.</div>
              </div>
              <button
                onClick={() => run({ type: "setSlide", slide: 0 })}
                className="min-h-10 shrink-0 rounded-lg border border-line-4 bg-[#1C2940] px-3.5 text-xs font-semibold text-ink hover:border-info"
              >
                Apresentar slides no telão (1/13)
              </button>
            </div>
          )}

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
                {slideMeta ? "Mostre como jogar antes da primeira rodada." : v.teams.length === 0 ? "Aguardando a primeira equipe entrar." : `${v.teams.length} ${v.teams.length === 1 ? "equipe pronta" : "equipes prontas"}. Você já pode iniciar ou aguardar as demais.`}
              </div>
              <div className="mt-1 text-[13px] text-muted">Ao iniciar, o telão muda para a fábrica e o painel abre a simulação 1. Equipes ainda podem entrar depois.</div>
            </div>
            <button
              onClick={() => run({ type: "startSession" }, "LOBBY")}
              disabled={!ready || slideMeta != null}
              className="inline-flex h-[60px] items-center justify-center gap-2.5 rounded-xl border-none bg-ok px-7 text-lg font-bold text-[#052E16] hover:bg-[#16A34A]"
            >
              Iniciar apresentação · Simulação 1 →
            </button>
          </div>
        </section>

        <aside className="flex shrink-0 flex-col gap-4 xl:w-[400px]">
          <section className="flex flex-col gap-3 rounded-[14px] border border-line bg-panel p-5">
            <span className="text-xs uppercase tracking-[.08em] text-muted">Telão (segunda tela)</span>
            {slideIdx != null ? (
              <div className="flex justify-center">
                <SlideThumbnail slide={slideIdx} width={356} />
              </div>
            ) : (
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
            )}
            <button onClick={() => openWindow(links.screen)} className="self-start border-none bg-transparent p-0 text-[13px] text-[#93C5FD] underline">
              Abrir o telão em outra janela ↗
            </button>
            <RemotePairing links={links} code={v.code} className="self-start" />
            <FollowPairing links={links} followKey={v.followKey} className="self-start" />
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

export function TeamTable({ ctrl, v, run }: { ctrl: PresenterController; v: PresenterView; run: Run }) {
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
