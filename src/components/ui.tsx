import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { encode } from "uqr";
import type { ConnStatus } from "../lib/connection";

export function Logo({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 38 38" aria-hidden="true" className="shrink-0">
      <rect x="1" y="1" width="36" height="36" rx="9" fill="#0B1120" stroke="#3B82F6" strokeWidth="1.5" />
      <path d="M9 27V15l6 4v-4l6 4v-4l6 4v8z" fill="none" stroke="#60A5FA" strokeWidth="1.8" strokeLinejoin="round" />
      <circle cx="28" cy="10" r="2.5" fill="#22C55E" />
    </svg>
  );
}

export function FictitiousTag({ className = "" }: { className?: string }) {
  return (
    <span className={`whitespace-nowrap rounded-md border border-dashed border-[#92400E] px-2.5 py-1.5 text-xs text-[#FCD34D] ${className}`}>
      Dados fictícios para fins educacionais
    </span>
  );
}

/** QR Code real (biblioteca uqr), renderizado em SVG com o estilo do protótipo. */
export function QrCode({ value, size, label }: { value: string; size: number; label: string }) {
  const qr = useMemo(() => encode(value, { ecc: "M", border: 1 }), [value]);
  const n = qr.size;
  const path = useMemo(() => {
    let d = "";
    qr.data.forEach((row, y) =>
      row.forEach((on, x) => {
        if (on) d += `M${x} ${y}h1v1h-1z`;
      }),
    );
    return d;
  }, [qr]);
  return (
    <svg width={size} height={size} viewBox={`0 0 ${n} ${n}`} role="img" aria-label={label} shapeRendering="crispEdges">
      <rect width={n} height={n} fill="#F8FAFC" />
      <path d={path} fill="#0B1120" />
    </svg>
  );
}

/**
 * QR Code de entrada das equipes. Se o endereço for de loopback (localhost etc.),
 * NÃO mostra um QR utilizável: celulares não alcançam esse endereço.
 */
export function JoinQr({ url, loopback, size, label }: { url: string; loopback: boolean; size: number; label: string }) {
  if (loopback) {
    const small = size < 120;
    return (
      <div
        role="img"
        aria-label="QR Code indisponível: endereço local, inacessível pelos celulares"
        className="box-border flex flex-col items-center justify-center gap-1 rounded-md border-2 border-dashed border-[#B45309] bg-[#1A1405] p-2 text-center text-[#FCD34D]"
        style={{ width: size, height: size }}
      >
        <span className="font-bold" style={{ fontSize: small ? 11 : Math.max(16, size / 14) }}>
          {small ? "QR local" : "QR Code indisponível"}
        </span>
        {!small && (
          <span style={{ fontSize: Math.max(13, size / 20), lineHeight: 1.35 }}>
            Este endereço é local (localhost) e não funciona em outros celulares. Configure o endereço de rede da apresentação.
          </span>
        )}
      </div>
    );
  }
  return <QrCode value={url} size={size} label={label} />;
}

export function ConnectionBadge({ status, latency }: { status: ConnStatus; latency?: number | null }) {
  const map: Record<ConnStatus, { c: string; t: string }> = {
    open: { c: "#4ADE80", t: latency != null ? `Conectado · ${latency} ms` : "Conectado" },
    connecting: { c: "#FCD34D", t: "Conectando…" },
    reconnecting: { c: "#FCD34D", t: "Reconectando…" },
    offline: { c: "#F87171", t: "Sem internet" },
    denied: { c: "#F87171", t: "Acesso negado" },
    not_found: { c: "#F87171", t: "Sala não encontrada" },
  };
  const s = map[status];
  return (
    <span role="status" className="flex items-center gap-1.5 whitespace-nowrap text-xs" style={{ color: s.c }}>
      <span className={`h-[7px] w-[7px] rounded-full ${status === "open" ? "" : "blink"}`} style={{ background: s.c }} />
      {s.t}
    </span>
  );
}

/** Aviso flutuante (erros de comando, confirmações). */
export function Toast({ message, tone = "error", onClose }: { message: string | null; tone?: "error" | "ok"; onClose(): void }) {
  useEffect(() => {
    if (!message) return;
    const id = setTimeout(onClose, 5000);
    return () => clearTimeout(id);
  }, [message, onClose]);
  if (!message) return null;
  const c = tone === "error" ? { b: "#7F1D1D", bg: "#2A0E0E", ink: "#FCA5A5" } : { b: "#166534", bg: "#052E16", ink: "#86EFAC" };
  return (
    <div role="alert" className="fixed bottom-5 left-1/2 z-50 flex max-w-[90vw] -translate-x-1/2 items-center gap-3 rounded-xl border px-4 py-3 text-sm shadow-xl" style={{ borderColor: c.b, background: c.bg, color: c.ink }}>
      <span>{message}</span>
      <button onClick={onClose} aria-label="Fechar aviso" className="rounded px-1 text-base leading-none">
        ×
      </button>
    </div>
  );
}

export interface ChartBands {
  warn: number;
  limit: number;
  up: boolean;
  warnLabel?: string;
  limitLabel?: string;
}

