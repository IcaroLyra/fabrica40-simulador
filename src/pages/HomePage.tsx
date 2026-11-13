import { Link } from "react-router";
import { HOME_TECHS } from "../../shared/scenarios";
import { Logo } from "../components/ui";

const cta = "inline-flex min-h-[52px] items-center gap-2.5 rounded-xl px-[22px] text-base font-bold no-underline box-border";
const c1 = `${cta} bg-info !text-white hover:bg-[#2563EB]`;
const c2 = `${cta} border border-line-4 bg-panel !text-ink hover:border-info`;
const c3 = "inline-flex min-h-11 items-center rounded-xl border border-transparent px-4 text-sm font-medium !text-ink-2 no-underline hover:border-line-3 hover:!text-white";

export function HomePage() {
  return (
    <div className="min-h-screen bg-bg text-ink">
      <div className="mx-auto box-border max-w-[1240px] px-6">
        <header className="flex flex-wrap items-center gap-4 py-6">
          <Logo size={40} />
          <span className="disp text-xl font-bold">Fábrica 4.0</span>
          <div className="grow" />
          <nav className="flex flex-wrap gap-1" aria-label="Principal">
            <a className={c3} href="#como">
              Como funciona
            </a>
            <a className={c3} href="#tecnologias">
              Tecnologias
            </a>
            <Link className={c3} to="/ensaio">
              Modo ensaio
            </Link>
          </nav>
        </header>

        <section className="flex flex-wrap items-center gap-12 pb-[72px] pt-12">
          <div className="flex min-w-0 flex-[1_1_520px] flex-col gap-6">
            <span className="self-start rounded-full border border-[#1E40AF] px-3 py-1.5 text-[13px] font-bold tracking-[.12em] text-[#93C5FD]">
              TECNOLOGIAS HABILITADORAS DA INDÚSTRIA 4.0
            </span>
            <h1 className="disp m-0 text-[clamp(40px,5.4vw,64px)] font-bold leading-[1.04] tracking-[-0.02em]">Simulador industrial interativo</h1>
            <p className="m-0 max-w-[560px] text-[19px] leading-[1.6] text-ink-2">
              Uma fábrica inteligente funcionando ao vivo no telão. Problemas surgem aos poucos, a simulação pausa no momento crítico e as equipes decidem pelo
              celular o que fazer. Cada decisão muda a produção, os custos, a qualidade e a segurança.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link className={c1} to="/sala">
                <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" fill="currentColor">
                  <path d="M5 3.5v11l9-5.5z" />
                </svg>
                Iniciar apresentação
              </Link>
              <Link className={c2} to="/entrar">
                <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6">
                  <rect x="5" y="1.5" width="8" height="15" rx="2" />
                  <line x1="8" y1="13.5" x2="10" y2="13.5" />
                </svg>
                Entrar como equipe
              </Link>
              <a className={c2} href="#tecnologias">
                <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6">
                  <circle cx="9" cy="9" r="7" />
                  <path d="M9 8v5M9 5.2v.1" />
                </svg>
                Conhecer as tecnologias
              </a>
            </div>
            <Link to="/ensaio" className="self-start text-sm">
              Abrir o modo ensaio — fábrica completa e equipes simuladas, sem celulares →
            </Link>
          </div>

          <div aria-hidden="true" className="flex min-w-0 flex-[1_1_460px] flex-col gap-3.5 rounded-[18px] border border-line bg-panel p-5">
            <div className="flex items-center gap-2.5">
              <span className="h-2 w-2 rounded-full bg-warn" />
              <span className="text-xs font-bold tracking-[.08em] text-[#FCD34D]">EXECUTANDO · ATENÇÃO</span>
              <div className="grow" />
              <span className="mono text-xs text-muted">08:14:30</span>
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-[10px] border border-line bg-panel-2 p-3">
                <div className="text-[11px] text-muted">Eficiência</div>
                <div className="mono text-[26px] font-bold">
                  86,4<span className="text-[13px] text-muted">%</span>
                </div>
              </div>
              <div className="rounded-[10px] border border-warn bg-panel-2 p-3">
                <div className="text-[11px] text-muted">Temperatura</div>
                <div className="mono text-[26px] font-bold text-[#FCD34D]">
                  86,7<span className="text-[13px] text-muted">°C</span>
                </div>
              </div>
              <div className="rounded-[10px] border border-line bg-panel-2 p-3">
                <div className="text-[11px] text-muted">Produção</div>
                <div className="mono text-[26px] font-bold">18.920</div>
              </div>
            </div>
            <svg viewBox="0 0 460 120" className="h-auto w-full">
              <line x1="0" y1="34" x2="460" y2="34" stroke="#EF4444" strokeDasharray="6 4" strokeWidth="1.5" />
              <polygon points="0,120 0,96 40,95 80,97 120,94 160,92 200,86 240,78 280,70 320,60 360,52 400,46 440,41 460,39 460,120" fill="#F59E0B" fillOpacity=".14" />
              <polyline points="0,96 40,95 80,97 120,94 160,92 200,86 240,78 280,70 320,60 360,52 400,46 440,41 460,39" fill="none" stroke="#F59E0B" strokeWidth="3" strokeLinejoin="round" />
            </svg>
            <div className="relative h-7">
              <div className="belt absolute inset-0 rounded border border-line-4" />
              <div className="absolute inset-0 overflow-hidden">
                {[0, -1.5, -3, -4.5].map((d) => (
                  <div key={d} className="prod absolute -left-5 top-1.5 h-3.5 w-3.5 rounded-[3px] bg-[#93C5FD]" style={{ animationDelay: `${d}s` }} />
                ))}
              </div>
            </div>
            <div className="flex gap-2 rounded-lg border border-line-2 bg-panel-2 px-3 py-2.5 text-xs">
              <span className="font-bold text-[#FCD34D]">ATENÇÃO</span>
              <span>Temperatura da CNC-01 acima da faixa ideal</span>
            </div>
          </div>
        </section>

        <section id="como" className="flex flex-col gap-6 pb-16 pt-6">
          <h2 className="disp m-0 text-[32px] font-bold">Três telas, uma experiência</h2>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-4">
            {[
              {
                t: "Painel do apresentador",
                d: "Central privada para controlar a simulação, abrir votações, revelar resultados e consultar o roteiro completo de cada cenário.",
                icon: <path d="M9 19l5-5 4 3 6-6" />,
                frame: (
                  <>
                    <rect x="3" y="6" width="30" height="19" rx="2" />
                    <path d="M12 31h12M18 25v6" />
                  </>
                ),
              },
              {
                t: "Telão",
                d: "A fábrica ao vivo para a turma: indicadores, alertas, votações, consequências e placar. Nunca mostra anotações privadas.",
                icon: <circle cx="18" cy="15" r="5" />,
                frame: (
                  <>
                    <rect x="2" y="4" width="32" height="22" rx="2" />
                    <path d="M8 32l4-6M28 32l-4-6" />
                  </>
                ),
              },
              {
                t: "Celular das equipes",
                d: "Cada equipe entra pelo código ou QR Code, vota nas decisões e acompanha a própria pontuação.",
                icon: <path d="M14 12h8M14 17h8M14 22h5" />,
                frame: <rect x="10" y="2" width="16" height="32" rx="3" />,
              },
            ].map((c) => (
              <article key={c.t} className="flex flex-col gap-2.5 rounded-[14px] border border-line bg-panel p-[22px]">
                <svg width="36" height="36" viewBox="0 0 36 36" aria-hidden="true" fill="none" stroke="#60A5FA" strokeWidth="1.8">
                  {c.frame}
                  {c.icon}
                </svg>
                <h3 className="m-0 text-[19px]">{c.t}</h3>
                <p className="m-0 text-[15px] leading-[1.55] text-ink-2">{c.d}</p>
              </article>
            ))}
          </div>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3">
            {[
              ["01", "#22C55E", "A fábrica opera", "Indicadores evoluem sozinhos"],
              ["02", "#F59E0B", "Surge uma anomalia", "O problema cresce aos poucos"],
              ["03", "#EF4444", "Pausa automática", "No limite crítico, tudo para"],
              ["04", "#3B82F6", "Equipes votam", "Pelo celular, sem ver os outros"],
              ["05", "#A78BFA", "Consequências", "Cada fábrica reage à decisão"],
            ].map(([n, c, t, d]) => (
              <div key={n} className="rounded-xl border border-line-2 bg-panel-2 p-4">
                <div className="mono text-[13px]" style={{ color: c }}>
                  {n}
                </div>
                <div className="mt-1 text-[15px] font-semibold">{t}</div>
                <div className="mt-1 text-[13px] text-muted">{d}</div>
              </div>
            ))}
          </div>
        </section>

        <section id="tecnologias" className="flex flex-col gap-6 pb-16 pt-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="disp m-0 text-[32px] font-bold">Tecnologias abordadas</h2>
            <span className="text-sm text-muted">8 temas fundamentais e 1 complementar, distribuídos pelas cinco simulações</span>
          </div>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-3">
            {HOME_TECHS.map((t) => (
              <article key={t.name} className="flex flex-col gap-2 rounded-xl border border-line bg-panel p-[18px]">
                <h3 className="m-0 text-[17px]">{t.name}</h3>
                {!t.core && <span className="self-start rounded bg-[#1C2940] px-2 py-0.5 text-[11px] font-semibold text-ink-2">Tema complementar</span>}
                <p className="m-0 text-sm leading-normal text-ink-2">{t.desc}</p>
                <span className="text-xs text-[#93C5FD]">{t.where}</span>
              </article>
            ))}
          </div>
        </section>

        <footer className="flex flex-wrap justify-between gap-3 border-t border-line-2 pb-10 pt-6 text-[13px] text-muted">
          <span>Fábrica 4.0 · Simulador industrial interativo · Grupo 2</span>
          <span className="text-[#FCD34D]">Todos os números, limites e resultados são fictícios, para fins educacionais.</span>
        </footer>
      </div>
    </div>
  );
}
