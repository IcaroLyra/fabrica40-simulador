import {
  ArrowRight,
  Bot,
  Boxes,
  CirclePause,
  Cloud,
  Cpu,
  Database,
  Factory,
  FlaskConical,
  Info,
  Layers,
  LayoutDashboard,
  MonitorPlay,
  Network,
  Play,
  Printer,
  RadioTower,
  Scale,
  ShieldCheck,
  Smartphone,
  TrendingUp,
  TriangleAlert,
  Vote,
  Workflow,
  type LucideIcon,
} from "lucide-react";
import { Link } from "react-router";
import { BUILD, buildLabel } from "../../shared/build";
import { HOME_TECHS } from "../../shared/scenarios";
import { Logo } from "../components/ui";

const cta = "inline-flex min-h-[52px] items-center gap-2.5 rounded-xl px-[22px] text-base font-bold no-underline box-border";
const c1 = `${cta} bg-info !text-white hover:bg-[#2563EB]`;
const c2 = `${cta} border border-line-4 bg-panel !text-ink hover:border-info`;
/** Ícone de cada tecnologia (Lucide). */
const TECH_ICONS: Record<string, LucideIcon> = {
  "Internet das Coisas (IoT)": RadioTower,
  "Computação em nuvem": Cloud,
  "Big Data e análise de dados": Database,
  "Integração vertical": Layers,
  "Robótica avançada": Bot,
  "Manufatura digital": Boxes,
  "Manufatura aditiva": Printer,
  "Segurança digital": ShieldCheck,
  "Integração de sistemas": Network,
};
const ICON = { "aria-hidden": true, strokeWidth: 2 } as const;
const c3 = "inline-flex min-h-11 items-center gap-2 rounded-xl border border-transparent px-4 text-sm font-medium !text-ink-2 no-underline hover:border-line-3 hover:!text-white";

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
              <Workflow size={16} {...ICON} />
              Como funciona
            </a>
            <a className={c3} href="#tecnologias">
              <Cpu size={16} {...ICON} />
              Tecnologias
            </a>
            <Link className={c3} to="/ensaio">
              <FlaskConical size={16} {...ICON} />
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
                <Play size={18} fill="currentColor" {...ICON} />
                Iniciar apresentação
              </Link>
              <Link className={c2} to="/entrar">
                <Smartphone size={18} {...ICON} />
                Entrar como equipe
              </Link>
              <a className={c2} href="#tecnologias">
                <Cpu size={18} {...ICON} />
                Conhecer as tecnologias
              </a>
            </div>
            <Link to="/ensaio" className="inline-flex items-center gap-1.5 self-start text-sm">
              <FlaskConical size={15} {...ICON} />
              Abrir o modo ensaio — fábrica completa e equipes simuladas, sem celulares
              <ArrowRight size={15} {...ICON} />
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
              <span className="inline-flex items-center gap-1.5 font-bold text-[#FCD34D]">
                <TriangleAlert size={14} {...ICON} />
                ATENÇÃO
              </span>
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
                Icon: LayoutDashboard,
              },
              {
                t: "Telão",
                d: "A fábrica ao vivo para a turma: indicadores, alertas, votações, consequências e placar. Nunca mostra anotações privadas.",
                Icon: MonitorPlay,
              },
              {
                t: "Celular das equipes",
                d: "Cada equipe entra pelo código ou QR Code, vota nas decisões e acompanha a própria pontuação.",
                Icon: Smartphone,
              },
            ].map(({ t, d, Icon }) => (
              <article key={t} className="flex flex-col gap-2.5 rounded-[14px] border border-line bg-panel p-[22px]">
                <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#1E40AF] bg-[rgba(59,130,246,.12)] text-[#60A5FA]">
                  <Icon size={26} strokeWidth={1.8} aria-hidden="true" />
                </span>
                <h3 className="m-0 text-[19px]">{t}</h3>
                <p className="m-0 text-[15px] leading-[1.55] text-ink-2">{d}</p>
              </article>
            ))}
          </div>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3">
            {(
              [
                ["01", "#22C55E", "A fábrica opera", "Indicadores evoluem sozinhos", Factory],
                ["02", "#F59E0B", "Surge uma anomalia", "O problema cresce aos poucos", TrendingUp],
                ["03", "#EF4444", "Pausa automática", "No limite crítico, tudo para", CirclePause],
                ["04", "#3B82F6", "Equipes votam", "Pelo celular, sem ver os outros", Vote],
                ["05", "#A78BFA", "Consequências", "Cada fábrica reage à decisão", Scale],
              ] as const
            ).map(([n, c, t, d, Icon]) => (
              <div key={n} className="rounded-xl border border-line-2 bg-panel-2 p-4">
                <div className="flex items-center justify-between" style={{ color: c }}>
                  <span className="mono text-[13px]">{n}</span>
                  <Icon size={20} {...ICON} />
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
            {HOME_TECHS.map((t) => {
              const Icon = TECH_ICONS[t.name] ?? Cpu;
              return (
                <article key={t.name} className="flex flex-col gap-2 rounded-xl border border-line bg-panel p-[18px]">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#172554] text-[#93C5FD]">
                      <Icon size={22} {...ICON} />
                    </span>
                    <h3 className="m-0 text-[17px]">{t.name}</h3>
                  </div>
                {!t.core && <span className="self-start rounded bg-[#1C2940] px-2 py-0.5 text-[11px] font-semibold text-ink-2">Tema complementar</span>}
                <p className="m-0 text-sm leading-normal text-ink-2">{t.desc}</p>
                  <span className="text-xs text-[#93C5FD]">{t.where}</span>
                </article>
              );
            })}
          </div>
        </section>

        <footer className="flex flex-wrap justify-between gap-3 border-t border-line-2 pb-10 pt-6 text-[13px] text-muted">
          <span>
            Fábrica 4.0 · Simulador industrial interativo · Grupo 2 ·{" "}
            <span className="mono" data-testid="build-version" title={BUILD.builtAt ? `Build ${BUILD.builtAt}` : undefined}>
              {buildLabel()}
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#FCD34D]">
            <Info size={15} {...ICON} />
            Todos os números, limites e resultados são fictícios, para fins educacionais.</span>
        </footer>
      </div>
    </div>
  );
}