/** Gráfico de linha com faixas de atenção/limite (SVG, fiel ao protótipo). */
export function TrendChart({
  values,
  min,
  max,
  width,
  height,
  color,
  bands,
  markIndex,
  strokeWidth = 2.6,
  label,
  fontSize = 11,
  className,
}: {
  values: number[];
  min: number;
  max: number;
  width: number;
  height: number;
  color: string;
  bands?: ChartBands;
  markIndex?: number;
  strokeWidth?: number;
  label: string;
  fontSize?: number;
  className?: string;
}) {
  const n = values.length;
  const y = (v: number) => height - Math.max(0, Math.min(1, (v - min) / (max - min))) * (height - 8) - 4;
  const pts = values.map((v, i) => `${((i / Math.max(1, n - 1)) * (width - 6)).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const area = `0,${height} ${pts} ${width - 6},${height}`;
  const last = values[n - 1] ?? min;
  let bandEls: ReactNode = null;
  if (bands) {
    const wy = y(bands.warn);
    const ly = y(bands.limit);
    bandEls = (
      <>
        <rect x={0} y={bands.up ? 0 : ly} width={width} height={bands.up ? ly : height - ly} fill="#EF4444" fillOpacity={0.06} />
        <line x1={0} y1={wy} x2={width} y2={wy} stroke="#F59E0B" strokeDasharray="5 4" strokeWidth={1.3} />
        <line x1={0} y1={ly} x2={width} y2={ly} stroke="#EF4444" strokeDasharray="7 4" strokeWidth={1.6} />
        {bands.warnLabel && (
          <text x={width - 4} y={wy + (bands.up ? fontSize + 2 : -5)} textAnchor="end" fill="#FBBF24" fontSize={fontSize} fontFamily="JetBrains Mono, monospace">
            {bands.warnLabel}
          </text>
        )}
        {bands.limitLabel && (
          <text x={width - 4} y={ly + (bands.up ? -5 : fontSize + 2)} textAnchor="end" fill="#F87171" fontSize={fontSize} fontFamily="JetBrains Mono, monospace">
            {bands.limitLabel}
          </text>
        )}
      </>
    );
  }
  const mx = markIndex != null && markIndex >= 0 ? (markIndex / Math.max(1, n - 1)) * (width - 6) : null;
  const mlx = mx != null ? Math.max(0, Math.min(width - 124, mx - 124)) : 0;
  return (
    <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label} className={className} style={{ width: "100%", height: "auto", display: "block" }}>
      {bandEls}
      <polygon points={area} fill={color} fillOpacity={0.12} />
      <polyline points={pts} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinejoin="round" strokeLinecap="round" style={{ transition: "stroke .5s" }} />
      {mx != null && (
        <>
          <line x1={mx} y1={0} x2={mx} y2={height} stroke="#F8FAFC" strokeOpacity={0.6} strokeDasharray="2 3" />
          <rect x={mlx} y={4} width={118} height={20} rx={4} fill="#0B1120" stroke="#EF4444" />
          <text x={mlx + 8} y={18} fill="#FCA5A5" fontSize={11} fontWeight={700} fontFamily="Inter, sans-serif">
            ❚❚ pausa automática
          </text>
        </>
      )}
      <circle cx={width - 6} cy={y(last)} r={4.5} fill={color} stroke="#0B1120" strokeWidth={2} />
    </svg>
  );
}

/** Mantém um palco de tamanho fixo (ex.: 1920×1080) escalado para caber na janela ou no container. */
export function ScaledStage({ width, height, contained = false, children }: { width: number; height: number; contained?: boolean; children: ReactNode }) {
  const [scale, setScale] = useState(1);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const fit = () => {
      if (contained && ref.current) {
        const { clientWidth, clientHeight } = ref.current;
        if (clientWidth > 0 && clientHeight > 0) setScale(Math.min(clientWidth / width, clientHeight / height));
      } else {
        setScale(Math.min(window.innerWidth / width, window.innerHeight / height));
      }
    };
    fit();
    window.addEventListener("resize", fit);
    const ro = contained && ref.current && typeof ResizeObserver !== "undefined" ? new ResizeObserver(fit) : null;
    if (ro && ref.current) ro.observe(ref.current);
    return () => {
      window.removeEventListener("resize", fit);
      ro?.disconnect();
    };
  }, [width, height, contained]);
  return (
    <div ref={ref} className={contained ? "relative flex min-h-0 w-full grow items-center justify-center overflow-hidden bg-bg" : "fixed inset-0 flex items-center justify-center overflow-hidden bg-bg"}>
      <div style={{ width, height, transform: `scale(${scale})`, transformOrigin: "center", flexShrink: 0 }}>{children}</div>
    </div>
  );
}

export function FullscreenButton({ className = "" }: { className?: string }) {
  const [fs, setFs] = useState(false);
  useEffect(() => {
    const on = () => setFs(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", on);
    return () => document.removeEventListener("fullscreenchange", on);
  }, []);
  if (fs) return null;
  return (
    <button
      onClick={() => document.documentElement.requestFullscreen?.().catch(() => undefined)}
      className={`rounded-lg border border-line-3 bg-panel px-3 py-2 text-xs text-ink-2 hover:border-info ${className}`}
    >
      ⛶ Tela cheia (F11)
    </button>
  );
}

export function CenterMessage({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-bg p-6 text-ink">
      <div className="flex max-w-lg flex-col items-center gap-4 rounded-2xl border border-line bg-panel p-8 text-center">
        <Logo size={44} />
        <h1 className="disp m-0 text-2xl font-bold">{title}</h1>
        {children}
      </div>
    </div>
  );
}
