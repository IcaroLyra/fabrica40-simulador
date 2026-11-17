/**
 * Avanço por seta/mouse: passa o slide em exibição ou executa a próxima ação recomendada do jogo.
 * Compartilhado pela Central do apresentador e pelo telão.
 */
import { useEffect, useRef } from "react";
import { SCENARIOS } from "../../shared/scenarios";
import { SLIDE_COUNT } from "../../shared/slides";
import type { PresenterView } from "../../shared/views";
import type { Run } from "../pages/presenter/common";
import { execControl, presenterControls } from "../pages/presenter/ControlBar";
import { snapshot } from "./sim";

export type StepDir = 1 | -1;

/** Devolve true quando o passo fez (ou tentou fazer) algo; false quando foi ignorado (ex.: voltar sem ter para onde). */
export function stepPresenter(dir: StepDir, v: PresenterView, run: Run, offset: number): boolean {
  if (document.querySelector('[aria-modal="true"]')) return false;
  if (v.slide != null) {
    if (dir === 1) {
      void run(v.slide < SLIDE_COUNT - 1 ? { type: "stepSlide", delta: 1 } : { type: "setSlide", slide: null });
      return true;
    }
    if (v.slide > 0) {
      void run({ type: "stepSlide", delta: -1 });
      return true;
    }
    return false;
  }
  if (dir === -1) return false;
  const remaining = SCENARIOS.map((_, i) => i).filter((i) => !v.completed.includes(i) && i !== v.scenario);
  const { controls, recKey } = presenterControls(v, snapshot(v, Date.now() + offset), remaining.length === 0, remaining);
  const c = controls.find((x) => x.key === recKey);
  if (!c) return false;
  void execControl(c, run);
  return true;
}

/** Setas ← → e botões laterais do mouse (voltar/avançar). Ignora tecla repetida e foco em campos/botões. */
const INTERACTIVE = "a,button,input,select,textarea,label,summary,[role=button],[role=dialog],[contenteditable=true]";

/**
 * `clicks`: botão esquerdo avança e o direito volta, fora de elementos interativos.
 * `onStep` devolve false quando ignorou o passo: nesse caso o menu do botão direito do navegador continua funcionando.
 */
export function useStepInput(onStep: (dir: StepDir) => boolean | void, enabled = true, clicks = true): void {
  const ref = useRef(onStep);
  ref.current = onStep;
  useEffect(() => {
    if (!enabled) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (e.repeat || tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || tag === "BUTTON" || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        ref.current(e.key === "ArrowRight" ? 1 : -1);
      }
    };
    const interactive = (e: MouseEvent) => !!(e.target as HTMLElement | null)?.closest?.(INTERACTIVE);
    const onMouse = (e: MouseEvent) => {
      // Botões laterais seguem a mesma regra do clique: não agem sobre campos, botões, links ou diálogos.
      if (e.button !== 3 && e.button !== 4) return;
      if (e.defaultPrevented || interactive(e) || document.querySelector('[aria-modal="true"]')) return;
      e.preventDefault();
      ref.current(e.button === 4 ? 1 : -1);
    };
    const free = (e: MouseEvent) => !interactive(e) && !window.getSelection()?.toString();
    const onClick = (e: MouseEvent) => {
      // detail > 1: duplo clique não pode pular duas etapas
      if (e.button !== 0 || e.detail > 1 || !free(e) || document.querySelector('[aria-modal="true"]')) return;
      ref.current(1);
    };
    const onContext = (e: MouseEvent) => {
      if (!free(e) || document.querySelector('[aria-modal="true"]')) return;
      // Só consome o clique direito se ele realmente voltou algo; senão o menu do navegador abre normalmente.
      if (ref.current(-1) !== false) e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("mouseup", onMouse);
    if (clicks) {
      window.addEventListener("click", onClick);
      window.addEventListener("contextmenu", onContext);
    }
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mouseup", onMouse);
      window.removeEventListener("click", onClick);
      window.removeEventListener("contextmenu", onContext);
    };
  }, [enabled, clicks]);
}
