/**
 * Apresentação direta dos 14 slides teóricos em tela cheia (1920×1080 escalado),
 * com navegação por teclado/toque, grade de visão geral e transição para a parte prática (/sala).
 */
import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { ArrowLeft, ArrowRight, Download, Grid2x2, Home, Maximize2, Play, X } from "lucide-react";
import { getSlideMeta, SLIDE_COUNT, SLIDES } from "../../shared/slides";
import { SlideThumbnail, SlideView } from "../components/SlideView";
import { ScaledStage } from "../components/ui";

export function SlidesPage() {
  const [searchParams] = useSearchParams();
  const initialFolha = Number(searchParams.get("folha"));
  const initialIdx = Number.isInteger(initialFolha) && initialFolha >= 1 && initialFolha <= SLIDE_COUNT ? initialFolha - 1 : 0;
  const [idx, setIdx] = useState(initialIdx);
  const [grid, setGrid] = useState(false);
  const [fs, setFs] = useState(false);

  const prev = useCallback(() => setIdx((i) => Math.max(0, i - 1)), []);
  const next = useCallback(() => setIdx((i) => Math.min(SLIDE_COUNT - 1, i + 1)), []);
  const toggleFs = useCallback(() => {
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => undefined);
    } else {
      document.documentElement.requestFullscreen?.().catch(() => undefined);
    }
  }, []);

  useEffect(() => {
    const onFs = () => setFs(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "Escape" && grid) {
        e.preventDefault();
        setGrid(false);
        return;
      }
      if (grid) return;
      if (e.key === "ArrowRight" || e.key === "ArrowDown" || e.key === "PageDown" || e.key === " ") {
        e.preventDefault();
        next();
      } else if (e.key === "ArrowLeft" || e.key === "ArrowUp" || e.key === "PageUp") {
        e.preventDefault();
        prev();
      } else if (e.key === "Home") {
        e.preventDefault();
        setIdx(0);
      } else if (e.key === "End") {
        e.preventDefault();
        setIdx(SLIDE_COUNT - 1);
      } else if (e.key === "g" || e.key === "G") {
        e.preventDefault();
        setGrid((v) => !v);
      } else if (e.key === "f" || e.key === "F") {
        e.preventDefault();
        toggleFs();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [grid, next, prev, toggleFs]);

  const meta = getSlideMeta(idx);
  const isLast = idx === SLIDE_COUNT - 1;

  const toolbar = (
    <div className="flex flex-wrap items-center justify-center gap-2">
      <Link
        to="/"
        title="Voltar para a página inicial"
        className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-line-3 bg-panel px-3 text-xs font-semibold !text-ink-2 no-underline hover:border-info hover:!text-white"
      >
        <Home size={15} aria-hidden="true" />
        Início
      </Link>

      <div className="h-5 w-px bg-line-3" aria-hidden="true" />

      <button
        onClick={prev}
        disabled={idx <= 0}
        aria-label="Slide anterior"
        className="inline-flex h-10 items-center gap-1 rounded-xl border border-line-3 bg-panel px-3 text-sm font-semibold text-ink hover:border-info"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        Anterior
      </button>

      <button
        onClick={() => setGrid(true)}
        title="Ver todas as 14 folhas (tecla G)"
        className="mono inline-flex h-10 items-center gap-2 rounded-xl border border-line-3 bg-panel-2 px-3.5 text-sm font-bold text-ink hover:border-info"
      >
        <Grid2x2 size={15} aria-hidden="true" />
        {meta.num} / {SLIDE_COUNT}
      </button>

      <button
        onClick={next}
        disabled={isLast}
        aria-label="Próximo slide"
        className="inline-flex h-10 items-center gap-1 rounded-xl border border-info bg-info px-3.5 text-sm font-bold text-white hover:bg-[#2563EB]"
      >
        Próximo
        <ArrowRight size={16} aria-hidden="true" />
      </button>

      {!fs && (
        <button
          onClick={toggleFs}
          title="Tela cheia (tecla F ou F11)"
          aria-label="Tela cheia"
          className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-line-3 bg-panel px-3 text-xs font-semibold text-ink-2 hover:border-info hover:text-white"
        >
          <Maximize2 size={15} aria-hidden="true" />
          Tela cheia
        </button>
      )}

      <div className="h-5 w-px bg-line-3" aria-hidden="true" />

      <a
        href="/fabrica40-slides.pdf"
        download
        className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-line-3 bg-panel px-3 text-xs font-semibold !text-ink-2 no-underline hover:border-info hover:!text-white"
      >
        <Download size={15} aria-hidden="true" />
        Baixar slides (PDF)
      </a>

      <Link
        to={isLast ? "/sala?slides=0" : "/sala"}
        className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-ok px-4 text-sm font-bold !text-[#052E16] no-underline hover:bg-[#16A34A]"
      >
        <Play size={15} fill="currentColor" aria-hidden="true" />
        {isLast ? "Ir para a parte prática →" : "Ir para a parte prática"}
      </Link>
    </div>
  );

  return (
    <div className="relative flex h-screen flex-col overflow-hidden bg-[#0B1120] text-ink">
      <ScaledStage width={1920} height={1080} contained={!fs}>
        <div
          className="relative h-[1080px] w-[1920px] cursor-pointer overflow-hidden"
          onClick={(e) => {
            // detail > 1: o segundo clique de um duplo clique não pode pular outro slide
            if (e.detail > 1) return;
            if (!(e.target as HTMLElement).closest("a,button,input,select,textarea")) next();
          }}
          onContextMenu={(e) => {
            if ((e.target as HTMLElement).closest("a,button,input,select,textarea")) return;
            // no primeiro slide não há para onde voltar: deixa o menu do navegador abrir
            if (idx <= 0) return;
            e.preventDefault();
            prev();
          }}
        >
          <SlideView slide={idx} />
        </div>
      </ScaledStage>

      {fs ? (
        <div className="fixed inset-x-0 bottom-0 z-30 flex justify-center p-4 opacity-0 transition-opacity focus-within:opacity-100 hover:opacity-100">
          <div className="rounded-2xl border border-line-3 bg-bg/90 px-3 py-2 shadow-2xl backdrop-blur-md">{toolbar}</div>
        </div>
      ) : (
        <footer className="z-20 shrink-0 border-t border-line-2 bg-panel px-4 py-2.5">{toolbar}</footer>
      )}

      {/* Modal grade com os 14 slides */}
      {grid && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Todos os slides"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(7,12,23,.88)] p-4"
          onClick={() => setGrid(false)}
        >
          <div className="flex max-h-[90vh] w-[min(1040px,100%)] flex-col gap-4 rounded-2xl border border-line bg-panel p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="disp m-0 text-xl font-bold">Todas as folhas ({SLIDE_COUNT})</h2>
                <p className="m-0 mt-0.5 text-xs text-muted">Clique em uma folha para ir direto a ela. Setas ← → também avançam os slides.</p>
              </div>
              <button onClick={() => setGrid(false)} aria-label="Fechar grade" className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-line-3 bg-transparent px-3 text-xs font-semibold text-ink">
                <X size={16} aria-hidden="true" />
                Fechar
              </button>
            </div>
            <div className="scroll grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-3.5 overflow-y-auto pr-1">
              {SLIDES.map((s) => {
                const cur = s.index === idx;
                return (
                  <button
                    key={s.num}
                    onClick={() => {
                      setIdx(s.index);
                      setGrid(false);
                    }}
                    className="flex flex-col gap-2 rounded-xl border p-2 text-left text-ink hover:border-info"
                    style={{
                      background: cur ? "#172554" : "#0F182B",
                      borderColor: cur ? "#F2BF00" : "#26354F",
                    }}
                  >
                    <SlideThumbnail slide={s.index} width={206} />
                    <div className="flex items-center gap-1.5">
                      <span className="mono rounded bg-[#F2BF00] px-1.5 py-0.5 text-[10px] font-bold text-[#1D2632]">{s.num}</span>
                      <span className="truncate text-xs font-semibold">{s.title}</span>
                    </div>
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
