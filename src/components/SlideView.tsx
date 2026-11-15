/**
 * Renderizador fiel dos 13 slides ("Tecnologias Habilitadoras da Indústria 4.0")
 * em palco nativo 1920×1080 com animações técnicas para projeção no telão e em /slides.
 */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { SLIDE_COUNT } from "../../shared/slides";

const DARK_BG = "#1D2632";
const LIGHT_BG = "#ECE8DD";
const YELLOW = "#F0BC00";
const INK_DARK = "#1D2632";
const INK_LIGHT = "#F1ECE1";

function delay(ms: number, animated: boolean): CSSProperties | undefined {
  return animated ? { animationDelay: `${ms}ms` } : undefined;
}

function GearDiagram({ animated }: { animated: boolean }) {
  const cx = 270;
  const cy = 292;
  const teeth = 14;
  const rOut = 204;
  const rRoot = 160;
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

  return (
    <svg viewBox="0 0 600 560" className="h-auto w-[580px] shrink-0" role="img" aria-label="Desenho técnico de engrenagem com 14 dentes e diâmetro de 460">
      {/* Cota Ø 460 fixa */}
      <line x1={cx - rOut} y1={42} x2={cx - rOut} y2={236} stroke={YELLOW} strokeWidth="2" />
      <line x1={cx + rOut} y1={42} x2={cx + rOut} y2={236} stroke={YELLOW} strokeWidth="2" />
      <line x1={cx - rOut + 10} y1={56} x2={cx + rOut - 10} y2={56} stroke={YELLOW} strokeWidth="2.4" />
      <polygon points={`${cx - rOut},56 ${cx - rOut + 15},49 ${cx - rOut + 15},63`} fill={YELLOW} />
      <polygon points={`${cx + rOut},56 ${cx + rOut - 15},49 ${cx + rOut - 15},63`} fill={YELLOW} />
      <text x={cx} y={32} textAnchor="middle" fill={YELLOW} fontSize="22" fontFamily="IBM Plex Mono, JetBrains Mono, monospace" fontWeight="500">
        Ø 460
      </text>

      {/* Conjunto giratório da engrenagem em torno do eixo (cx, cy) */}
      <g className={animated ? "slide-gear-spin" : ""} style={{ transformOrigin: `${cx}px ${cy}px` }}>
        <polygon points={pts.join(" ")} fill="#2E363E" stroke="#E4E1D8" strokeWidth="2" strokeLinejoin="miter" />
        <circle cx={cx} cy={cy} r={108} fill="none" stroke="#E4E1D8" strokeWidth="1.5" strokeDasharray="9 7" />
        {[0, 90, 180, 270].map((deg) => {
          const rad = (deg * Math.PI) / 180;
          return <circle key={deg} cx={cx + Math.cos(rad) * 108} cy={cy + Math.sin(rad) * 108} r={21} fill="#28313A" stroke="#E4E1D8" strokeWidth="1.6" />;
        })}
        <circle cx={cx} cy={cy} r={62} fill="none" stroke="#E4E1D8" strokeWidth="1.8" />
      </g>

      {/* Cubo com chaveta e linhas de centro fixas */}
      <circle cx={cx} cy={cy} r={33} fill={YELLOW} />
      <rect x={cx - 8} y={cy - 41} width={16} height={14} fill={YELLOW} />
      <line x1={cx - rOut - 46} y1={cy} x2={cx + rOut + 94} y2={cy} stroke={YELLOW} strokeWidth="1.8" strokeDasharray="18 7 4 7" />
      <line x1={cx} y1={68} x2={cx} y2={cy + rOut + 46} stroke={YELLOW} strokeWidth="1.8" strokeDasharray="18 7 4 7" />

      {/* Z = 14 */}
      <text x={cx + rOut + 18} y={cy - 10} fill="#C8D0D8" fontSize="21" fontFamily="IBM Plex Mono, JetBrains Mono, monospace" fontWeight="500">
        Z = 14
      </text>
    </svg>
  );
}

