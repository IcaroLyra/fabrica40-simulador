/**
 * Renderizador fiel dos 14 slides ("Tecnologias Habilitadoras da Indústria 4.0")
 * em palco nativo 1920×1080 com animações técnicas para projeção no telão e em /slides.
 */
import { createContext, useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { SLIDE_COUNT } from "../../shared/slides";
import { JoinQr } from "./ui";

const DARK_BG = "#1D2632";
const LIGHT_BG = "#ECE8DD";
const YELLOW = "#F0BC00";
const INK_DARK = "#1D2632";
const INK_LIGHT = "#F1ECE1";

const CNI_SURVEY = "https://www.portaldaindustria.com.br/estatisticas/sondesp-83-industria-40-cinco-anos-depois/";

function delay(ms: number, animated: boolean): CSSProperties | undefined {
  return animated ? { animationDelay: `${ms}ms` } : undefined;
}

/** Contador numérico suave (renderiza valor final no SSR e quando animated=false). */
function AnimatedNumber({
  value,
  suffix = "",
  duration = 950,
  startDelay = 240,
  animated = true,
}: {
  value: number;
  suffix?: string;
  duration?: number;
  startDelay?: number;
  animated?: boolean;
}) {
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    if (!animated || typeof window === "undefined") {
      setDisplay(value);
      return;
    }
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setDisplay(value);
      return;
    }
    setDisplay(0);
    let raf = 0;
    const timer = window.setTimeout(() => {
      const t0 = performance.now();
      const tick = (now: number) => {
        const p = Math.min(1, (now - t0) / duration);
        const eased = 1 - Math.pow(1 - p, 3);
        setDisplay(Math.round(value * eased));
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }, startDelay);
    return () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(raf);
    };
  }, [value, duration, startDelay, animated]);

  return (
    <>
      {display}
      {suffix}
    </>
  );
}

function buildGearPoints(cx: number, cy: number, teeth: number, rOut: number, rRoot: number): string {
  const step = (Math.PI * 2) / teeth;
  const pts: string[] = [];
  for (let i = 0; i < teeth; i++) {
    const a = -Math.PI / 2 + i * step;
    const angles = [a - step * 0.25, a - step * 0.13, a + step * 0.13, a + step * 0.25];
    const radii = [rRoot, rOut, rOut, rRoot];
    for (let j = 0; j < 4; j++) {
      const ang = angles[j]!;
      const r = radii[j]!;
      pts.push(`${(cx + Math.cos(ang) * r).toFixed(1)},${(cy + Math.sin(ang) * r).toFixed(1)}`);
    }
  }
  return pts.join(" ");
}

function GearDiagram({ animated }: { animated: boolean }) {
  const cx = 248;
  const cy = 296;
  const teeth = 14;
  const rOut = 192;
  const rRoot = 150;
  const pts = buildGearPoints(cx, cy, teeth, rOut, rRoot);

  // Pinhão acoplado (Z = 7 → gira 2× mais rápido no sentido inverso)
  const pCx = 508;
  const pCy = 196;
  const pPts = buildGearPoints(pCx, pCy, 7, 102, 68);

  return (
    <svg viewBox="0 0 640 560" className="h-auto w-[610px] shrink-0" role="img" aria-label="Desenho técnico de engrenagem acoplada com 14 dentes e diâmetro de 460">
      {/* Cota Ø 460 com traçado animado */}
      <line x1={cx - rOut} y1={42} x2={cx - rOut} y2={240} stroke={YELLOW} strokeWidth="2" className={animated ? "slide-draw" : ""} />
      <line x1={cx + rOut} y1={42} x2={cx + rOut} y2={240} stroke={YELLOW} strokeWidth="2" className={animated ? "slide-draw" : ""} style={delay(120, animated)} />
      <line x1={cx - rOut + 10} y1={56} x2={cx + rOut - 10} y2={56} stroke={YELLOW} strokeWidth="2.4" className={animated ? "slide-draw" : ""} style={delay(180, animated)} />
      <polygon points={`${cx - rOut},56 ${cx - rOut + 15},49 ${cx - rOut + 15},63`} fill={YELLOW} />
      <polygon points={`${cx + rOut},56 ${cx + rOut - 15},49 ${cx + rOut - 15},63`} fill={YELLOW} />
      <text x={cx} y={32} textAnchor="middle" fill={YELLOW} fontSize="22" fontFamily="IBM Plex Mono, JetBrains Mono, monospace" fontWeight="500">
        Ø 460
      </text>

      {/* Pinhão acoplado menor (Z = 7) */}
      <g className={animated ? "slide-gear-spin-rev" : ""} style={{ transformOrigin: `${pCx}px ${pCy}px` }}>
        <polygon points={pPts} fill="#252E38" stroke="#9EA8B4" strokeWidth="1.8" strokeLinejoin="miter" />
        <circle cx={pCx} cy={pCy} r={40} fill="none" stroke="#9EA8B4" strokeWidth="1.5" strokeDasharray="6 5" />
      </g>
      <circle cx={pCx} cy={pCy} r={16} fill={YELLOW} />

      {/* Conjunto giratório principal (Z = 14) */}
      <g className={animated ? "slide-gear-spin" : ""} style={{ transformOrigin: `${cx}px ${cy}px` }}>
        <polygon points={pts} fill="#2E363E" stroke="#E4E1D8" strokeWidth="2" strokeLinejoin="miter" />
        <circle cx={cx} cy={cy} r={102} fill="none" stroke="#E4E1D8" strokeWidth="1.5" strokeDasharray="9 7" />
        {[0, 90, 180, 270].map((deg) => {
          const rad = (deg * Math.PI) / 180;
          return <circle key={deg} cx={cx + Math.cos(rad) * 102} cy={cy + Math.sin(rad) * 102} r={20} fill="#28313A" stroke="#E4E1D8" strokeWidth="1.6" />;
        })}
        <circle cx={cx} cy={cy} r={58} fill="none" stroke="#E4E1D8" strokeWidth="1.8" />
      </g>

      {/* Cubo com chaveta e linhas de centro fixas */}
      <circle cx={cx} cy={cy} r={31} fill={YELLOW} />
      <rect x={cx - 8} y={cy - 39} width={16} height={14} fill={YELLOW} />
      <line x1={cx - rOut - 38} y1={cy} x2={cx + rOut + 76} y2={cy} stroke={YELLOW} strokeWidth="1.8" strokeDasharray="18 7 4 7" />
      <line x1={cx} y1={68} x2={cx} y2={cy + rOut + 42} stroke={YELLOW} strokeWidth="1.8" strokeDasharray="18 7 4 7" />

      {/* Z = 14 */}
      <text x={460} y={430} fill="#C8D0D8" fontSize="24" fontFamily="IBM Plex Mono, JetBrains Mono, monospace" fontWeight="500">
        Z = 14
      </text>
      <text x={460} y={466} fill="#9EA8B4" fontSize="22" fontFamily="IBM Plex Mono, JetBrains Mono, monospace">
        Z = 7 · 2×
      </text>
    </svg>
  );
}

function SlideBadge({ children, animated = true }: { children: string; animated?: boolean }) {
  return (
    <span className={`slide-mono inline-block self-start bg-[#F0BC00] px-[16px] py-[6px] text-[24px] font-bold tracking-[.06em] text-[#1D2632] uppercase ${animated ? "slide-badge-pop" : ""}`}>
      {children}
    </span>
  );
}

/** Desligado nas miniaturas: elas ficam dentro de botões e não devem conter links focáveis. */
const SlideLinksContext = createContext(true);

/** Lista de tópicos padrão dos slides: uma ideia por tópico, marcador quadrado amarelo. */
function BulletList({
  items,
  animated,
  size = "text-[38px]",
  color = "text-[#1D2632]",
  className = "",
  baseDelay = 100,
}: {
  items: string[];
  animated: boolean;
  size?: string;
  color?: string;
  className?: string;
  baseDelay?: number;
}) {
  return (
    <ul className={`m-0 flex list-none flex-col gap-5 p-0 leading-[1.3] ${size} ${color} ${className}`}>
      {items.map((t, i) => (
        <li key={t} className={`flex items-start gap-4 ${animated ? "slide-stagger" : ""}`} style={delay(baseDelay + i * 120, animated)}>
          <span className="mt-[0.4em] h-[14px] w-[14px] shrink-0 bg-[#F0BC00]" aria-hidden="true" />
          <span>{t}</span>
        </li>
      ))}
    </ul>
  );
}

function SlideSource({ href, children, prefix = true }: { href: string; children: ReactNode; prefix?: boolean }) {
  const label = prefix ? "Fonte: " : "";
  if (!useContext(SlideLinksContext)) return <span>{label}{children}</span>;
  return (
    <>
      {label}
      <a href={href} target="_blank" rel="noopener noreferrer" className="!text-inherit underline">
        {children}
      </a>
    </>
  );
}

