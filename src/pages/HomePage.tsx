import { useEffect, useRef, useState } from "react";
import {
  Activity,
  ArrowRight,
  Bot,
  Boxes,
  CheckCircle2,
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
  Presentation,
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
import { HOME_TECHS, SCENARIOS } from "../../shared/scenarios";
import { getSlideMeta, SLIDES } from "../../shared/slides";
import { ResponsiveSlideFrame } from "../components/SlideView";
import { Logo } from "../components/ui";

const ICON = { "aria-hidden": true, strokeWidth: 2 } as const;

const ctaBase =
  "inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl px-4 text-[14.5px] font-bold whitespace-nowrap no-underline transition-colors box-border";
const ctaPrimary = `${ctaBase} bg-info !text-white shadow-[0_10px_28px_-10px_rgba(59,130,246,0.75)] hover:bg-[#2563EB]`;
const ctaSecondary = `${ctaBase} border border-line-4 bg-panel !text-ink hover:border-info hover:bg-[#19263d]`;

const navLink =
  "inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2.5 text-[13.5px] font-medium whitespace-nowrap !text-ink-2 no-underline transition-colors hover:bg-panel/80 hover:!text-white";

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

/** Folha correspondente nos slides teóricos para cada tecnologia da lista. */
const TECH_SLIDE_FOLHA: Record<string, string> = {
  "Computação em nuvem": "05",
  "Internet das Coisas (IoT)": "06",
  "Big Data e análise de dados": "07",
  "Segurança digital": "08",
  "Manufatura digital": "09",
  "Manufatura aditiva": "10",
  "Integração vertical": "11",
  "Robótica avançada": "12",
  "Integração de sistemas": "11",
};

const FEATURED_SLIDE_INDICES = [1, 2, 5, 9] as const;

const LIVE_SIM_STATES = {
  alert: {
    label: "EXECUTANDO · ATENÇÃO",
    badgeClass: "bg-warn text-[#070c17]",
    dotClass: "bg-warn animate-pulse",
    eff: "86,4",
    temp: "86,7",
    tempTone: "text-[#FCD34D] border-warn/70",
    prod: "18.920",
    alertTitle: "ATENÇÃO",
    alertTone: "text-[#FCD34D] border-warn/40 bg-warn/5",
    alertText: "Temperatura da CNC-01 acima da faixa ideal (limite 90 °C)",
    tipY: 39,
    tipColor: "#F59E0B",
  },
  paused: {
    label: "PAUSA CRÍTICA · VOTAÇÃO",
    badgeClass: "bg-crit text-white",
    dotClass: "bg-crit animate-pulse",
    eff: "78,2",
    temp: "91,4",
    tempTone: "text-[#FCA5A5] border-crit/80",
    prod: "19.105",
    alertTitle: "PAUSA AUTOMÁTICA",
    alertTone: "text-[#FCA5A5] border-crit/45 bg-crit/10",
    alertText: "Equipes escolhendo ação no celular (A, B, C ou D)",
    tipY: 28,
    tipColor: "#EF4444",
  },
  recovered: {
    label: "RECUPERAÇÃO · ESTÁVEL",
    badgeClass: "bg-ok text-[#070c17]",
    dotClass: "bg-ok",
    eff: "93,8",
    temp: "71,2",
    tempTone: "text-[#86EFAC] border-ok/60",
    prod: "20.480",
    alertTitle: "ESTABILIZADO",
    alertTone: "text-[#86EFAC] border-ok/40 bg-ok/5",
    alertText: "Manutenção preditiva agendada sem parada não planejada",
    tipY: 74,
    tipColor: "#22C55E",
  },
} as const;

type LiveSimKey = keyof typeof LIVE_SIM_STATES;
type TechFilter = "all" | "core" | "complementar";

function useInView() {
  const ref = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(() => typeof IntersectionObserver === "undefined");

  useEffect(() => {
    const el = ref.current;
    if (!el || visible || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          io.disconnect();
        }
      },
      { threshold: 0.12 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [visible]);

  return { ref, visible };
}

function HeroStagePreview() {
  const [mode, setMode] = useState<"slides" | "live">("slides");
  const [simState, setSimState] = useState<LiveSimKey>("alert");
  const [slideIdx, setSlideIdx] = useState<number>(1);

  const sim = LIVE_SIM_STATES[simState];
  const slideMeta = getSlideMeta(slideIdx);

  return (
    <div className="relative flex min-w-0 flex-[1_1_480px] flex-col gap-3.5 rounded-2xl border border-line-4/80 bg-panel/95 p-4 shadow-[0_24px_64px_-24px_rgba(0,0,0,0.85)] backdrop-blur-sm sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line-2 pb-3">
        <div className="inline-flex rounded-xl border border-line bg-bg-deep p-1" role="tablist" aria-label="Pré-visualização do telão">
          <button
            type="button"
            role="tab"
            aria-selected={mode === "slides"}
            onClick={() => setMode("slides")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
              mode === "slides" ? "bg-[#F0BC00] text-[#1D2632]" : "text-muted hover:text-ink"
            }`}
          >
            <Presentation size={14} {...ICON} />
            Parte 1 · Slides (14)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "live"}
            onClick={() => setMode("live")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
              mode === "live" ? "bg-info text-white" : "text-muted hover:text-ink"
            }`}
          >
            <Activity size={14} {...ICON} />
            Parte 2 · Telão ao vivo
          </button>
        </div>

        <span className="mono whitespace-nowrap text-[11px] text-muted">{mode === "slides" ? `FOLHA ${slideMeta.num} / 14` : "SIMULAÇÃO AO VIVO"}</span>
      </div>

      {mode === "live" ? (
        <div key={`live-${simState}`} className="slide-enter flex flex-col gap-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className={`h-2.5 w-2.5 rounded-full ${sim.dotClass}`} />
              <span className="text-xs font-bold tracking-[.08em] text-ink-2">{sim.label}</span>
            </div>
            <span className="mono text-xs text-muted">08:14:30</span>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="home-fade-up rounded-xl border border-line bg-panel-2 p-3">
              <div className="text-[11px] text-muted">Eficiência</div>
              <div className="mono mt-0.5 text-[22px] font-bold sm:text-[26px]">
                {sim.eff}
                <span className="text-xs text-muted">%</span>
              </div>
            </div>
            <div className={`home-fade-up rounded-xl border bg-panel-2 p-3 transition-colors ${sim.tempTone}`} style={{ animationDelay: "70ms" }}>
              <div className="text-[11px] text-muted">Temperatura CNC-01</div>
              <div className="mono mt-0.5 text-[22px] font-bold sm:text-[26px]">
                {sim.temp}
                <span className="text-xs text-muted">°C</span>
              </div>
            </div>
            <div className="home-fade-up rounded-xl border border-line bg-panel-2 p-3" style={{ animationDelay: "140ms" }}>
              <div className="text-[11px] text-muted">Produção</div>
              <div className="mono mt-0.5 text-[22px] font-bold sm:text-[26px]">{sim.prod}</div>
            </div>
          </div>

          <div className="rounded-xl border border-line-2 bg-bg-deep/70 p-2.5">
            <div className="mb-1 flex items-center justify-between text-[11px] text-muted">
              <span>Histórico térmico (°C)</span>
              <span className="mono text-[#FCA5A5]">LIMITE 90 °C</span>
            </div>
            <svg viewBox="0 0 460 110" className="h-auto w-full overflow-visible">
              <line x1="0" y1="30" x2="460" y2="30" stroke="#EF4444" strokeDasharray="6 4" strokeWidth="1.5" opacity="0.85" />
              <line x1="0" y1="68" x2="460" y2="68" stroke="#1e2b44" strokeWidth="1" />
              <polygon
                points={`0,110 0,92 40,91 80,93 120,89 160,86 200,80 240,72 280,62 320,52 360,44 400,38 440,${sim.tipY + 3} 460,${sim.tipY} 460,110`}
                fill={sim.tipColor}
                fillOpacity=".15"
              />
              <polyline
                className="home-line-draw"
                points={`0,92 40,91 80,93 120,89 160,86 200,80 240,72 280,62 320,52 360,44 400,38 440,${sim.tipY + 3} 460,${sim.tipY}`}
                fill="none"
                stroke={sim.tipColor}
                strokeWidth="3"
                strokeLinejoin="round"
              />
              <circle className="home-chart-ping" cx="460" cy={sim.tipY} r="5" fill={sim.tipColor} />
              <circle cx="460" cy={sim.tipY} r="5" fill={sim.tipColor} />
            </svg>
          </div>

          <div className="relative h-7">
            <div className="belt absolute inset-0 rounded-md border border-line-4" />
            <div className="absolute inset-0 overflow-hidden">
              {[0, -1.5, -3, -4.5].map((d) => (
                <div key={d} className="prod absolute -left-5 top-1.5 h-3.5 w-3.5 rounded-[3px] bg-[#93C5FD]" style={{ animationDelay: `${d}s` }} />
              ))}
            </div>
          </div>

          <div className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-xs ${sim.alertTone}`}>
            <span className="inline-flex shrink-0 items-center gap-1.5 font-bold">
              <TriangleAlert size={14} {...ICON} />
              {sim.alertTitle}
            </span>
            <span className="text-ink-2">{sim.alertText}</span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
            <span className="text-[11px] text-muted">Simule o momento da aula:</span>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ["alert", "1. Anomalia"],
                  ["paused", "2. Pausa & voto"],
                  ["recovered", "3. Decisão aplicada"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSimState(key)}
                  className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    simState === key
                      ? "border-info bg-info/20 text-[#93C5FD]"
                      : "border-line bg-panel-2 text-muted hover:border-line-4 hover:text-ink"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div key="slides-preview" className="slide-enter flex flex-col gap-3.5">
          <div className="overflow-hidden rounded-xl border border-line-3 shadow-inner">
            <ResponsiveSlideFrame slide={slideIdx} animated />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line-2 bg-bg-deep/65 px-3 py-2.5">
            <div className="min-w-0">
              <div className="truncate text-xs font-bold text-ink">{slideMeta.title}</div>
              <div className="truncate text-[11px] text-muted">{slideMeta.subtitle}</div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Link
                to={`/slides?folha=${slideMeta.num}`}
                className="inline-flex items-center gap-1 rounded-lg border border-line bg-panel px-2.5 py-1 text-[11px] font-semibold !text-[#93C5FD] no-underline hover:border-[#F0BC00] hover:!text-[#FDE047]"
              >
                Tela cheia
                <ArrowRight size={12} {...ICON} />
              </Link>
              <button
                type="button"
                onClick={() => setMode("live")}
                className="inline-flex items-center gap-1 rounded-lg bg-info/15 px-2.5 py-1 text-[11px] font-semibold text-[#93C5FD] transition-colors hover:bg-info hover:text-white"
              >
                Ir para Parte 2
                <ArrowRight size={12} {...ICON} />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {[1, 2, 5, 9, 10].map((idx) => {
                const s = SLIDES[idx];
                if (!s) return null;
                return (
                  <button
                    key={s.num}
                    type="button"
                    onClick={() => setSlideIdx(idx)}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                      slideIdx === idx
                        ? "border-[#F0BC00] bg-[#F0BC00]/15 text-[#FDE047]"
                        : "border-line bg-panel-2 text-muted hover:border-line-4 hover:text-ink"
                    }`}
                  >
                    {s.num} · {idx === 0 ? "Capa" : idx === 1 ? "CNI" : idx === 4 ? "IoT" : idx === 8 ? "Aditiva" : "Vertical"}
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

export function HomePage() {
  const [techFilter, setTechFilter] = useState<TechFilter>("all");
  const howSec = useInView();
  const slidesSec = useInView();
  const scenariosSec = useInView();
  const techSec = useInView();
  const ctaSec = useInView();

  const filteredTechs = HOME_TECHS.filter((t) => {
    if (techFilter === "core") return !!t.core;
    if (techFilter === "complementar") return !t.core;
    return true;
  });

  return (
    <div className="relative min-h-screen bg-bg text-ink">
      {/* Cabeçalho fixo translúcido */}
      <header className="sticky top-0 z-30 border-b border-line/75 bg-bg/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1240px] items-center justify-between gap-3 px-6 py-3">
          <Link to="/" className="flex shrink-0 items-center gap-2.5 !text-ink no-underline">
            <Logo size={34} />
            <div className="flex items-baseline gap-2">
              <span className="disp text-lg font-bold tracking-tight whitespace-nowrap">Fábrica 4.0</span>
              <span className="mono hidden rounded border border-line-3 bg-panel px-1.5 py-0.5 text-[11px] text-[#93C5FD] xl:inline-block">
                SENAI · AIT-ELM-02
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-0.5 lg:flex" aria-label="Navegação principal">
            <Link className={navLink} to="/slides">
              <Presentation size={15} {...ICON} />
              Slides (14)
            </Link>
            <a className={navLink} href="#como">
              <Workflow size={15} {...ICON} />
              Como funciona
            </a>
            <a className={navLink} href="#cenarios">
              <Factory size={15} {...ICON} />
              Cenários
            </a>
            <a className={navLink} href="#tecnologias">
              <Cpu size={15} {...ICON} />
              Tecnologias
            </a>
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-line-4 bg-panel px-3 text-xs font-semibold whitespace-nowrap !text-ink no-underline transition-colors hover:border-info sm:text-[13.5px]"
              to="/entrar"
            >
              <Smartphone size={15} {...ICON} />
              <span className="hidden sm:inline">Entrar como equipe</span>
              <span className="sm:hidden">Equipe</span>
            </Link>
            <Link
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-info px-3.5 text-xs font-bold whitespace-nowrap !text-white no-underline transition-colors hover:bg-[#2563EB] sm:text-[13.5px]"
              to="/sala"
            >
              <Play size={14} fill="currentColor" {...ICON} />
              Iniciar sala
            </Link>
          </div>
        </div>
      </header>

      {/* Seção Hero com fundo técnico sutil */}
      <section className="relative overflow-hidden border-b border-line-2/80">
        <div className="home-grid-bg pointer-events-none absolute inset-0" aria-hidden="true" />
        <div
          className="home-glow-pulse pointer-events-none absolute -top-40 left-1/2 h-[420px] w-[760px] rounded-full bg-[radial-gradient(circle,rgba(59,130,246,0.18),transparent_70%)]"
          aria-hidden="true"
        />

        <div className="relative mx-auto box-border max-w-[1240px] px-6 pb-14 pt-12 lg:pb-16 lg:pt-16">
          <div className="flex flex-wrap items-center gap-10 lg:gap-12">
            <div className="flex min-w-0 flex-[1_1_500px] flex-col gap-6">
              <div className="home-fade-up flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-[#1E40AF] bg-[#172554]/60 px-3.5 py-1 text-[12px] font-bold tracking-[.11em] text-[#93C5FD]">
                  TECNOLOGIAS HABILITADORAS DA INDÚSTRIA 4.0
                </span>
                <span className="rounded-full border border-[#F0BC00]/40 bg-[#F0BC00]/10 px-3 py-1 text-[12px] font-semibold text-[#FDE047]">
                  Slides + Simulador ao vivo
                </span>
              </div>

              <h1 className="home-fade-up disp m-0 text-[clamp(38px,5vw,60px)] font-bold leading-[1.03] tracking-[-0.025em]" style={{ animationDelay: "70ms" }}>
                Da explicação no slide à <span className="text-[#60A5FA]">fábrica ao vivo</span> no telão.
              </h1>

              <p className="home-fade-up m-0 max-w-[560px] text-[18px] leading-[1.6] text-ink-2" style={{ animationDelay: "140ms" }}>
                Comece apresentando os <strong className="text-ink">14 slides animados</strong> diretamente no site e avance sem trocar de tela para a{" "}
                <strong className="text-ink">parte prática</strong>: uma célula industrial funcionando ao vivo em que as equipes decidem pelo celular.
              </p>

              <div className="home-fade-up flex flex-wrap gap-3" style={{ animationDelay: "210ms" }}>
                <Link className={ctaPrimary} to="/sala">
                  <Play size={17} fill="currentColor" {...ICON} />
                  Iniciar apresentação
                </Link>
                <Link className={ctaSecondary} to="/slides">
                  <Presentation size={17} {...ICON} />
                  Abrir slides (14)
                </Link>
                <Link className={ctaSecondary} to="/entrar">
                  <Smartphone size={17} {...ICON} />
                  Entrar como equipe
                </Link>
              </div>

              <div className="home-fade-up flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-line-2/80 pt-4 text-sm text-ink-2" style={{ animationDelay: "270ms" }}>
                <Link to="/ensaio" className="inline-flex items-center gap-1.5 font-semibold text-[#93C5FD] no-underline hover:underline">
                  <FlaskConical size={15} {...ICON} />
                  Abrir modo ensaio (sem celulares)
                  <ArrowRight size={14} {...ICON} />
                </Link>
                <span className="hidden h-4 w-px bg-line-3 sm:inline-block" aria-hidden="true" />
                <a href="#cenarios" className="inline-flex items-center gap-1.5 text-muted no-underline hover:text-ink">
                  <Factory size={15} {...ICON} />
                  Ver os 5 cenários práticos
                </a>
              </div>
            </div>

            <div className="home-fade-up flex min-w-0 flex-[1_1_480px]" style={{ animationDelay: "120ms" }}>
              <HeroStagePreview />
            </div>
          </div>

          {/* Faixa de métricas / destaques do sistema */}
          <div className="mt-12 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              { value: "14", label: "Folhas teóricas animadas", sub: "QR Code, capa técnica, CNI e 8 tecnologias" },
              { value: "05", label: "Cenários industriais", sub: "CNC, Armazém, Visão, Aditiva e Rede" },
              { value: "04", label: "Critérios de pontuação", sub: "Produtividade, Custo, Qualidade e Segurança" },
              { value: "03", label: "Telas sincronizadas", sub: "Apresentador, Telão e Celular em tempo real" },
            ].map((item, idx) => (
              <div
                key={item.label}
                className="home-fade-up home-card-hover rounded-xl border border-line bg-panel/80 px-4 py-3.5"
                style={{ animationDelay: `${280 + idx * 70}ms` }}
              >
                <div className="mono text-[26px] font-bold leading-none text-[#93C5FD]">{item.value}</div>
                <div className="mt-1.5 text-sm font-semibold text-ink">{item.label}</div>
                <div className="mt-0.5 text-xs text-muted">{item.sub}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="mx-auto box-border max-w-[1240px] px-6">
        {/* Como funciona: três telas + jornada em etapas */}
        <section id="como" ref={howSec.ref} className="flex flex-col gap-7 py-16">
          <div className={`flex flex-wrap items-end justify-between gap-4 ${howSec.visible ? "home-fade-up" : "opacity-0"}`}>
            <div>
              <span className="mono text-xs font-bold tracking-[.12em] text-[#93C5FD] uppercase">Arquitetura da atividade</span>
              <h2 className="disp m-0 mt-1 text-[32px] font-bold">Três telas, uma experiência contínua</h2>
            </div>
            <p className="m-0 max-w-[460px] text-sm leading-relaxed text-muted">
              Tudo roda sincronizado na mesma sala: você apresenta a teoria no telão e libera a prática para os celulares com um clique.
            </p>
          </div>

          <div className="grid grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-4">
            {[
              {
                role: "USO DO APRESENTADOR",
                t: "Central de comando",
                d: "Controle os 14 slides, inicie a simulação, abra a votação e consulte roteiro, perguntas e respostas esperadas sem expor nada ao telão.",
                Icon: LayoutDashboard,
                accent: "border-t-info",
                bullets: ["Avança slides e alterna para a prática", "Roteiro privado e notas de mediação"],
              },
              {
                role: "PROJETOR DA SALA",
                t: "Telão ao vivo",
                d: "Exibe os slides animados no início da aula e, em seguida, a fábrica em operação com indicadores, alertas, votação e placar final.",
                Icon: MonitorPlay,
                accent: "border-t-[#F0BC00]",
                bullets: ["Escala nativa em 1920×1080 para projetores", "QR Code instantâneo para entrada das equipes"],
              },
              {
                role: "DISPOSITIVO DA TURMA",
                t: "Celular das equipes",
                d: "Cada equipe entra pelo código da sala ou QR Code, lê o contexto da falha no momento crítico, vota nas opções A–D e acompanha seus pontos.",
                Icon: Smartphone,
                accent: "border-t-ok",
                bullets: ["Sem app para instalar — direto no navegador", "Voto sigiloso até a revelação coletiva"],
              },
            ].map(({ role, t, d, Icon, accent, bullets }, idx) => (
              <article
                key={t}
                className={`home-card-hover flex flex-col gap-3 rounded-2xl border border-line border-t-2 ${accent} bg-panel p-6 ${howSec.visible ? "home-fade-up" : "opacity-0"}`}
                style={howSec.visible ? { animationDelay: `${80 + idx * 90}ms` } : undefined}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#1E40AF] bg-[rgba(59,130,246,.12)] text-[#60A5FA]">
                    <Icon size={22} strokeWidth={1.8} aria-hidden="true" />
                  </span>
                  <span className="mono rounded border border-line-3 bg-panel-2 px-2 py-0.5 text-[10px] font-bold tracking-[.08em] text-muted">
                    {role}
                  </span>
                </div>
                <h3 className="m-0 text-[19px] font-bold">{t}</h3>
                <p className="m-0 text-[14.5px] leading-[1.6] text-ink-2">{d}</p>
                <ul className="m-0 mt-auto flex list-none flex-col gap-1.5 border-t border-line-2 pt-3 p-0 text-xs text-muted">
                  {bullets.map((b) => (
                    <li key={b} className="flex items-center gap-1.5">
                      <CheckCircle2 size={13} className="shrink-0 text-[#60A5FA]" {...ICON} />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>

          <div
            className={`rounded-2xl border border-line bg-panel-2 p-5 ${howSec.visible ? "home-fade-up" : "opacity-0"}`}
            style={howSec.visible ? { animationDelay: "320ms" } : undefined}
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-bold text-ink">Ciclo de cada rodada no simulador</span>
              <span className="mono rounded-md border border-[#F0BC00]/35 bg-[#F0BC00]/10 px-2.5 py-1 text-[11px] font-semibold text-[#FDE047]">
                ETAPA 0 · APRESENTAÇÃO DOS 14 SLIDES → PARTES 01 A 05 NA PRÁTICA
              </span>
            </div>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(190px,1fr))] gap-3">
              {(
                [
                  ["01", "#22C55E", "A fábrica opera", "Indicadores evoluem ao vivo", Factory],
                  ["02", "#F59E0B", "Surge uma anomalia", "O problema cresce aos poucos", TrendingUp],
                  ["03", "#EF4444", "Pausa automática", "No limite crítico, tudo para", CirclePause],
                  ["04", "#3B82F6", "Equipes votam", "Pelo celular, sem ver os outros", Vote],
                  ["05", "#A78BFA", "Consequências", "Cada fábrica reage à decisão", Scale],
                ] as const
              ).map(([n, c, t, d, Icon], idx) => (
                <div
                  key={n}
                  className="home-step-glow home-card-hover rounded-xl border border-line-2 bg-bg/70 p-4"
                  style={{ animationDelay: `${idx * 1}s` }}
                >
                  <div className="flex items-center justify-between" style={{ color: c }}>
                    <span className="mono text-xs font-bold">{n}</span>
                    <Icon size={18} {...ICON} />
                  </div>
                  <div className="mt-2 text-[15px] font-semibold text-ink">{t}</div>
                  <div className="mt-1 text-xs leading-relaxed text-muted">{d}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Slides teóricos integrados */}
        <section id="slides" ref={slidesSec.ref} className="flex flex-col gap-6 border-t border-line-2/80 py-14">
          <div className={`flex flex-wrap items-end justify-between gap-4 ${slidesSec.visible ? "home-fade-up" : "opacity-0"}`}>
            <div>
              <span className="mono text-xs font-bold tracking-[.12em] text-[#FDE047] uppercase">Parte 1 · Exposição teórica</span>
              <h2 className="disp m-0 mt-1 text-[32px] font-bold">Apresentação integrada (14 folhas)</h2>
            </div>
            <Link
              to="/slides"
              className="inline-flex items-center gap-2 rounded-xl border border-line-4 bg-panel px-4 py-2.5 text-sm font-semibold !text-ink no-underline transition-colors hover:border-[#F0BC00]"
            >
              <Presentation size={16} className="text-[#FDE047]" {...ICON} />
              Abrir apresentação em tela cheia
              <ArrowRight size={15} {...ICON} />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURED_SLIDE_INDICES.map((idx, pos) => {
              const s = SLIDES[idx];
              if (!s) return null;
              return (
                <Link
                  key={s.num}
                  to={`/slides?folha=${s.num}`}
                  className={`home-card-hover group flex flex-col overflow-hidden rounded-2xl border border-line bg-panel no-underline transition-colors hover:border-[#F0BC00] ${
                    slidesSec.visible ? "home-fade-up" : "opacity-0"
                  }`}
                  style={slidesSec.visible ? { animationDelay: `${90 + pos * 85}ms` } : undefined}
                >
                  <div className="overflow-hidden border-b border-line-2">
                    <div className="transition-transform duration-300 group-hover:scale-[1.03]">
                      <ResponsiveSlideFrame slide={s.index} animated={false} />
                    </div>
                  </div>
                  <div className="flex flex-col gap-1 p-3.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="mono font-bold text-[#FDE047]">FOLHA {s.num}</span>
                      <span className="text-muted transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-ink">Abrir →</span>
                    </div>
                    <div className="text-sm font-bold text-ink">{s.title}</div>
                    <div className="line-clamp-1 text-xs text-muted">{s.subtitle}</div>
                  </div>
                </Link>
              );
            })}
          </div>

          <div
            className={`flex flex-wrap items-center gap-1.5 rounded-xl border border-line-2 bg-panel-2 p-3 ${slidesSec.visible ? "home-fade-up" : "opacity-0"}`}
            style={slidesSec.visible ? { animationDelay: "360ms" } : undefined}
          >
            <span className="mr-2 text-xs font-semibold text-muted">Ir direto para a folha:</span>
            {SLIDES.map((s) => (
              <Link
                key={s.num}
                to={`/slides?folha=${s.num}`}
                title={`${s.num} — ${s.title}`}
                className="mono inline-flex h-8 items-center rounded-lg border border-line bg-panel px-2.5 text-xs font-semibold !text-ink-2 no-underline transition-all hover:-translate-y-0.5 hover:border-[#F0BC00] hover:!text-[#FDE047]"
              >
                {s.num}
              </Link>
            ))}
          </div>
        </section>

        {/* Os 5 cenários práticos */}
        <section id="cenarios" ref={scenariosSec.ref} className="flex flex-col gap-6 border-t border-line-2/80 py-14">
          <div className={`flex flex-wrap items-end justify-between gap-4 ${scenariosSec.visible ? "home-fade-up" : "opacity-0"}`}>
            <div>
              <span className="mono text-xs font-bold tracking-[.12em] text-[#93C5FD] uppercase">Parte 2 · Prática interativa</span>
              <h2 className="disp m-0 mt-1 text-[32px] font-bold">Os 5 cenários da simulação</h2>
            </div>
            <Link
              to="/ensaio"
              className="inline-flex items-center gap-2 rounded-xl border border-line-4 bg-panel px-4 py-2.5 text-sm font-semibold !text-ink no-underline transition-colors hover:border-info"
            >
              <FlaskConical size={16} className="text-[#93C5FD]" {...ICON} />
              Testar cenários no modo ensaio
              <ArrowRight size={15} {...ICON} />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {SCENARIOS.map((sc, idx) => (
              <article
                key={sc.id}
                className={`home-card-hover flex flex-col gap-3 rounded-2xl border border-line bg-panel p-5 ${scenariosSec.visible ? "home-fade-up" : "opacity-0"}`}
                style={scenariosSec.visible ? { animationDelay: `${80 + idx * 80}ms` } : undefined}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="mono inline-flex items-center gap-1.5 rounded-md bg-info/15 px-2.5 py-1 text-xs font-bold text-[#93C5FD]">
                    <span className="h-1.5 w-1.5 rounded-full bg-info animate-pulse" />
                    CENÁRIO 0{sc.n}
                  </span>
                  <span className="mono rounded border border-line-3 bg-panel-2 px-2 py-0.5 text-xs text-muted">
                    {sc.equip} · {sc.equipName}
                  </span>
                </div>
                <h3 className="m-0 text-[18px] font-bold text-ink">{sc.short}</h3>
                <p className="m-0 text-sm leading-relaxed text-ink-2">{sc.objective}</p>
                <div className="mt-auto flex flex-wrap gap-1.5 border-t border-line-2 pt-3">
                  {sc.tech.map((t) => (
                    <span key={t.name} className="rounded-md border border-line-3 bg-panel-2 px-2 py-0.5 text-[11px] font-medium text-muted">
                      {t.name}
                    </span>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Tecnologias abordadas */}
        <section id="tecnologias" ref={techSec.ref} className="flex flex-col gap-6 border-t border-line-2/80 py-14">
          <div className={`flex flex-wrap items-end justify-between gap-4 ${techSec.visible ? "home-fade-up" : "opacity-0"}`}>
            <div>
              <span className="mono text-xs font-bold tracking-[.12em] text-[#93C5FD] uppercase">Base conceitual</span>
              <h2 className="disp m-0 mt-1 text-[32px] font-bold">Tecnologias abordadas</h2>
              <p className="m-0 mt-1 text-sm text-muted">8 temas fundamentais e 1 complementar, conectados aos slides e às cinco simulações</p>
            </div>

            <div className="inline-flex rounded-xl border border-line bg-panel p-1" role="tablist" aria-label="Filtrar tecnologias">
              {(
                [
                  ["all", `Todas (${HOME_TECHS.length})`],
                  ["core", "8 Fundamentais"],
                  ["complementar", "Complementar"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={techFilter === key}
                  onClick={() => setTechFilter(key)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    techFilter === key ? "bg-info text-white" : "text-muted hover:text-ink"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div key={techFilter} className="grid grid-cols-[repeat(auto-fit,minmax(270px,1fr))] gap-3.5">
            {filteredTechs.map((t, idx) => {
              const Icon = TECH_ICONS[t.name] ?? Cpu;
              const folha = TECH_SLIDE_FOLHA[t.name];
              return (
                <article
                  key={t.name}
                  className={`home-card-hover group flex flex-col gap-2.5 rounded-2xl border border-line bg-panel p-5 ${techSec.visible ? "home-fade-up" : "opacity-0"}`}
                  style={techSec.visible ? { animationDelay: `${idx * 55}ms` } : undefined}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#1E40AF]/60 bg-[#172554] text-[#93C5FD] transition-transform duration-200 group-hover:scale-110">
                        <Icon size={20} {...ICON} />
                      </span>
                      <div>
                        <h3 className="m-0 text-[16.5px] font-bold text-ink">{t.name}</h3>
                        {!t.core && (
                          <span className="mt-0.5 inline-block rounded bg-[#1C2940] px-2 py-0.5 text-[10px] font-semibold text-ink-2">
                            Tema complementar
                          </span>
                        )}
                      </div>
                    </div>
                    {folha && (
                      <Link
                        to={`/slides?folha=${folha}`}
                        className="mono shrink-0 rounded border border-line-3 bg-panel-2 px-2 py-0.5 text-[11px] font-semibold !text-[#FDE047] no-underline hover:border-[#F0BC00]"
                      >
                        Folha {folha}
                      </Link>
                    )}
                  </div>
                  <p className="m-0 text-sm leading-relaxed text-ink-2">{t.desc}</p>
                  <span className="mt-auto pt-1 text-xs font-medium text-[#93C5FD]">{t.where}</span>
                </article>
              );
            })}
          </div>
        </section>

        {/* Chamada final para iniciar */}
        <section ref={ctaSec.ref} className="pb-14 pt-4">
          <div
            className={`home-card-hover flex flex-wrap items-center justify-between gap-6 rounded-2xl border border-line-4 bg-[linear-gradient(135deg,#151f32_0%,#0f182b_100%)] p-6 sm:p-8 ${
              ctaSec.visible ? "home-fade-up" : "opacity-0"
            }`}
          >
            <div className="max-w-[600px]">
              <span className="mono text-xs font-bold tracking-[.12em] text-[#FDE047] uppercase">Pronto para conduzir a turma?</span>
              <h2 className="disp m-0 mt-1 text-[28px] font-bold">Inicie pelos slides e passe para a fábrica ao vivo no mesmo endereço.</h2>
              <p className="m-0 mt-2 text-sm leading-relaxed text-ink-2">
                Ao criar uma sala, o telão abre automaticamente na Folha 01/14. Quando terminar a parte teórica, libere o QR Code e comece os cenários práticos.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link className={ctaPrimary} to="/sala">
                <Play size={17} fill="currentColor" {...ICON} />
                Criar sala ao vivo
              </Link>
              <Link className={ctaSecondary} to="/ensaio">
                <FlaskConical size={17} {...ICON} />
                Modo ensaio
              </Link>
            </div>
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
            Todos os números, limites e resultados são fictícios, para fins educacionais.
          </span>
        </footer>
      </div>
    </div>
  );
}