function SlideBadge({ children }: { children: string }) {
  return (
    <span className="slide-mono inline-block self-start bg-[#F0BC00] px-[16px] py-[6px] text-[19px] font-bold tracking-[.06em] text-[#1D2632] uppercase">
      {children}
    </span>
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
  footerLeft?: string;
  hazardLeft?: boolean;
  animated?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="slide-body relative box-border flex h-[1080px] w-[1920px] overflow-hidden select-none" style={{ background: LIGHT_BG, color: INK_DARK }}>
      {hazardLeft && <div className="slide-hazard-v h-full w-[26px] shrink-0" aria-hidden="true" />}
      <div className={`box-border flex h-full grow flex-col p-[42px] ${hazardLeft ? "pl-[38px]" : ""}`}>
        <div className="box-border flex h-full w-full flex-col overflow-hidden border border-[#1D2632] px-[84px] pb-[36px] pt-[56px]">
          <div className={animated ? "slide-enter" : ""}>
            <SlideBadge>{badge}</SlideBadge>
            <h1 className="slide-disp m-0 mt-[24px] text-[88px] font-bold uppercase leading-[0.96] tracking-[-0.005em] text-[#1D2632]">{title}</h1>
          </div>
          <div className="flex min-h-0 grow flex-col">{children}</div>
          <footer className="slide-mono mt-auto flex items-center justify-between pt-3 text-[19px] text-[#5B6470]">
            <span>{footerLeft}</span>
            <span>FOLHA {folha}</span>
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
  animated = true,
  children,
}: {
  badge: string;
  title: ReactNode;
  folha: string;
  animated?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="slide-body box-border flex h-[1080px] w-[1920px] flex-col overflow-hidden p-[42px] select-none" style={{ background: DARK_BG, color: INK_LIGHT }}>
      <div className="box-border flex h-full w-full flex-col overflow-hidden border border-[#6E7884] px-[84px] pb-[36px] pt-[56px]">
        <div className={animated ? "slide-enter" : ""}>
          <SlideBadge>{badge}</SlideBadge>
          <h1 className="slide-disp m-0 mt-[24px] text-[88px] font-bold uppercase leading-[0.96] tracking-[-0.005em] text-[#F1ECE1]">{title}</h1>
        </div>
        <div className="flex min-h-0 grow flex-col">{children}</div>
        <footer className="slide-mono mt-auto flex items-center justify-between pt-3 text-[19px] text-[#9EA8B4]">
          <span>TECNOLOGIAS HABILITADORAS · INDÚSTRIA 4.0</span>
          <span>FOLHA {folha}</span>
        </footer>
      </div>
    </div>
  );
}

