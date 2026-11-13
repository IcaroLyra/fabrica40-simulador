import { useMemo } from "react";

const COLORS = ["#FCD34D", "#60A5FA", "#34D399", "#F472B6", "#A78BFA", "#FB923C", "#F8FAFC"];

/** Explosão de confete em CSS (posições pseudoaleatórias fixas, sem custo por quadro). */
export function Confetti({ count = 70 }: { count?: number }) {
  const pieces = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const r = (k: number) => {
          const x = Math.sin((i + 1) * 12.9898 * k) * 43758.5453;
          return x - Math.floor(x);
        };
        return {
          left: r(1) * 100,
          delay: r(2) * 0.9,
          dur: 2.6 + r(3) * 1.8,
          size: 8 + r(4) * 10,
          rot: r(5) * 720 - 360,
          drift: r(6) * 160 - 80,
          color: COLORS[i % COLORS.length],
          round: r(7) > 0.6,
        };
      }),
    [count],
  );
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-30 overflow-hidden">
      {pieces.map((p, i) => (
        <span
          key={i}
          className="confetti"
          style={
            {
              left: `${p.left}%`,
              width: p.size,
              height: p.round ? p.size : p.size * 0.45,
              background: p.color,
              borderRadius: p.round ? "50%" : 2,
              animationDelay: `${p.delay}s`,
              animationDuration: `${p.dur}s`,
              "--rot": `${p.rot}deg`,
              "--drift": `${p.drift}px`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