function LightFrame({
  badge,
  title,
  folha,
  footerLeft = "TECNOLOGIAS HABILITADORAS · INDÚSTRIA 4.0",
  hazardLeft = false,
  animated = true,
  children,
}: {
  badge: string;
  title: ReactNode;
  folha: string;
  footerLeft?: ReactNode;
  hazardLeft?: boolean;
  animated?: boolean;
  children: ReactNode;
}) {
  const [cur, total] = folha.split("/").map(Number);
  const pct = cur && total ? Math.round((cur / total) * 100) : 100;

  return (
    <div
      className={`slide-body relative box-border flex h-[1080px] w-[1920px] overflow-hidden select-none ${animated ? "slide-stage-enter" : ""}`}
      style={{ background: LIGHT_BG, color: INK_DARK }}
    >
      {hazardLeft && <div className={`slide-hazard-v h-full w-[26px] shrink-0 ${animated ? "slide-hazard-v-anim" : ""}`} aria-hidden="true" />}
      <div className={`box-border flex h-full grow flex-col p-[42px] ${hazardLeft ? "pl-[38px]" : ""}`}>
        <div className="box-border flex h-full w-full flex-col overflow-hidden border border-[#1D2632] px-[84px] pb-[36px] pt-[56px]">
          <div className={animated ? "slide-enter" : ""}>
            <SlideBadge animated={animated}>{badge}</SlideBadge>
            <h1 className="slide-disp m-0 mt-[24px] text-[88px] font-bold uppercase leading-[0.96] tracking-[-0.005em] text-[#1D2632]">{title}</h1>
          </div>
          <div className="flex min-h-0 grow flex-col">{children}</div>
          <footer className="slide-mono mt-auto flex flex-col gap-2.5 pt-3 text-[24px] text-[#5B6470]">
            <div className="h-[3px] w-full bg-[#D5CFC2]">
              <div className={`h-full bg-[#1D2632] ${animated ? "slide-bar-grow" : ""}`} style={{ width: `${pct}%`, ...(delay(120, animated) ?? {}) }} />
            </div>
            <div className="flex items-center justify-between">
              <span>{footerLeft}</span>
              <span>FOLHA {folha}</span>
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
}

function DarkFrame({
  badge,
  title,
  folha,
  footerLeft = "TECNOLOGIAS HABILITADORAS · INDÚSTRIA 4.0",
  animated = true,
  children,
}: {
  badge: string;
  title: ReactNode;
  folha: string;
  footerLeft?: ReactNode;
  animated?: boolean;
  children: ReactNode;
}) {
  const [cur, total] = folha.split("/").map(Number);
  const pct = cur && total ? Math.round((cur / total) * 100) : 100;

  return (
    <div
      className={`slide-body box-border flex h-[1080px] w-[1920px] flex-col overflow-hidden p-[42px] select-none ${animated ? "slide-stage-enter" : ""}`}
      style={{ background: DARK_BG, color: INK_LIGHT }}
    >
      <div className="box-border flex h-full w-full flex-col overflow-hidden border border-[#6E7884] px-[84px] pb-[36px] pt-[56px]">
        <div className={animated ? "slide-enter" : ""}>
          <SlideBadge animated={animated}>{badge}</SlideBadge>
          <h1 className="slide-disp m-0 mt-[24px] text-[88px] font-bold uppercase leading-[0.96] tracking-[-0.005em] text-[#F1ECE1]">{title}</h1>
        </div>
        <div className="flex min-h-0 grow flex-col">{children}</div>
        <footer className="slide-mono mt-auto flex flex-col gap-2.5 pt-3 text-[24px] text-[#9EA8B4]">
          <div className="h-[3px] w-full bg-[#313D4C]">
            <div className={`h-full bg-[#F0BC00] ${animated ? "slide-bar-grow" : ""}`} style={{ width: `${pct}%`, ...(delay(120, animated) ?? {}) }} />
          </div>
          <div className="flex items-center justify-between">
            <span>{footerLeft}</span>
            <span>FOLHA {folha}</span>
          </div>
        </footer>
      </div>
    </div>
  );
}

/** Dados para o QR Code de entrada na sala, exibido na capa quando há sala ao vivo. */
export interface SlideJoin {
  url: string;
  host: string;
  loopback: boolean;
  code: string;
}

function Slide0Join({ animated, join = null }: { animated: boolean; join?: SlideJoin | null }) {
  return (
    <div
      className={`slide-body relative box-border flex h-[1080px] w-[1920px] flex-col overflow-hidden select-none ${animated ? "slide-stage-enter" : ""}`}
      style={{ background: DARK_BG, color: INK_LIGHT }}
      data-testid="slide-join"
    >
      <div className="box-border flex min-h-0 grow flex-col px-[42px] pb-[28px] pt-[42px]">
        <div className="box-border flex h-full w-full items-center justify-between gap-[80px] border border-[#6E7884] px-[110px]">
          <div className={`flex max-w-[860px] flex-col ${animated ? "slide-enter" : ""}`}>
            <div className="slide-mono flex items-center gap-3 text-[26px] font-semibold tracking-[.14em] text-[#F0BC00]">
              <span className={`inline-block h-3 w-3 rounded-full bg-[#F0BC00] ${animated ? "slide-pulse-dot" : ""}`} aria-hidden="true" />
              <span>FÁBRICA 4.0 · SIMULADOR</span>
            </div>
            <h1 className="slide-disp m-0 mt-[26px] text-[128px] font-bold uppercase leading-[0.94] tracking-[-0.005em] text-[#F1ECE1]">
              ENTRE
              <br />
              NA SALA
            </h1>
            <ol className={`slide-mono m-0 mt-[44px] flex list-none flex-col gap-5 p-0 text-[34px] text-[#D7DDE5] ${animated ? "slide-stagger" : ""}`} style={delay(160, animated)}>
              <li className="flex items-center gap-4">
                <span className="flex h-[44px] w-[44px] items-center justify-center bg-[#F0BC00] text-[30px] font-bold text-[#1D2632]">1</span>
                Aponte a câmera do celular para o QR Code
              </li>
              <li className="flex items-center gap-4">
                <span className="flex h-[44px] w-[44px] items-center justify-center bg-[#F0BC00] text-[30px] font-bold text-[#1D2632]">2</span>
                Digite o nome da sua equipe
              </li>
              <li className="flex items-center gap-4">
                <span className="flex h-[44px] w-[44px] items-center justify-center bg-[#F0BC00] text-[30px] font-bold text-[#1D2632]">3</span>
                Aguarde o início da apresentação
              </li>
            </ol>
            <div className={`mt-[40px] max-w-[820px] border-l-[6px] border-[#F0BC00] pl-6 ${animated ? "slide-stagger" : ""}`} style={delay(300, animated)}>
              <div className="slide-disp text-[46px] font-bold uppercase leading-none text-[#F0BC00]">Vai ter simulação no final!</div>
              <p className="m-0 mt-3 text-[30px] leading-[1.4] text-[#F1ECE1]">
                Entre agora pelo celular para participar: as equipes vão tomar decisões numa fábrica virtual e comparar os resultados.
              </p>
            </div>
          </div>
          <div className={`flex shrink-0 flex-col items-center gap-6 ${animated ? "slide-stagger" : ""}`} style={delay(220, animated)}>
            {join ? (
              <>
                <div className={join.loopback ? "" : "bg-[#F1ECE1] p-6"}>
                  <JoinQr url={join.url} loopback={join.loopback} size={440} label={`QR Code de acesso à sala ${join.code}`} />
                </div>
                <div className="flex flex-col items-center gap-1">
                  <span className="text-[26px] text-[#A8B2BE]">Código da sala</span>
                  <span className="slide-mono text-[72px] font-bold leading-none tracking-[.14em] text-[#F1ECE1]">{join.code}</span>
                  <span className="slide-mono text-[26px] text-[#A8B2BE]">{join.host}</span>
                </div>
              </>
            ) : (
              <div className="flex h-[440px] w-[440px] items-center justify-center border-2 border-dashed border-[#6E7884] p-10 text-center text-[30px] leading-[1.4] text-[#A8B2BE]">
                O QR Code aparece aqui quando o telão está ligado a uma sala ao vivo.
              </div>
            )}
          </div>
        </div>
      </div>
      <div className={`slide-hazard-h h-[38px] w-full shrink-0 ${animated ? "slide-hazard-h-anim" : ""}`} aria-hidden="true" />
    </div>
  );
}

function Slide1Cover({ animated }: { animated: boolean }) {
  return (
    <div
      className={`slide-body relative box-border flex h-[1080px] w-[1920px] flex-col overflow-hidden select-none ${animated ? "slide-stage-enter" : ""}`}
      style={{ background: DARK_BG, color: INK_LIGHT }}
    >
      <div className="box-border flex min-h-0 grow flex-col px-[42px] pb-[28px] pt-[42px]">
        <div className="box-border flex h-full w-full flex-col justify-between border border-[#6E7884] px-[84px] pb-[44px] pt-[56px]">
          <div className="flex items-start justify-between gap-8">
            <div className={`flex max-w-[980px] flex-col ${animated ? "slide-enter" : ""}`}>
              <div className="slide-mono flex items-center gap-3 text-[26px] font-semibold tracking-[.14em] text-[#F0BC00]">
                <span className={`inline-block h-3 w-3 rounded-full bg-[#F0BC00] ${animated ? "slide-pulse-dot" : ""}`} aria-hidden="true" />
                <span>SENAI · ELETROMECÂNICA · AIT-ELM-02</span>
              </div>
              <h1 className="slide-disp m-0 mt-[26px] text-[112px] font-bold uppercase leading-[0.96] tracking-[-0.005em] text-[#F1ECE1]">
                TECNOLOGIAS
                <br />
                HABILITADORAS DA
                <br />
                INDÚSTRIA 4.0
              </h1>
              <p className={`m-0 mt-[28px] text-[34px] font-normal text-[#A8B2BE] ${animated ? "slide-stagger" : ""}`} style={delay(160, animated)}>
                Oito tecnologias para entender como uma fábrica conectada funciona.
              </p>
            </div>
            <GearDiagram animated={animated} />
          </div>

          <div className={`grid grid-cols-[1.45fr_0.9fr_1.3fr] border border-[#6E7884] ${animated ? "slide-stagger" : ""}`} style={delay(220, animated)}>
            {[
              { label: "EQUIPE", lines: ["Ícaro Lyra Rangel Tercio", "Victor Meirison Garcia", "Francisco Lopes"] },
              { label: "TURMA", lines: ["AIT-ELM-02"] },
              { label: "PROFESSOR", lines: ["Anderson de Candido Vieira"] },
            ].map((col, idx) => (
              <div key={col.label} className={`flex flex-col px-6 py-4 ${idx > 0 ? "border-l border-[#6E7884]" : ""}`}>
                <span className="slide-mono text-[24px] font-semibold tracking-[.06em] text-[#F0BC00]">{col.label}</span>
                <div className={`mt-2 h-[5px] w-full bg-[#F0BC00] ${animated ? "slide-bar-grow slide-bar-shimmer" : ""}`} style={delay(280 + idx * 100, animated)} />
                <div className="mt-3.5 flex flex-col gap-0.5 text-[30px] leading-[1.35] text-[#D7DDE5]">
                  {col.lines.map((line, lineIdx) => (
                    <span key={line} className={animated ? "slide-row-in" : ""} style={delay(340 + idx * 100 + lineIdx * 70, animated)}>
                      {line}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className={`slide-hazard-h h-[38px] w-full shrink-0 ${animated ? "slide-hazard-h-anim" : ""}`} aria-hidden="true" />
    </div>
  );
}

function Slide2Intro({ animated }: { animated: boolean }) {
  return (
    <LightFrame
      badge="INTRODUÇÃO"
      title={
        <>
          O QUE É INDÚSTRIA
          <br />
          4.0
        </>
      }
      folha="03/14"
      footerLeft={<SlideSource href={CNI_SURVEY}>CNI · Sondagem Especial 83 (2022)</SlideSource>}
      animated={animated}
    >
      <div className="mt-8 grid grow grid-cols-[1.02fr_1fr] items-center gap-[90px]">
        <div className={`flex flex-col gap-8 ${animated ? "slide-stagger" : ""}`} style={delay(120, animated)}>
          <BulletList
            animated={false}
            items={[
              "É a fábrica conectada.",
              "Máquinas, sistemas e pessoas trocam informação o tempo todo, e a produção passa a ser guiada por dados.",
            ]}
          />
          <p className="m-0 text-[30px] leading-[1.45] text-[#5B6470]">Por isso também é chamada de quarta revolução industrial.</p>
        </div>

        <div className="flex flex-col gap-7">
          <div className={`slide-mono text-[26px] leading-[1.45] text-[#4C5662] ${animated ? "slide-stagger" : ""}`} style={delay(160, animated)}>
            Empresas industriais pesquisadas que usavam pelo menos uma tecnologia digital
          </div>
          <div className="flex flex-col gap-7">
            <div className="flex items-center gap-6">
              <span className="slide-mono w-[68px] text-[26px] text-[#4C5662]">2016</span>
              <div className="flex grow items-start gap-5">
                <div className={`h-[64px] w-[48%] shrink-0 bg-[#1D2632] ${animated ? "slide-bar-grow" : ""}`} style={delay(240, animated)} />
                <div className={`flex grow flex-col items-start ${animated ? "slide-stagger" : ""}`} style={delay(360, animated)}>
                  <div className="mb-1.5 h-[4px] w-full bg-[#F0BC00]" />
                  <span className="slide-disp text-[52px] font-bold leading-none text-[#1D2632]">
                    <AnimatedNumber value={48} suffix="%" startDelay={240} animated={animated} />
                  </span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-6">
              <span className="slide-mono w-[68px] text-[26px] text-[#4C5662]">2021</span>
              <div className="flex grow items-start gap-5">
                <div className={`h-[64px] w-[69%] shrink-0 bg-[#F0BC00] ${animated ? "slide-bar-grow slide-bar-shimmer" : ""}`} style={delay(420, animated)} />
                <div className={`flex grow flex-col items-start ${animated ? "slide-stagger" : ""}`} style={delay(560, animated)}>
                  <div className="mb-1.5 h-[4px] w-full bg-[#F0BC00]" />
                  <span className="slide-disp text-[52px] font-bold leading-none text-[#1D2632]">
                    <AnimatedNumber value={69} suffix="%" startDelay={420} duration={1100} animated={animated} />
                  </span>
                </div>
              </div>
            </div>
          </div>
          <div className={`slide-mono inline-flex self-start items-center gap-2.5 border border-[#1D2632] bg-[#E3DFD3] px-4 py-2 text-[26px] font-bold text-[#1D2632] ${animated ? "slide-pop-in" : ""}`} style={delay(880, animated)}>
            <span className={animated ? "slide-arrow-pulse" : ""} aria-hidden="true">↑</span>
            <span>Diferença de 21 pontos percentuais</span>
          </div>
          <p className="m-0 text-[26px] leading-[1.4] text-[#5B6470]">
            A pesquisa avaliou 10 tecnologias em 2016 e 18 em 2021.
          </p>
        </div>
      </div>
    </LightFrame>
  );
}

function Slide3List({ animated }: { animated: boolean }) {
  const rows = [
    ["01", "Computação em nuvem", "Armazenar e processar dados sob demanda pela rede"],
    ["02", "Internet das Coisas", "Ligar máquinas e sensores na rede"],
    ["03", "Big Data", "Encontrar padrões em grandes conjuntos de dados"],
    ["04", "Segurança digital", "Proteger sistemas e informações"],
    ["05", "Manufatura digital", "Usar software e simulação na produção"],
    ["06", "Manufatura aditiva", "Fazer peças com impressão 3D"],
    ["07", "Integração vertical", "Ligar o chão de fábrica aos sistemas de gestão"],
    ["08", "Robótica avançada", "Automatizar tarefas com robôs e sensores"],
  ];
  return (
    <LightFrame badge="VISÃO GERAL" title="OITO TECNOLOGIAS DA APRESENTAÇÃO" folha="04/14" footerLeft="" animated={animated}>
      <div className="mt-8 overflow-hidden border border-[#A8A397]">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="bg-[#DDD8CE]">
              <th className="slide-mono w-[12%] border-b border-[#A8A397] px-6 py-3.5 text-[26px] font-bold tracking-[.05em] text-[#1D2632]">ITEM</th>
              <th className="slide-mono w-[34%] border-b border-l border-[#A8A397] px-6 py-3.5 text-[26px] font-bold tracking-[.05em] text-[#1D2632]">TECNOLOGIA</th>
              <th className="slide-mono w-[54%] border-b border-l border-[#A8A397] px-6 py-3.5 text-[26px] font-bold tracking-[.05em] text-[#1D2632]">PARA QUE SERVE</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([num, tech, desc], idx) => (
              <tr
                key={num}
                className={`${idx > 0 ? "border-t border-[#C4BFB4]" : ""} ${animated ? "slide-row-in slide-row-scan" : ""}`}
                style={animated ? { animationDelay: `${90 + idx * 55}ms, ${1000 + idx * 950}ms` } : undefined}
              >
                <td className="slide-mono px-6 py-[13px] text-[26px] font-bold text-[#39424E]">
                  <span className="inline-block bg-[#F0BC00] px-2.5 py-0.5 text-[24px] text-[#1D2632]">{num}</span>
                </td>
                <td className="border-l border-[#C4BFB4] px-6 py-[13px] text-[26px] font-medium text-[#1D2632]">{tech}</td>
                <td className="border-l border-[#C4BFB4] px-6 py-[13px] text-[26px] text-[#39424E]">{desc}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </LightFrame>
  );
}

function Slide4Cloud({ animated }: { animated: boolean }) {
  const items = [
    ["01", "Relatórios de produção abertos no celular ou no escritório, longe da linha."],
    ["02", "Capacidade de processamento que pode crescer quando a produção precisa."],
    ["03", "Histórico de produção disponível para comparar turnos e máquinas."],
  ];
  return (
    <LightFrame badge="ITEM 01/08" title="COMPUTAÇÃO EM NUVEM" folha="05/14" footerLeft={<SlideSource href="https://csrc.nist.gov/pubs/sp/800/145/final">NIST · Definição de computação em nuvem</SlideSource>} animated={animated}>
      <div className="mt-10 grid grow grid-cols-[0.95fr_1.05fr] items-start gap-[90px]">
        <div className={`flex flex-col gap-7 ${animated ? "slide-stagger" : ""}`} style={delay(120, animated)}>
          <p className="m-0 text-[38px] leading-[1.38] text-[#1D2632]">
            A nuvem oferece armazenamento e processamento sob demanda pela rede.
          </p>
          <p className="m-0 text-[30px] leading-[1.45] text-[#5B6470]">
            Por exemplo, uma fábrica pode enviar dados de produção para consultar relatórios de outro local.
          </p>

          {/* Diagrama animado Fábrica -> Nuvem -> Dispositivos */}
          <div className="mt-2 border border-[#1D2632] bg-[#E4DFD3] px-6 py-4">
            <svg viewBox="0 0 640 155" className="h-auto w-full" aria-hidden="true">
              {/* Fábrica */}
              <rect x="14" y="54" width="136" height="72" fill="#1D2632" />
              <text x="82" y="88" textAnchor="middle" fill={YELLOW} fontSize="17" fontFamily="IBM Plex Mono, monospace" fontWeight="700">FÁBRICA</text>
              <text x="82" y="111" textAnchor="middle" fill="#D7DDE5" fontSize="14" fontFamily="IBM Plex Mono, monospace">Sensores</text>

              {/* Fluxo ida para nuvem */}
              <line x1="156" y1="88" x2="246" y2="88" stroke="#1D2632" strokeWidth="3" className={animated ? "slide-flow-dash" : ""} />
              <circle cx="195" cy="88" r="5" fill={YELLOW} className={animated ? "slide-data-packet" : ""} />

              {/* Nuvem flutuante */}
              <g className={animated ? "slide-float" : ""}>
                <path
                  d="M275 112h110a24 24 0 0 0 4-47 34 34 0 0 0-65-11 26 26 0 0 0-49 17 22 22 0 0 0 0 41z"
                  fill={YELLOW}
                  stroke="#1D2632"
                  strokeWidth="3"
                />
                <text x="330" y="92" textAnchor="middle" fill="#1D2632" fontSize="18" fontFamily="IBM Plex Mono, monospace" fontWeight="700">NUVEM</text>
                <circle cx="304" cy="64" r="4" fill="#1D2632" className={animated ? "slide-pulse-dot" : ""} />
                <circle cx="358" cy="68" r="4" fill="#1D2632" className={animated ? "slide-pulse-dot" : ""} style={delay(400, animated)} />
              </g>

              {/* Fluxo nuvem -> acesso remoto */}
              <line x1="414" y1="88" x2="496" y2="88" stroke="#1D2632" strokeWidth="3" className={animated ? "slide-flow-dash" : ""} />
              <circle cx="452" cy="88" r="5" fill="#1D2632" className={animated ? "slide-data-packet" : ""} style={delay(700, animated)} />

              {/* Celular / Escritório */}
              <rect x="502" y="54" width="124" height="72" fill="#1D2632" />
              <text x="564" y="88" textAnchor="middle" fill={YELLOW} fontSize="17" fontFamily="IBM Plex Mono, monospace" fontWeight="700">ACESSO</text>
              <text x="564" y="111" textAnchor="middle" fill="#D7DDE5" fontSize="14" fontFamily="IBM Plex Mono, monospace">Celular / PC</text>
            </svg>
          </div>
        </div>
        <div className="flex flex-col">
          {items.map(([n, txt], idx) => (
            <div key={n} className={`flex items-start gap-7 border-t border-[#1D2632] py-6 ${animated ? "slide-row-in" : ""}`} style={delay(200 + idx * 130, animated)}>
              <span className="slide-mono shrink-0 bg-[#F0BC00] px-3 py-1 text-[26px] font-bold text-[#1D2632]">{n}</span>
              <p className="m-0 text-[30px] leading-[1.42] text-[#39424E]">{txt}</p>
            </div>
          ))}
        </div>
      </div>
    </LightFrame>
  );
}

function Slide5Iot({ animated }: { animated: boolean }) {
  const steps = [
    { label: "MOTOR", kind: "motor" as const },
    { label: "SENSOR DE VIBRAÇÃO", kind: "sensor" as const },
    { label: "REDE", kind: "net" as const },
    { label: "SISTEMA", kind: "sys" as const },
    { label: "ALERTA", kind: "alert" as const },
  ];
  return (
    <LightFrame badge="ITEM 02/08" title="INTERNET DAS COISAS (IOT)" folha="06/14" footerLeft={<SlideSource href="https://www.energy.gov/sites/default/files/2020/04/f74/omguide_complete_w-eo-disclaimer.pdf">Departamento de Energia dos EUA · Análise de vibração</SlideSource>} animated={animated}>
      <div className="mt-10 flex flex-col gap-12">
        <p className={`m-0 max-w-[1220px] text-[38px] leading-[1.38] text-[#1D2632] ${animated ? "slide-stagger" : ""}`} style={delay(100, animated)}>
          Máquinas e sensores ligados à rede enviam dados para que os sistemas acompanhem a operação.
        </p>

        <div className="flex items-center gap-3">
          {steps.map((s, idx) => (
            <div key={s.label} className={`flex items-center gap-3 ${animated ? "slide-pop-in" : ""}`} style={delay(160 + idx * 110, animated)}>
              {idx > 0 && (
                <div className="relative flex w-12 items-center justify-center" aria-hidden="true">
                  <svg viewBox="0 0 48 24" className="h-6 w-12 overflow-visible">
                    <line x1="2" y1="12" x2="36" y2="12" stroke="#1D2632" strokeWidth="2.5" className={animated ? "slide-flow-dash" : ""} />
                    <polygon points="34,6 45,12 34,18" fill="#1D2632" />
                    {animated && <circle cx="16" cy="12" r="4" fill={YELLOW} stroke="#1D2632" strokeWidth="1.5" className="slide-data-packet" style={delay(idx * 240, animated)} />}
                  </svg>
                </div>
              )}
              <div
                className={`slide-disp flex h-[96px] items-center justify-center gap-3 whitespace-nowrap border border-[#1D2632] px-6 text-[30px] font-bold tracking-[.03em] ${
                  s.kind === "alert" ? `bg-[#F0BC00] text-[#1D2632] ${animated ? "slide-alert-pulse" : ""}` : "bg-[#E7E3D9] text-[#1D2632]"
                }`}
              >
                {s.kind === "sensor" && (
                  <svg viewBox="0 0 28 28" className="h-7 w-7 shrink-0" aria-hidden="true">
                    <circle cx="14" cy="14" r="4" fill="#1D2632" />
                    <circle cx="14" cy="14" r="9" fill="none" stroke="#1D2632" strokeWidth="2" className={animated ? "slide-radar-ping" : ""} />
                  </svg>
                )}
                {s.kind === "motor" && (
                  <svg viewBox="0 0 28 28" className={`h-7 w-7 shrink-0 ${animated ? "slide-gear-spin" : ""}`} aria-hidden="true">
                    <circle cx="14" cy="14" r="9" fill="none" stroke="#1D2632" strokeWidth="2.5" strokeDasharray="5 3" />
                    <circle cx="14" cy="14" r="3" fill={YELLOW} stroke="#1D2632" strokeWidth="1.5" />
                  </svg>
                )}
                {s.kind === "alert" && (
                  <span className={`inline-block h-3.5 w-3.5 rounded-full bg-[#1D2632] ${animated ? "slide-pulse-dot" : ""}`} aria-hidden="true" />
                )}
                <span>{s.label}</span>
              </div>
            </div>
          ))}
        </div>

        <p className={`m-0 max-w-[1440px] text-[30px] leading-[1.5] text-[#5B6470] ${animated ? "slide-stagger" : ""}`} style={delay(680, animated)}>
          Se a vibração do motor subir ao longo do tempo, a equipe pode investigar o rolamento e planejar a manutenção antes de uma falha. Esse é um exemplo de manutenção preditiva.
        </p>
      </div>
    </LightFrame>
  );
}

function BigDataViz({ kind, animated }: { kind: "volume" | "speed" | "variety"; animated: boolean }) {
  if (kind === "volume") {
    return (
      <svg viewBox="0 0 120 52" className="mb-4 h-[52px] w-[120px]" aria-hidden="true">
        {[12, 32, 52, 72, 92].map((x, idx) => (
          <rect
            key={x}
            x={x}
            y={10}
            width={12}
            height={38}
            fill={idx % 2 === 0 ? YELLOW : "#F1ECE1"}
            className={animated ? "slide-eq-bar" : ""}
            style={animated ? { animationDelay: `${idx * 180}ms`, animationDuration: `${1.1 + idx * 0.15}s` } : undefined}
          />
        ))}
      </svg>
    );
  }
  if (kind === "speed") {
    return (
      <svg viewBox="0 0 160 52" className="mb-4 h-[52px] w-[160px] overflow-hidden" aria-hidden="true">
        {[12, 26, 40].map((y, idx) => (
          <g key={y}>
            <line x1="4" y1={y} x2="156" y2={y} stroke="#445263" strokeWidth="2" />
            <rect
              x="24"
              y={y - 3}
              width="34"
              height="6"
              fill={idx === 1 ? YELLOW : "#F1ECE1"}
              className={animated ? "slide-speed-streak" : ""}
              style={delay(idx * 320, animated)}
            />
          </g>
        ))}
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 120 52" className="mb-4 h-[52px] w-[120px]" aria-hidden="true">
      <g className={animated ? "slide-orbit-slow" : ""} style={{ transformOrigin: "30px 26px" }}>
        <rect x="16" y="12" width="10" height="10" fill={YELLOW} />
        <circle cx="42" cy="17" r="5" fill="#F1ECE1" />
        <polygon points="30,32 36,42 24,42" fill={YELLOW} />
      </g>
      <text x="64" y="23" fill="#F1ECE1" fontSize="13" fontFamily="IBM Plex Mono, monospace">JSON · IMG</text>
      <text x="64" y="40" fill={YELLOW} fontSize="13" fontFamily="IBM Plex Mono, monospace">LOG · CSV</text>
    </svg>
  );
}

function Slide6BigData({ animated }: { animated: boolean }) {
  const cols = [
    { h: "VOLUME", body: "Milhares de medições do motor ao longo de um turno", kind: "volume" as const },
    { h: "VELOCIDADE", body: "Leituras de vibração chegando várias vezes por segundo", kind: "speed" as const },
    { h: "VARIEDADE", body: "Leituras, fotos e registros de manutenção do mesmo motor", kind: "variety" as const },
  ];
  return (
    <DarkFrame badge="ITEM 03/08" title="BIG DATA" folha="07/14" footerLeft={<SlideSource href="https://www.nist.gov/publications/nist-big-data-interoperability-framework-volume-1-big-data-definitions-version-2">NIST · Definições de Big Data</SlideSource>} animated={animated}>
      <div className="mt-10 flex flex-col gap-12">
        <BulletList
          animated={animated}
          color="text-[#D7DDE5]"
          className="max-w-[1340px]"
          items={[
            "A fábrica gera muitos dados, de vários tipos e em ritmos diferentes.",
            "Big Data envolve tratar e analisar esses dados em escala para encontrar padrões.",
          ]}
        />
        <div className="grid grid-cols-3 gap-9">
          {cols.map((col, idx) => (
            <div key={col.h} className={`flex flex-col border border-[#445263] bg-[#242F3D] p-7 ${animated ? "slide-stagger" : ""}`} style={delay(200 + idx * 140, animated)}>
              <div className={`mb-5 h-[5px] w-full bg-[#F0BC00] ${animated ? "slide-bar-grow slide-bar-shimmer" : ""}`} style={delay(240 + idx * 140, animated)} />
              <BigDataViz kind={col.kind} animated={animated} />
              <div className="slide-disp text-[42px] font-bold tracking-[.02em] text-[#F1ECE1]">{col.h}</div>
              <p className="m-0 mt-2 text-[30px] leading-[1.4] text-[#A8B2BE]">{col.body}</p>
            </div>
          ))}
        </div>
      </div>
    </DarkFrame>
  );
}

function Slide7Security({ animated }: { animated: boolean }) {
  const checks = [
    "Rede da fábrica separada da rede do escritório",
    "Cada um acessa só o que precisa, com senha forte",
    "Fazer backups e testar a restauração",
    "Manter os sistemas atualizados",
    "Treinar as pessoas contra golpes e e-mails falsos",
  ];
  return (
    <LightFrame badge="ITEM 04/08" title="SEGURANÇA DIGITAL" folha="08/14" footerLeft={<SlideSource href="https://www.cisa.gov/sites/default/files/publications/Cybersecurity_Best_Practices_for_Industrial_Control_Systems.pdf">CISA · Boas práticas de segurança industrial</SlideSource>} hazardLeft animated={animated}>
      <div className="mt-10 grid grow grid-cols-[0.88fr_1.12fr] items-start gap-[84px]">
        <div className="flex flex-col gap-7">
          <BulletList
            animated={animated}
            items={[
              "Quanto mais coisa conectada, mais portas para um ataque.",
              "Uma invasão pode parar a produção inteira ou vazar projetos da empresa.",
            ]}
          />

          {/* Barreira de segmentação / firewall animada */}
          <div className={`border border-[#1D2632] bg-[#E4DFD3] px-6 py-4 ${animated ? "slide-stagger" : ""}`} style={delay(260, animated)}>
            <svg viewBox="0 0 560 132" className="h-auto w-full" aria-hidden="true">
              {/* Linha de entrada (ameaça) e linha protegida */}
              <line x1="164" y1="62" x2="250" y2="62" stroke="#8C95A0" strokeWidth="2.5" strokeDasharray="6 6" />
              <line x1="312" y1="62" x2="396" y2="62" stroke="#16A34A" strokeWidth="3" />
              <circle cx="354" cy="62" r="10" fill="#16A34A" />
              <path d="M349 62 l3.5 3.5 l6.5 -7" fill="none" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />

              {/* Rede Externa */}
              <rect x="12" y="28" width="152" height="68" fill="#2E363E" />
              <text x="88" y="57" textAnchor="middle" fill="#F1ECE1" fontSize="15" fontFamily="IBM Plex Mono, monospace" fontWeight="700">REDE EXTERNA</text>
              <text x="88" y="79" textAnchor="middle" fill="#A8B2BE" fontSize="13" fontFamily="IBM Plex Mono, monospace">Escritório / Web</text>

              {/* Pacote de ameaça apontando para a direita (▶) e bloqueado no escudo */}
              <polygon points="170,54 188,62 170,70" fill="#DC2626" className={animated ? "slide-threat-block" : ""} />

              {/* Anel de impacto quando o escudo bloqueia */}
              {animated && (
                <circle cx="280" cy="62" r="34" fill="none" stroke="#DC2626" strokeWidth="3" className="slide-shield-impact" />
              )}

              {/* Linha de segmentação e Escudo Firewall */}
              <line x1="280" y1="10" x2="280" y2="112" stroke="#1D2632" strokeWidth="2" strokeDasharray="4 4" />
              <path
                d="M280 24 L310 35 V61 C310 82 296 95 280 102 C264 95 250 82 250 61 V35 Z"
                fill={YELLOW}
                stroke="#1D2632"
                strokeWidth="3"
              />
              {/* Cadeado dentro do escudo */}
              <path d="M273 57 V51 A7 7 0 0 1 287 51 V57" fill="none" stroke="#1D2632" strokeWidth="2.6" strokeLinecap="round" />
              <rect x="269" y="57" width="22" height="16" rx="2" fill="#1D2632" />
              <circle cx="280" cy="65" r="2.5" fill={YELLOW} />
              <text x="280" y="124" textAnchor="middle" fill="#1D2632" fontSize="12" fontFamily="IBM Plex Mono, monospace" fontWeight="700">
                FIREWALL
              </text>

              {/* Rede da fábrica protegida */}
              <rect x="396" y="28" width="152" height="68" fill="#1D2632" />
              <text x="472" y="57" textAnchor="middle" fill={YELLOW} fontSize="15" fontFamily="IBM Plex Mono, monospace" fontWeight="700">REDE FÁBRICA</text>
              <text x="472" y="79" textAnchor="middle" fill="#D7DDE5" fontSize="13" fontFamily="IBM Plex Mono, monospace">CLPs isolados</text>
            </svg>
          </div>
        </div>
        <div className="flex flex-col">
          {checks.map((item, idx) => (
            <div
              key={item}
              className={`flex items-baseline gap-6 border-b border-dashed border-[#C4BFB4] py-5 first:pt-1 ${animated ? "slide-row-in" : ""}`}
              style={delay(180 + idx * 120, animated)}
            >
              <span
                className={`slide-mono shrink-0 bg-[#F0BC00] px-2.5 py-0.5 text-[26px] font-bold text-[#1D2632] ${animated ? "slide-check-pop" : ""}`}
                style={delay(400 + idx * 450, animated)}
              >
                [✓]
              </span>
              <span className="text-[34px] leading-[1.35] text-[#39424E]">{item}</span>
            </div>
          ))}
        </div>
      </div>
    </LightFrame>
  );
}

function Slide8DigitalMfg({ animated }: { animated: boolean }) {
  const rows = [
    ["Mudar a linha", "Testa a mudança na linha física", "Testa antes em um modelo da linha"],
    ["Preparar uma máquina", "Testa direto no equipamento", "Valida o funcionamento em simulação (comissionamento virtual)"],
    ["Manutenção", "Consulta o manual em papel", "Realidade aumentada mostra o passo a passo"],
  ];
  return (
    <LightFrame badge="ITEM 05/08" title="MANUFATURA DIGITAL" folha="09/14" footerLeft={<SlideSource href="https://www.nist.gov/digital-twins">NIST · Gêmeos digitais na manufatura</SlideSource>} animated={animated}>
      <div className="mt-8 flex flex-col gap-10">
        <div className={`flex items-center justify-between gap-8 ${animated ? "slide-stagger" : ""}`} style={delay(100, animated)}>
          <BulletList
            animated={false}
            size="text-[34px]"
            color="text-[#39424E]"
            className="max-w-[1280px]"
            items={[
              "A manufatura digital usa software para planejar, simular e acompanhar a produção.",
              "Um gêmeo digital acompanha o equipamento real por meio de dados.",
            ]}
          />
          {/* Mini indicador animado de Gêmeo Digital sincronizado */}
          <div className="flex shrink-0 items-center gap-3 border border-[#1D2632] bg-[#E4DFD3] px-5 py-3">
            <svg viewBox="0 0 44 44" className="h-11 w-11" aria-hidden="true">
              <rect x="6" y="10" width="22" height="22" fill="#1D2632" />
              <rect x="16" y="14" width="22" height="22" fill="none" stroke={YELLOW} strokeWidth="2.5" strokeDasharray="5 3" className={animated ? "slide-flow-dash" : ""} />
            </svg>
            <div className="slide-mono text-[24px] font-bold leading-tight text-[#1D2632]">
              GÊMEO
              <br />
              DIGITAL
            </div>
          </div>
        </div>
        <div className="overflow-hidden border border-[#A8A397]">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="bg-[#DDD8CE]">
                <th className="slide-mono w-[25%] border-b border-[#A8A397] px-7 py-4 text-[26px] font-bold tracking-[.05em] text-[#1D2632]">SITUAÇÃO</th>
                <th className="slide-mono w-[36%] border-b border-l border-[#A8A397] px-7 py-4 text-[26px] font-bold tracking-[.05em] text-[#1D2632]">JEITO TRADICIONAL</th>
                <th className="slide-mono w-[39%] border-b border-l border-[#A8A397] bg-[#F0BC00]/35 px-7 py-4 text-[26px] font-bold tracking-[.05em] text-[#1D2632]">COM MANUFATURA DIGITAL</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(([sit, trad, dig], idx) => (
                <tr key={sit} className={`${idx > 0 ? "border-t border-[#C4BFB4]" : ""} ${animated ? "slide-row-in" : ""}`} style={delay(180 + idx * 130, animated)}>
                  <td className="px-7 py-6 text-[30px] font-medium text-[#1D2632]">{sit}</td>
                  <td className="border-l border-[#C4BFB4] px-7 py-6 text-[30px] leading-[1.35] text-[#5B6470]">{trad}</td>
                  <td className="border-l border-[#C4BFB4] bg-[#F0BC00]/15 px-7 py-6 text-[30px] font-medium leading-[1.35] text-[#1D2632]">{dig}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </LightFrame>
  );
}

function Slide9Additive({ animated }: { animated: boolean }) {
  const additiveLayers = [
    { x: 54, y: 46, w: 72, cls: "slide-add-l0" },
    { x: 44, y: 67, w: 92, cls: "slide-add-l1" },
    { x: 34, y: 88, w: 112, cls: "slide-add-l2" },
    { x: 24, y: 109, w: 132, cls: "slide-add-l3" },
    { x: 14, y: 130, w: 152, cls: "slide-add-l4" },
    { x: 6, y: 151, w: 168, cls: "slide-add-l5" },
  ] as const;
  return (
    <LightFrame badge="ITEM 06/08" title="MANUFATURA ADITIVA" folha="10/14" footerLeft={<SlideSource href="https://www.nist.gov/programs-projects/measurement-science-additive-manufacturing-program">NIST · Manufatura aditiva</SlideSource>} animated={animated}>
      <div className="mt-10 flex flex-col gap-12">
        <div className="grid grid-cols-2 gap-12">
          {/* Subtrativa — fresa usinando o bloco de forma contínua e limpa */}
          <div className={`flex items-center gap-8 border border-[#1D2632] bg-[#E7E3D9] px-10 py-9 ${animated ? "slide-stagger" : ""}`} style={delay(120, animated)}>
            <svg viewBox="0 0 180 180" className="h-[154px] w-[154px] shrink-0 overflow-visible" aria-hidden="true">
              {/* Contorno tracejado do bloco bruto original */}
              <rect x="10" y="10" width="160" height="160" fill="none" stroke="#1D2632" strokeWidth="3.5" strokeDasharray="9 8" />
              {/* Peça final usinada (sempre sólida) */}
              <polygon points="10,74 68,74 68,36 170,36 170,170 10,170" fill="#1D2632" />
              {/* Material removido em duas etapas sincronizadas com a fresa */}
              {animated && (
                <>
                  <rect x="10" y="10" width="160" height="27" fill="#1D2632" className="slide-sub-top" />
                  <rect x="10" y="36" width="59" height="39" fill="#1D2632" className="slide-sub-pocket" />
                  <g className="slide-mill-pass">
                    <rect x="6" y="4" width="12" height="14" fill="#5B6470" stroke="#1D2632" strokeWidth="1.5" />
                    <rect x="8" y="18" width="8" height="22" fill={YELLOW} stroke="#1D2632" strokeWidth="1.8" />
                  </g>
                </>
              )}
            </svg>
            <div className="flex flex-col gap-2.5">
              <div className="slide-disp text-[42px] font-bold tracking-[.02em] text-[#1D2632]">SUBTRATIVA</div>
              <p className="m-0 text-[30px] leading-[1.4] text-[#39424E]">
                Torno e fresa. Começa com um bloco e tira material até chegar na peça.
              </p>
            </div>
          </div>

          {/* Aditiva — extrusor percorrendo camada por camada sobre a mesa de impressão */}
          <div className={`flex items-center gap-8 border border-[#1D2632] bg-[#F0BC00] px-10 py-9 ${animated ? "slide-stagger" : ""}`} style={delay(240, animated)}>
            <svg viewBox="0 0 180 180" className="h-[154px] w-[154px] shrink-0 overflow-visible" aria-hidden="true">
              {/* Base da mesa de impressão */}
              <rect x="4" y="170" width="172" height="5" fill="#1D2632" />
              {/* Camadas sólidas depositadas de baixo para cima */}
              {additiveLayers.map((layer) => (
                <rect
                  key={layer.y}
                  x={layer.x}
                  y={layer.y}
                  width={layer.w}
                  height="15"
                  fill="#1D2632"
                  className={animated ? layer.cls : ""}
                />
              ))}
              {/* Cabeçote extrusor acompanhando a camada ativa */}
              <g className={animated ? "slide-nozzle-gantry" : ""}>
                <rect x="82" y="4" width="16" height="11" fill="#1D2632" />
                <polygon points="79,15 101,15 90,26" fill="#1D2632" />
              </g>
            </svg>
            <div className="flex flex-col gap-2.5">
              <div className="slide-disp text-[42px] font-bold tracking-[.02em] text-[#1D2632]">ADITIVA</div>
              <p className="m-0 text-[30px] leading-[1.4] text-[#1D2632]">
                Impressão 3D. A peça é construída camada por camada a partir de um modelo no computador.
              </p>
            </div>
          </div>
        </div>

        <div className={`flex flex-col gap-1.5 text-[30px] leading-[1.48] text-[#5B6470] ${animated ? "slide-stagger" : ""}`} style={delay(380, animated)}>
          <p className="m-0">Usos na indústria: protótipos, gabaritos e peças de reposição produzidas sob demanda, com validação para o uso.</p>
          <p className="m-0">Materiais: plásticos, resinas e até metais.</p>
        </div>
      </div>
    </LightFrame>
  );
}

function Slide10Vertical({ animated }: { animated: boolean }) {
  const levels = [
    { name: "ERP", desc: "Gerencia pedidos e materiais", w: "66%", dark: true },
    { name: "MES", desc: "Acompanha as ordens na linha", w: "77%", dark: true },
    { name: "SCADA", desc: "Exibe leituras e alarmes", w: "88%", dark: true },
    { name: "CLP E SENSORES", desc: "Medem e controlam o processo", w: "100%", dark: false },
  ];
  return (
    <LightFrame
      badge="ITEM 07/08"
      title="INTEGRAÇÃO VERTICAL"
      folha="11/14"
      footerLeft={<SlideSource href="https://www.isa.org/standards-and-publications/isa-standards/isa-95-standard">ISA-95 · Integração entre fábrica e gestão</SlideSource>}
      animated={animated}
    >
      <div className="mt-6 grid grow grid-cols-[0.8fr_1.2fr] items-center gap-[84px]">
        <div className={`flex flex-col gap-8 ${animated ? "slide-stagger" : ""}`} style={delay(100, animated)}>
          <BulletList
            animated={false}
            items={[
              "Os sistemas da fábrica trocam dados, do sensor até a gestão.",
              "O sensor mede, o controlador lógico programável (CLP) comanda a máquina e os sistemas registram o que acontece.",
            ]}
          />
          <p className="m-0 text-[30px] leading-[1.45] text-[#5B6470]">Neste exemplo, um pedido recebido no ERP vira uma ordem acompanhada pelo MES.</p>
        </div>

        <div className="flex items-center gap-6">
          <div className="flex grow flex-col items-center gap-3.5">
            {levels.map((lv, idx) => (
              <div
                key={lv.name}
                className={`flex h-[74px] items-center justify-between px-7 ${animated ? "slide-stagger slide-step-pulse" : ""}`}
                style={{
                  width: lv.w,
                  background: lv.dark ? DARK_BG : YELLOW,
                  color: lv.dark ? INK_LIGHT : INK_DARK,
                  // Sobe do chão de fábrica (CLP) até a gestão (ERP) em cascata e pulso contínuo
                  ...(animated ? { animationDelay: `${160 + (3 - idx) * 130}ms, ${900 + (3 - idx) * 900}ms` } : {}),
                }}
              >
                <span className="slide-disp text-[34px] font-bold tracking-[.04em]" style={{ color: lv.dark ? YELLOW : INK_DARK }}>
                  {lv.name}
                </span>
                <span className="text-[30px] font-normal">{lv.desc}</span>
              </div>
            ))}
          </div>
          {/* Indicador vertical bidirecional */}
          <svg viewBox="0 0 36 320" className="h-[320px] w-9 shrink-0" aria-hidden="true">
            <line x1="12" y1="304" x2="12" y2="18" stroke="#1D2632" strokeWidth="3" className={animated ? "slide-flow-dash" : ""} />
            <polygon points="12,8 5,22 19,22" fill="#1D2632" />
            <line x1="26" y1="18" x2="26" y2="304" stroke={YELLOW} strokeWidth="3" className={animated ? "slide-flow-dash-rev" : ""} />
            <polygon points="26,312 19,298 33,298" fill={YELLOW} stroke="#1D2632" strokeWidth="1" />
          </svg>
        </div>
      </div>
    </LightFrame>
  );
}

function Slide11Robotics({ animated }: { animated: boolean }) {
  const rows = [
    ["01", "Cobot", "Pode trabalhar perto do operador quando a tarefa e as proteções são definidas por uma avaliação de riscos"],
    ["02", "AGV", "Transporta materiais sem motorista por uma rota guiada"],
    ["03", "Manipulador", "Solda, pinta e monta com precisão"],
    ["04", "Drone", "Inspeciona estruturas e estoques do alto"],
  ];
  return (
    <LightFrame badge="ITEM 08/08" title="ROBÓTICA AVANÇADA" folha="12/14" footerLeft={<>
      <SlideSource href="https://www.gov.br/trabalho-e-emprego/pt-br/assuntos/inspecao-do-trabalho/seguranca-e-saude-no-trabalho/sst-notas-tecnicas/nt_31_2018_cgnor_dsst_sit.pdf">Ministério do Trabalho · Robôs colaborativos</SlideSource>
      {" · "}
      <SlideSource prefix={false} href="https://ifr.org/img/worldrobotics/Sources___Methods_WR_2025_Service_Robots.pdf">IFR · Veículos guiados (AGV)</SlideSource>
    </>} animated={animated}>
      <div className="mt-10 grid grow grid-cols-[0.82fr_1.18fr] items-start gap-[76px]">
        <div className="flex flex-col gap-8">
          <BulletList
            animated={animated}
            items={[
              "Robôs industriais podem operar em células isoladas ou em aplicações colaborativas.",
              "Sensores ajudam a detectar peças e acompanhar o ambiente.",
            ]}
          />

          {/* Dois exemplos de aplicação industrial */}
          <div className={`border border-[#1D2632] bg-[#E4DFD3] px-6 py-5 ${animated ? "slide-stagger" : ""}`} style={delay(240, animated)}>
            <svg viewBox="0 0 540 164" className="h-auto w-full" aria-hidden="true">
              {/* Lado esquerdo: célula isolada */}
              <rect x="14" y="14" width="230" height="136" fill="none" stroke="#5B6470" strokeWidth="2.5" strokeDasharray="7 6" />
              <text x="129" y="38" textAnchor="middle" fill="#5B6470" fontSize="14" fontFamily="IBM Plex Mono, monospace" fontWeight="700">
                CÉLULA ISOLADA
              </text>
              <rect x="92" y="114" width="74" height="14" fill="#2E363E" />
              <path d="M129 114 L106 82 L148 64" fill="none" stroke="#2E363E" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="148" cy="64" r="6" fill="#5B6470" />
              <text x="129" y="142" textAnchor="middle" fill="#5B6470" fontSize="12" fontFamily="IBM Plex Mono, monospace">
                Área protegida por grade
              </text>

              {/* Lado direito: Robô avançado com sensores */}
              <rect x="284" y="14" width="242" height="136" fill="#1D2632" />
              <text x="405" y="38" textAnchor="middle" fill={YELLOW} fontSize="14" fontFamily="IBM Plex Mono, monospace" fontWeight="700">
                ROBÔ COM SENSORES
              </text>
              <circle cx="405" cy="84" r="32" fill="none" stroke={YELLOW} strokeWidth="2" className={animated ? "slide-radar-ping" : ""} />
              <circle cx="405" cy="84" r="32" fill="none" stroke={YELLOW} strokeWidth="2" className={animated ? "slide-radar-ping" : ""} style={delay(950, animated)} />
              <rect x="368" y="114" width="74" height="14" fill={YELLOW} />
              <path d="M405 114 L386 86 L422 68" fill="none" stroke="#F1ECE1" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="422" cy="68" r="6" fill={YELLOW} />
              <text x="405" y="142" textAnchor="middle" fill="#D7DDE5" fontSize="12" fontFamily="IBM Plex Mono, monospace">
                Detecta peças e obstáculos
              </text>
            </svg>
          </div>
        </div>

        <div className="overflow-hidden border border-[#A8A397]">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="bg-[#DDD8CE]">
                <th className="slide-mono w-[36%] border-b border-[#A8A397] px-7 py-4 text-[26px] font-bold tracking-[.05em] text-[#1D2632]">TIPO</th>
                <th className="slide-mono w-[64%] border-b border-l border-[#A8A397] px-7 py-4 text-[26px] font-bold tracking-[.05em] text-[#1D2632]">O QUE FAZ</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(([num, tipo, desc], idx) => (
                <tr
                  key={tipo}
                  className={`${idx > 0 ? "border-t border-[#C4BFB4]" : ""} ${animated ? "slide-row-in slide-row-scan" : ""}`}
                  style={animated ? { animationDelay: `${160 + idx * 110}ms, ${1000 + idx * 1400}ms` } : undefined}
                >
                  <td className="px-7 py-6 text-[30px] font-medium text-[#1D2632]">
                    <div className="flex items-center gap-4">
                      <span className="slide-mono bg-[#F0BC00] px-2.5 py-0.5 text-[24px] font-bold text-[#1D2632]">{num}</span>
                      <span>{tipo}</span>
                    </div>
                  </td>
                  <td className="border-l border-[#C4BFB4] px-7 py-6 text-[30px] leading-[1.35] text-[#39424E]">{desc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </LightFrame>
  );
}

function Slide12Conclusion({ animated }: { animated: boolean }) {
  const steps = [
    ["01", "SENSOR MEDE", "O sensor conectado mede a vibração do motor"],
    ["02", "REDE ENVIA", "A rede da fábrica transmite as leituras"],
    ["03", "NUVEM GUARDA", "O histórico fica disponível para consulta"],
    ["04", "ANÁLISE ORIENTA", "O sistema identifica uma tendência de alta"],
    ["05", "EQUIPE AGE", "A manutenção inspeciona o motor e planeja a intervenção"],
  ];
  return (
    <DarkFrame badge="CONCLUSÃO" title="TECNOLOGIAS TRABALHANDO JUNTAS" folha="13/14" animated={animated}>
      <div className="mt-10 flex flex-col gap-12">
        <p className={`m-0 max-w-[1380px] text-[38px] leading-[1.38] text-[#D7DDE5] ${animated ? "slide-stagger" : ""}`} style={delay(100, animated)}>
          Neste exemplo, a fábrica usa os dados de vibração do motor para decidir quando fazer a manutenção.
        </p>
        <div className="flex flex-col">
          <div className={`mb-8 h-[4px] w-full bg-[#F0BC00] ${animated ? "slide-bar-grow slide-bar-shimmer" : ""}`} style={delay(180, animated)} />
          <div className="grid grid-cols-5 gap-6">
            {steps.map(([n, title, sub], idx) => (
              <div
                key={n}
                className={`flex flex-col gap-2 border border-[#445263] bg-[#242F3D] p-5 ${animated ? "slide-stagger slide-step-pulse" : ""}`}
                style={animated ? { animationDelay: `${220 + idx * 120}ms, ${1100 + idx * 950}ms` } : undefined}
              >
                <span className="slide-mono inline-block self-start bg-[#F0BC00] px-2.5 py-0.5 text-[24px] font-bold text-[#1D2632]">{n}</span>
                <div className="slide-disp mt-1 text-[34px] font-bold leading-tight text-[#F1ECE1]">{title}</div>
                <div className="text-[26px] leading-[1.35] text-[#A8B2BE]">{sub}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </DarkFrame>
  );
}

/** Referência no formato ABNT NBR 6023:2018; `highlight` é o elemento em negrito (periódico, veículo ou obra). */
type SourceRef = { before: string; highlight: string; after: string; label: string; url: string };

const ARTICLE_REFS: readonly SourceRef[] = [
  {
    before: "LIMA, F. R.; GOMES, R. Conceitos e tecnologias da Indústria 4.0: uma análise bibliométrica. ",
    highlight: "Revista Brasileira de Inovação",
    after: ", Campinas, v. 19, e0200023, 2020. DOI: 10.20396/rbi.v19i0.8658766.",
    label: "Abrir artigo (DOI · acesso aberto)",
    url: "https://doi.org/10.20396/rbi.v19i0.8658766",
  },
  {
    before: "TESSARINI, G.; SALTORATO, P. Impactos da indústria 4.0 na organização do trabalho: uma revisão sistemática da literatura. ",
    highlight: "Revista Produção Online",
    after: ", Florianópolis, v. 18, n. 2, p. 743-769, 2018. DOI: 10.14488/1676-1901.v18i2.2967.",
    label: "Abrir artigo (DOI · acesso aberto)",
    url: "https://doi.org/10.14488/1676-1901.v18i2.2967",
  },
];

const SURVEY_REFS: readonly SourceRef[] = [
  {
    before: "CONFEDERAÇÃO NACIONAL DA INDÚSTRIA. ",
    highlight: "Indústria 4.0",
    after: ": cinco anos depois. Brasília, DF: CNI, abr. 2022. (Sondagem Especial, n. 83).",
    label: "Consultar a sondagem da CNI",
    url: CNI_SURVEY,
  },
  {
    before: "LUCCHESI, R. Profissionais que dominarem competências da Indústria 4.0 vão ter mais chances no mercado. [Entrevista]. ",
    highlight: "Agência de Notícias da Indústria",
    after: ", Brasília, DF, 14 jun. 2018.",
    label: "Ler entrevista de Rafael Lucchesi (SENAI)",
    url: "https://noticias.portaldaindustria.com.br/entrevistas/rafael-lucchesi/profissionais-que-dominarem-competencias-da-industria-40-vao-ter-mais-chances-no-mercado/",
  },
  {
    before: "INDÚSTRIA 4.0: 69% das indústrias brasileiras fazem uso de tecnologia digital. ",
    highlight: "Agência de Notícias da Indústria",
    after: ", Brasília, DF, 26 abr. 2022.",
    label: "Ler matéria da Agência de Notícias da Indústria",
    url: "https://noticias.portaldaindustria.com.br/noticias/inovacao-e-tecnologia/industria-40-69-das-industrias-brasileiras-fazem-uso-de-tecnologia-digital-no-brasil/",
  },
];

function SourceColumn({
  heading,
  refs,
  startIndex,
  baseDelay,
  animated,
}: {
  heading: string;
  refs: readonly SourceRef[];
  startIndex: number;
  baseDelay: number;
  animated: boolean;
}) {
  const links = useContext(SlideLinksContext);
  return (
    <section className="flex min-w-0 flex-col">
      <h2
        className={`slide-mono m-0 border-b-[3px] border-[#1D2632] pb-2 text-[26px] font-bold uppercase tracking-[0.06em] text-[#1D2632] ${animated ? "slide-row-in" : ""}`}
        style={delay(baseDelay, animated)}
      >
        {heading}
      </h2>
      {refs.map((r, idx) => (
        <div
          key={r.url}
          className={`flex items-start gap-4 border-b border-[#CFCAC0] py-4 ${animated ? "slide-row-in" : ""}`}
          style={delay(baseDelay + 80 + idx * 90, animated)}
        >
          <span className="slide-mono shrink-0 bg-[#F0BC00] px-2 py-0.5 text-[24px] font-bold text-[#1D2632]">
            {String(startIndex + idx).padStart(2, "0")}
          </span>
          <div className="flex min-w-0 flex-col gap-1">
            <div className="text-[26px] leading-[1.32] text-[#1D2632]">
              {r.before}
              <strong className="font-bold">{r.highlight}</strong>
              {r.after}
            </div>
            {links ? (
              <a href={r.url} target="_blank" rel="noopener noreferrer" className="slide-mono self-start text-[24px] !text-[#364658] underline">
                {r.label}
              </a>
            ) : (
              <span className="slide-mono self-start text-[24px] text-[#364658] underline">{r.label}</span>
            )}
          </div>
        </div>
      ))}
    </section>
  );
}

function Slide13Sources({ animated }: { animated: boolean }) {
  return (
    <LightFrame badge="REFERÊNCIAS" title="FONTES" folha="14/14" footerLeft="Acesso em: 20 nov. 2026." animated={animated}>
      <div className="mt-7 grid grid-cols-2 gap-x-14">
        <SourceColumn heading="Artigos científicos · autores brasileiros" refs={ARTICLE_REFS} startIndex={1} baseDelay={120} animated={animated} />
        <SourceColumn heading="Pesquisa da indústria e entrevista" refs={SURVEY_REFS} startIndex={ARTICLE_REFS.length + 1} baseDelay={260} animated={animated} />
      </div>
    </LightFrame>
  );
}

const SLIDE_COMPONENTS = [
  Slide0Join,
  Slide1Cover,
  Slide2Intro,
  Slide3List,
  Slide4Cloud,
  Slide5Iot,
  Slide6BigData,
  Slide7Security,
  Slide8DigitalMfg,
  Slide9Additive,
  Slide10Vertical,
  Slide11Robotics,
  Slide12Conclusion,
  Slide13Sources,
] as const;

export function SlideView({
  slide,
  animated = true,
  join = null,
  links = true,
}: {
  slide: number;
  animated?: boolean;
  join?: SlideJoin | null;
  links?: boolean;
}) {
  const idx = Math.max(0, Math.min(SLIDE_COUNT - 1, slide));
  if (idx === 0) return <Slide0Join key={idx} animated={animated} join={join} />;
  const Comp = SLIDE_COMPONENTS[idx] ?? Slide0Join;
  // key={idx} garante que as animações de entrada reiniciem ao trocar de folha.
  return (
    <SlideLinksContext.Provider value={links}>
      <Comp key={idx} animated={animated} />
    </SlideLinksContext.Provider>
  );
}

/** Miniatura escalada de um slide (1920×1080) para pré-visualização no painel ou grade. */
export function SlideThumbnail({ slide, width = 320, animated = false }: { slide: number; width?: number; animated?: boolean }) {
  const scale = width / 1920;
  const height = Math.round(1080 * scale);
  return (
    <div className="relative overflow-hidden rounded-lg border border-line-3 bg-[#1D2632]" style={{ width, height }}>
      <div style={{ width: 1920, height: 1080, transform: `scale(${scale})`, transformOrigin: "top left", pointerEvents: "none" }}>
        <SlideView slide={slide} animated={animated} links={false} />
      </div>
    </div>
  );
}

/** Quadro responsivo 16:9 que escala o slide nativo 1920×1080 para caber em qualquer card. */
export function ResponsiveSlideFrame({
  slide,
  animated = true,
  className = "",
}: {
  slide: number;
  animated?: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.25);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      if (el.clientWidth > 0) setScale(el.clientWidth / 1920);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={ref} className={`relative aspect-video w-full overflow-hidden bg-[#1D2632] ${className}`}>
      <div style={{ width: 1920, height: 1080, transform: `scale(${scale})`, transformOrigin: "top left", pointerEvents: "none" }}>
        <SlideView slide={slide} animated={animated} links={false} />
      </div>
    </div>
  );
}