function Slide1Cover({ animated }: { animated: boolean }) {
  return (
    <div className="slide-body relative box-border flex h-[1080px] w-[1920px] flex-col overflow-hidden select-none" style={{ background: DARK_BG, color: INK_LIGHT }}>
      <div className="box-border flex min-h-0 grow flex-col px-[42px] pb-[28px] pt-[42px]">
        <div className="box-border flex h-full w-full flex-col justify-between border border-[#6E7884] px-[84px] pb-[44px] pt-[56px]">
          <div className="flex items-start justify-between gap-8">
            <div className={`flex max-w-[980px] flex-col ${animated ? "slide-enter" : ""}`}>
              <div className="slide-mono text-[20px] font-semibold tracking-[.14em] text-[#F0BC00]">SENAI · ELETROMECÂNICA · AIT-ELM-02</div>
              <h1 className="slide-disp m-0 mt-[26px] text-[112px] font-bold uppercase leading-[0.96] tracking-[-0.005em] text-[#F1ECE1]">
                TECNOLOGIAS
                <br />
                HABILITADORAS DA
                <br />
                INDÚSTRIA 4.0
              </h1>
              <p className="m-0 mt-[28px] text-[29px] font-normal text-[#A8B2BE]">As 8 tecnologias que fazem a fábrica inteligente funcionar.</p>
            </div>
            <GearDiagram animated={animated} />
          </div>

          <div className={`grid grid-cols-[1.45fr_0.9fr_1.3fr] border border-[#6E7884] ${animated ? "slide-stagger" : ""}`} style={delay(180, animated)}>
            {[
              { label: "EQUIPE", lines: ["Ícaro Lyra Rangel Tercio", "Victor Meirison Garcia", "Francisco Lopes"] },
              { label: "TURMA", lines: ["AIT-ELM-02"] },
              { label: "PROFESSOR", lines: ["Anderson de Candido Vieira"] },
            ].map((col, idx) => (
              <div key={col.label} className={`flex flex-col px-6 py-4 ${idx > 0 ? "border-l border-[#6E7884]" : ""}`}>
                <span className="slide-mono text-[18px] font-semibold tracking-[.06em] text-[#F0BC00]">{col.label}</span>
                <div className={`mt-2 h-[5px] w-full bg-[#F0BC00] ${animated ? "slide-bar-grow" : ""}`} style={delay(260 + idx * 90, animated)} />
                <div className="mt-3.5 flex flex-col gap-0.5 text-[24px] leading-[1.35] text-[#D7DDE5]">
                  {col.lines.map((line) => (
                    <span key={line}>{line}</span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="slide-hazard-h h-[38px] w-full shrink-0" aria-hidden="true" />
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
      folha="02/13"
      footerLeft="Fonte: CNI, Sondagem Especial Indústria 4.0 (2022)"
      animated={animated}
    >
      <div className="mt-8 grid grow grid-cols-[1.02fr_1fr] items-center gap-[90px]">
        <div className={`flex flex-col gap-8 ${animated ? "slide-stagger" : ""}`} style={delay(120, animated)}>
          <p className="m-0 text-[34px] font-normal leading-[1.38] text-[#1D2632]">
            É a fábrica conectada. Máquinas, sistemas e pessoas trocam informação o tempo todo, e a produção passa a ser guiada por dados.
          </p>
          <p className="m-0 text-[26px] leading-[1.45] text-[#5B6470]">Por isso também é chamada de quarta revolução industrial.</p>
        </div>

        <div className="flex flex-col gap-7">
          <div className={`slide-mono text-[22px] leading-[1.45] text-[#4C5662] ${animated ? "slide-stagger" : ""}`} style={delay(160, animated)}>
            Indústrias brasileiras que usam pelo menos uma tecnologia digital
          </div>
          <div className="flex flex-col gap-7">
            <div className="flex items-center gap-6">
              <span className="slide-mono w-[68px] text-[22px] text-[#4C5662]">2016</span>
              <div className="flex grow items-start gap-5">
                <div className={`h-[64px] w-[48%] shrink-0 bg-[#1D2632] ${animated ? "slide-bar-grow" : ""}`} style={delay(240, animated)} />
                <div className={`flex grow flex-col items-start ${animated ? "slide-stagger" : ""}`} style={delay(420, animated)}>
                  <div className="mb-1.5 h-[4px] w-full bg-[#F0BC00]" />
                  <span className="slide-disp text-[52px] font-bold leading-none text-[#1D2632]">48%</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-6">
              <span className="slide-mono w-[68px] text-[22px] text-[#4C5662]">2021</span>
              <div className="flex grow items-start gap-5">
                <div className={`h-[64px] w-[69%] shrink-0 bg-[#F0BC00] ${animated ? "slide-bar-grow" : ""}`} style={delay(420, animated)} />
                <div className={`flex grow flex-col items-start ${animated ? "slide-stagger" : ""}`} style={delay(620, animated)}>
                  <div className="mb-1.5 h-[4px] w-full bg-[#F0BC00]" />
                  <span className="slide-disp text-[52px] font-bold leading-none text-[#1D2632]">69%</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </LightFrame>
  );
}

function Slide3List({ animated }: { animated: boolean }) {
  const rows = [
    ["01", "Computação em nuvem", "Guardar e processar dados pela internet"],
    ["02", "Internet das Coisas", "Ligar máquinas e sensores na rede"],
    ["03", "Big Data", "Analisar muitos dados de uma vez"],
    ["04", "Segurança digital", "Proteger sistemas e informações"],
    ["05", "Manufatura digital", "Usar software e simulação na produção"],
    ["06", "Manufatura aditiva", "Fazer peças com impressão 3D"],
    ["07", "Verticalização integrada", "Integrar os sistemas e setores da fábrica"],
    ["08", "Robótica avançada", "Robôs que percebem o ambiente"],
  ];
  return (
    <LightFrame badge="LISTA DE TECNOLOGIAS" title="AS 8 HABILITADORAS" folha="03/13" footerLeft="" animated={animated}>
      <div className="mt-8 overflow-hidden border border-[#A8A397]">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="bg-[#DDD8CE]">
              <th className="slide-mono w-[32%] border-b border-[#A8A397] px-6 py-3.5 text-[20px] font-bold tracking-[.05em] text-[#1D2632]">ITEM</th>
              <th className="slide-mono w-[32%] border-b border-l border-[#A8A397] px-6 py-3.5 text-[20px] font-bold tracking-[.05em] text-[#1D2632]">TECNOLOGIA</th>
              <th className="slide-mono w-[36%] border-b border-l border-[#A8A397] px-6 py-3.5 text-[20px] font-bold tracking-[.05em] text-[#1D2632]">PARA QUE SERVE</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([num, tech, desc], idx) => (
              <tr
                key={num}
                className={`${idx > 0 ? "border-t border-[#C4BFB4]" : ""} ${animated ? "slide-stagger" : ""}`}
                style={delay(100 + idx * 55, animated)}
              >
                <td className="slide-mono px-6 py-[13px] text-[22px] text-[#39424E]">{num}</td>
                <td className="border-l border-[#C4BFB4] px-6 py-[13px] text-[23px] text-[#1D2632]">{tech}</td>
                <td className="border-l border-[#C4BFB4] px-6 py-[13px] text-[23px] text-[#39424E]">{desc}</td>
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
    ["02", "Menos gasto com compra e manutenção de servidores próprios."],
    ["03", "É para onde vão os dados dos sensores antes de serem analisados."],
  ];
  return (
    <LightFrame badge="ITEM 01/08" title="COMPUTAÇÃO EM NUVEM" folha="04/13" animated={animated}>
      <div className="mt-12 grid grow grid-cols-[0.95fr_1.05fr] items-start gap-[90px]">
        <div className={`flex flex-col gap-8 ${animated ? "slide-stagger" : ""}`} style={delay(120, animated)}>
          <p className="m-0 text-[34px] leading-[1.38] text-[#1D2632]">
            Em vez de guardar tudo em servidores dentro da fábrica, os dados ficam em servidores de outra empresa e são acessados pela internet.
          </p>
          <p className="m-0 text-[26px] leading-[1.45] text-[#5B6470]">A empresa paga pelo que usa e aumenta a capacidade quando precisa.</p>
        </div>
        <div className="flex flex-col">
          {items.map(([n, txt], idx) => (
            <div key={n} className={`flex items-start gap-7 border-t border-[#1D2632] py-6 ${animated ? "slide-stagger" : ""}`} style={delay(180 + idx * 120, animated)}>
              <span className="slide-mono shrink-0 pt-1 text-[23px] font-bold text-[#1D2632]">{n}</span>
              <p className="m-0 text-[27px] leading-[1.42] text-[#39424E]">{txt}</p>
            </div>
          ))}
        </div>
      </div>
    </LightFrame>
  );
}

function Slide5Iot({ animated }: { animated: boolean }) {
  const steps = [
    { label: "MOTOR", accent: false },
    { label: "SENSOR DE VIBRAÇÃO", accent: false },
    { label: "REDE", accent: false },
    { label: "SISTEMA", accent: false },
    { label: "ALERTA", accent: true },
  ];
  return (
    <LightFrame badge="ITEM 02/08" title="INTERNET DAS COISAS (IOT)" folha="05/13" animated={animated}>
      <div className="mt-10 flex flex-col gap-14">
        <p className={`m-0 max-w-[1220px] text-[34px] leading-[1.38] text-[#1D2632] ${animated ? "slide-stagger" : ""}`} style={delay(100, animated)}>
          Máquinas e sensores ligados à rede, mandando informação para os sistemas em tempo real.
        </p>

        <div className="flex items-center gap-4">
          {steps.map((s, idx) => (
            <div key={s.label} className={`flex items-center gap-4 ${animated ? "slide-stagger" : ""}`} style={delay(180 + idx * 110, animated)}>
              {idx > 0 && (
                <span
                  className={`slide-mono text-[26px] font-bold text-[#1D2632] ${animated ? "slide-arrow-pulse" : ""}`}
                  style={delay(idx * 220, animated)}
                  aria-hidden="true"
                >
                  →
                </span>
              )}
              <div
                className={`slide-disp flex h-[88px] items-center justify-center whitespace-nowrap border border-[#1D2632] px-7 text-[28px] font-bold tracking-[.03em] ${
                  s.accent ? `bg-[#F0BC00] text-[#1D2632] ${animated ? "slide-alert-pulse" : ""}` : "bg-[#E7E3D9] text-[#1D2632]"
                }`}
              >
                {s.label}
              </div>
            </div>
          ))}
        </div>

        <p className={`m-0 max-w-[1440px] text-[26px] leading-[1.5] text-[#5B6470] ${animated ? "slide-stagger" : ""}`} style={delay(680, animated)}>
          Exemplo: o sensor percebe vibração acima do normal e o técnico é avisado antes de o rolamento quebrar. Isso se chama manutenção preditiva.
        </p>
      </div>
    </LightFrame>
  );
}

function Slide6BigData({ animated }: { animated: boolean }) {
  const cols = [
    ["VOLUME", "Muita informação, de todas as máquinas"],
    ["VELOCIDADE", "Dados chegando a cada segundo"],
    ["VARIEDADE", "Números, imagens, registros, textos"],
  ];
  return (
    <DarkFrame badge="ITEM 03/08" title="BIG DATA" folha="06/13" animated={animated}>
      <div className="mt-10 flex flex-col gap-14">
        <p className={`m-0 max-w-[1340px] text-[34px] leading-[1.38] text-[#D7DDE5] ${animated ? "slide-stagger" : ""}`} style={delay(100, animated)}>
          Uma fábrica conectada gera dados demais para alguém olhar um por um. Big Data é analisar esse volume todo para achar padrões e tomar decisões.
        </p>
        <div className="grid grid-cols-3 gap-9">
          {cols.map(([h, body], idx) => (
            <div key={h} className={`flex flex-col ${animated ? "slide-stagger" : ""}`} style={delay(200 + idx * 140, animated)}>
              <div className={`mb-5 h-[5px] w-full bg-[#F0BC00] ${animated ? "slide-bar-grow" : ""}`} style={delay(240 + idx * 140, animated)} />
              <div className="slide-disp text-[38px] font-bold tracking-[.02em] text-[#F1ECE1]">{h}</div>
              <p className="m-0 mt-2 text-[25px] leading-[1.4] text-[#A8B2BE]">{body}</p>
            </div>
          ))}
        </div>
        <p className={`m-0 text-[25px] leading-[1.45] text-[#A8B2BE] ${animated ? "slide-stagger" : ""}`} style={delay(620, animated)}>
          Ferramentas citadas pelo SENAI: inteligência artificial, aprendizado de máquina e mineração de dados.
        </p>
      </div>
    </DarkFrame>
  );
}

function Slide7Security({ animated }: { animated: boolean }) {
  const checks = [
    "Rede da fábrica separada da rede do escritório",
    "Cada um acessa só o que precisa, com senha forte",
    "Backup e sistemas sempre atualizados",
    "Treinar as pessoas contra golpes e e-mails falsos",
  ];
  return (
    <LightFrame badge="ITEM 04/08" title="SEGURANÇA DIGITAL" folha="07/13" hazardLeft animated={animated}>
      <div className="mt-12 grid grow grid-cols-[0.88fr_1.12fr] items-start gap-[84px]">
        <p className={`m-0 text-[34px] leading-[1.38] text-[#1D2632] ${animated ? "slide-stagger" : ""}`} style={delay(100, animated)}>
          Quanto mais coisa conectada, mais portas para um ataque. Uma invasão pode parar a produção inteira ou vazar projetos da empresa.
        </p>
        <div className="flex flex-col">
          {checks.map((item, idx) => (
            <div
              key={item}
              className={`flex items-baseline gap-6 border-b border-dashed border-[#C4BFB4] py-5 first:pt-1 ${animated ? "slide-stagger" : ""}`}
              style={delay(180 + idx * 120, animated)}
            >
              <span className="slide-mono shrink-0 text-[24px] font-bold text-[#1D2632]">[✓]</span>
              <span className="text-[28px] leading-[1.35] text-[#39424E]">{item}</span>
            </div>
          ))}
        </div>
      </div>
    </LightFrame>
  );
}

function Slide8DigitalMfg({ animated }: { animated: boolean }) {
  const rows = [
    ["Mudar a linha", "Para a produção e testa na prática", "Testa antes numa cópia virtual (gêmeo digital)"],
    ["Programar máquina", "Ajusta direto no equipamento", "Simula no computador (comissionamento virtual)"],
    ["Manutenção", "Consulta o manual em papel", "Realidade aumentada mostra o passo a passo"],
  ];
  return (
    <LightFrame badge="ITEM 05/08" title="MANUFATURA DIGITAL" folha="08/13" animated={animated}>
      <div className="mt-8 flex flex-col gap-10">
        <p className={`m-0 max-w-[1440px] text-[32px] leading-[1.38] text-[#39424E] ${animated ? "slide-stagger" : ""}`} style={delay(100, animated)}>
          Usar software e simulação para testar e acompanhar a produção no computador antes de mexer na fábrica de verdade.
        </p>
        <div className="overflow-hidden border border-[#A8A397]">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="bg-[#DDD8CE]">
                <th className="slide-mono w-[25%] border-b border-[#A8A397] px-7 py-4 text-[21px] font-bold tracking-[.05em] text-[#1D2632]">SITUAÇÃO</th>
                <th className="slide-mono w-[36%] border-b border-l border-[#A8A397] px-7 py-4 text-[21px] font-bold tracking-[.05em] text-[#1D2632]">JEITO TRADICIONAL</th>
                <th className="slide-mono w-[39%] border-b border-l border-[#A8A397] px-7 py-4 text-[21px] font-bold tracking-[.05em] text-[#1D2632]">COM MANUFATURA DIGITAL</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(([sit, trad, dig], idx) => (
                <tr key={sit} className={`${idx > 0 ? "border-t border-[#C4BFB4]" : ""} ${animated ? "slide-stagger" : ""}`} style={delay(180 + idx * 120, animated)}>
                  <td className="px-7 py-6 text-[25px] font-medium text-[#1D2632]">{sit}</td>
                  <td className="border-l border-[#C4BFB4] px-7 py-6 text-[25px] leading-[1.35] text-[#39424E]">{trad}</td>
                  <td className="border-l border-[#C4BFB4] px-7 py-6 text-[25px] leading-[1.35] text-[#39424E]">{dig}</td>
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
    [54, 46, 72],
    [44, 67, 92],
    [34, 88, 112],
    [24, 109, 132],
    [14, 130, 152],
    [6, 151, 168],
  ] as const;
  return (
    <LightFrame badge="ITEM 06/08" title="MANUFATURA ADITIVA" folha="09/13" animated={animated}>
      <div className="mt-10 flex flex-col gap-12">
        <div className="grid grid-cols-2 gap-12">
          {/* Subtrativa — bloco sendo usinado */}
          <div className={`flex items-center gap-8 border border-[#1D2632] bg-[#E7E3D9] px-10 py-9 ${animated ? "slide-stagger" : ""}`} style={delay(120, animated)}>
            <svg viewBox="0 0 180 180" className="h-[154px] w-[154px] shrink-0" aria-hidden="true">
              <rect x="10" y="10" width="160" height="160" fill="none" stroke="#1D2632" strokeWidth="4" strokeDasharray="10 10" />
              {/* Material removido animado */}
              <polygon points="10,10 170,10 170,36 68,36 68,74 10,74" fill="#1D2632" className={animated ? "slide-sub-cut" : ""} opacity={animated ? undefined : 0} />
              <polygon points="10,74 68,74 68,36 170,36 170,170 10,170" fill="#1D2632" />
            </svg>
            <div className="flex flex-col gap-2.5">
              <div className="slide-disp text-[38px] font-bold tracking-[.02em] text-[#1D2632]">SUBTRATIVA</div>
              <p className="m-0 text-[25px] leading-[1.4] text-[#39424E]">
                Torno e fresa. Começa com um bloco e tira material até chegar na peça.
              </p>
            </div>
          </div>

          {/* Aditiva — 6 camadas construindo de baixo para cima + bico oscilando */}
          <div className={`flex items-center gap-8 border border-[#1D2632] bg-[#F0BC00] px-10 py-9 ${animated ? "slide-stagger" : ""}`} style={delay(240, animated)}>
            <svg viewBox="0 0 180 180" className="h-[154px] w-[154px] shrink-0" aria-hidden="true">
              <polygon points="75,8 105,8 90,28" fill="#1D2632" className={animated ? "slide-nozzle-bob" : ""} />
              {additiveLayers.map(([x, y, w], idx) => (
                <rect
                  key={y}
                  x={x}
                  y={y}
                  width={w}
                  height="15"
                  fill="#1D2632"
                  className={animated ? "slide-layer-build" : ""}
                  style={animated ? { animationDelay: `${(5 - idx) * 260}ms` } : undefined}
                />
              ))}
            </svg>
            <div className="flex flex-col gap-2.5">
              <div className="slide-disp text-[38px] font-bold tracking-[.02em] text-[#1D2632]">ADITIVA</div>
              <p className="m-0 text-[25px] leading-[1.4] text-[#1D2632]">
                Impressão 3D. A peça é construída camada por camada a partir de um modelo no computador.
              </p>
            </div>
          </div>
        </div>

        <div className={`flex flex-col gap-1.5 text-[26px] leading-[1.48] text-[#5B6470] ${animated ? "slide-stagger" : ""}`} style={delay(380, animated)}>
          <p className="m-0">Usos na indústria: protótipos rápidos, peças de reposição feitas na hora, gabaritos e formas que seriam difíceis de usinar.</p>
          <p className="m-0">Materiais: plásticos, resinas e até metais.</p>
        </div>
      </div>
    </LightFrame>
  );
}

function Slide10Vertical({ animated }: { animated: boolean }) {
  const levels = [
    { name: "ERP", desc: "Gestão da empresa", w: "58%", dark: true },
    { name: "MES", desc: "Controle da produção", w: "72%", dark: true },
    { name: "SCADA", desc: "Supervisão das máquinas", w: "86%", dark: true },
    { name: "CLP E SENSORES", desc: "Chão de fábrica", w: "100%", dark: false },
  ];
  return (
    <LightFrame
      badge="ITEM 07/08"
      title={
        <>
          VERTICALIZAÇÃO
          <br />
          INTEGRADA
        </>
      }
      folha="10/13"
      animated={animated}
    >
      <div className="mt-6 grid grow grid-cols-[0.8fr_1.2fr] items-center gap-[84px]">
        <div className={`flex flex-col gap-8 ${animated ? "slide-stagger" : ""}`} style={delay(100, animated)}>
          <p className="m-0 text-[34px] leading-[1.38] text-[#1D2632]">
            Ligar todos os níveis da fábrica, do sensor até a gestão, para a informação subir e descer sem ninguém precisar redigitar.
          </p>
          <p className="m-0 text-[26px] leading-[1.45] text-[#5B6470]">Ex.: um pedido de venda vira ordem de produção automaticamente.</p>
        </div>

        <div className="flex flex-col items-center gap-3.5">
          {levels.map((lv, idx) => (
            <div
              key={lv.name}
              className={`flex h-[74px] items-center justify-between px-7 ${animated ? "slide-stagger" : ""}`}
              style={{
                width: lv.w,
                background: lv.dark ? DARK_BG : YELLOW,
                color: lv.dark ? INK_LIGHT : INK_DARK,
                // Sobe do chão de fábrica (CLP) até a gestão (ERP)
                ...(animated ? { animationDelay: `${160 + (3 - idx) * 130}ms` } : {}),
              }}
            >
              <span className="slide-disp text-[28px] font-bold tracking-[.04em]" style={{ color: lv.dark ? YELLOW : INK_DARK }}>
                {lv.name}
              </span>
              <span className="text-[24px] font-normal">{lv.desc}</span>
            </div>
          ))}
        </div>
      </div>
    </LightFrame>
  );
}

function Slide11Robotics({ animated }: { animated: boolean }) {
  const rows = [
    ["Cobot", "Trabalha do lado do operador e para se encostar em alguém"],
    ["AGV", "Leva material entre setores sem motorista"],
    ["Manipulador", "Solda, pinta e monta com precisão"],
    ["Drone", "Inspeciona estruturas e estoques do alto"],
  ];
  return (
    <LightFrame badge="ITEM 08/08" title="ROBÓTICA AVANÇADA" folha="11/13" animated={animated}>
      <div className="mt-12 grid grow grid-cols-[0.78fr_1.22fr] items-start gap-[80px]">
        <p className={`m-0 text-[34px] leading-[1.38] text-[#1D2632] ${animated ? "slide-stagger" : ""}`} style={delay(100, animated)}>
          O robô antigo repete o mesmo movimento, preso numa grade. O avançado usa sensores para perceber o ambiente e se adaptar.
        </p>
        <div className="overflow-hidden border border-[#A8A397]">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="bg-[#DDD8CE]">
                <th className="slide-mono w-[36%] border-b border-[#A8A397] px-7 py-4 text-[21px] font-bold tracking-[.05em] text-[#1D2632]">TIPO</th>
                <th className="slide-mono w-[64%] border-b border-l border-[#A8A397] px-7 py-4 text-[21px] font-bold tracking-[.05em] text-[#1D2632]">O QUE FAZ</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(([tipo, desc], idx) => (
                <tr key={tipo} className={`${idx > 0 ? "border-t border-[#C4BFB4]" : ""} ${animated ? "slide-stagger" : ""}`} style={delay(180 + idx * 110, animated)}>
                  <td className="px-7 py-6 text-[25px] font-medium text-[#1D2632]">{tipo}</td>
                  <td className="border-l border-[#C4BFB4] px-7 py-6 text-[25px] leading-[1.35] text-[#39424E]">{desc}</td>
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
    ["01", "SENSOR MEDE", "IoT"],
    ["02", "REDE LEVA", "Integração e segurança"],
    ["03", "NUVEM GUARDA", "Computação em nuvem"],
    ["04", "ANÁLISE DECIDE", "Big Data"],
    ["05", "FÁBRICA EXECUTA", "Robôs, simulação e impressão 3D"],
  ];
  return (
    <DarkFrame badge="CONCLUSÃO" title="UMA DEPENDE DA OUTRA" folha="12/13" animated={animated}>
      <div className="mt-10 flex flex-col gap-14">
        <p className={`m-0 max-w-[1380px] text-[34px] leading-[1.38] text-[#D7DDE5] ${animated ? "slide-stagger" : ""}`} style={delay(100, animated)}>
          Nenhuma delas funciona bem sozinha. O caminho de um dado dentro da fábrica passa por quase todas:
        </p>
        <div className="flex flex-col">
          <div className={`mb-8 h-[4px] w-full bg-[#F0BC00] ${animated ? "slide-bar-grow" : ""}`} style={delay(180, animated)} />
          <div className="grid grid-cols-5 gap-8">
            {steps.map(([n, title, sub], idx) => (
              <div key={n} className={`flex flex-col gap-2 ${animated ? "slide-stagger" : ""}`} style={delay(240 + idx * 120, animated)}>
                <span className="slide-mono text-[21px] font-bold text-[#F0BC00]">{n}</span>
                <div className="slide-disp text-[31px] font-bold leading-tight text-[#F1ECE1]">{title}</div>
                <div className="text-[23px] leading-[1.35] text-[#A8B2BE]">{sub}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </DarkFrame>
  );
}

function Slide13Sources({ animated }: { animated: boolean }) {
  const refs = [
    {
      main: "SENAI. Apresentação de Rafael Lucchesi Ramacciotti sobre Indústria 4.0. Câmara dos Deputados, Centro de Estudos e Debates Estratégicos.",
      url: "www2.camara.leg.br/a-camara/estruturaadm/altosestudos/arquivos/apresentacao-de-rafael-lucchesi-ramacciotti-senai",
    },
    {
      main: "CNI. Indústria 4.0: 69% das indústrias brasileiras fazem uso de tecnologia digital. Agência de Notícias da Indústria, 2022.",
      url: "noticias.portaldaindustria.com.br",
    },
    {
      main: "CORREIO BRAZILIENSE. CNI: 69% das indústrias brasileiras utilizam tecnologia digital no Brasil. Abr. 2022.",
      url: "correiobraziliense.com.br/economia/2022/04/5003298",
    },
    {
      main: "[AUTOR. Título do livro ou apostila indicada pelo professor. Editora, ano.]",
      url: "",
    },
  ];
  return (
    <LightFrame badge="REFERÊNCIAS" title="FONTES" folha="13/13" footerLeft="Acesso em 13 nov. 2026" animated={animated}>
      <div className="mt-8 flex flex-col">
        {refs.map((r, idx) => (
          <div
            key={r.main}
            className={`flex flex-col gap-1.5 border-b border-[#CFCAC0] py-5 first:pt-1 ${animated ? "slide-stagger" : ""}`}
            style={delay(120 + idx * 100, animated)}
          >
            <div className="text-[25px] leading-[1.35] text-[#1D2632]">{r.main}</div>
            {r.url && <div className="slide-mono break-all text-[20px] text-[#5B6470]">{r.url}</div>}
          </div>
        ))}
      </div>
    </LightFrame>
  );
}

const SLIDE_COMPONENTS = [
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

export function SlideView({ slide, animated = true }: { slide: number; animated?: boolean }) {
  const idx = Math.max(0, Math.min(SLIDE_COUNT - 1, slide));
  const Comp = SLIDE_COMPONENTS[idx] ?? Slide1Cover;
  // key={idx} garante que as animações de entrada reiniciem ao trocar de folha.
  return <Comp key={idx} animated={animated} />;
}

/** Miniatura escalada de um slide (1920×1080) para pré-visualização no painel ou grade. */
export function SlideThumbnail({ slide, width = 320, animated = false }: { slide: number; width?: number; animated?: boolean }) {
  const scale = width / 1920;
  const height = Math.round(1080 * scale);
  return (
    <div className="relative overflow-hidden rounded-lg border border-line-3 bg-[#1D2632]" style={{ width, height }}>
      <div style={{ width: 1920, height: 1080, transform: `scale(${scale})`, transformOrigin: "top left", pointerEvents: "none" }}>
        <SlideView slide={slide} animated={animated} />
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
        <SlideView slide={slide} animated={animated} />
      </div>
    </div>
  );
}
