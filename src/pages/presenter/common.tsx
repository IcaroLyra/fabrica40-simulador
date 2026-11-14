/** Tipos e peças pequenas compartilhadas pelas telas da Central do apresentador. */
import { useEffect, useState, type ReactNode } from "react";
import { JoinQr } from "../../components/ui";
import { load, presenterKey } from "../../lib/storage";
import type { Command } from "../../../shared/room";
import type { Phase } from "../../../shared/types";
import type { PublicOrigin } from "../../lib/publicUrl";

export interface Links {
  screen: string;
  /** URL absoluta de entrada das equipes (mesmo valor no texto e no QR Code). */
  join: string;
  /** Endereço do controle remoto no celular (vazio no modo ensaio, que só funciona neste navegador). */
  remote: string;
  /** Endereço do modo acompanhar (grupo, somente leitura); vazio no modo ensaio. */
  follow: string;
  pub: PublicOrigin | null;
}

export type Run = (cmd: Command, expect?: Phase) => Promise<boolean>;

export function openWindow(url: string) {
  window.open(url, "_blank", "noopener");
}

export function PrivateBadge() {
  return (
    <span className="flex items-center gap-1.5 whitespace-nowrap rounded-md border border-[#92400E] bg-[rgba(245,158,11,.12)] px-2.5 py-1.5 text-xs font-bold tracking-[.08em] text-[#FCD34D]">
      <svg width="12" height="14" viewBox="0 0 12 14" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6">
        <rect x="1" y="6" width="10" height="7" rx="1.5" />
        <path d="M3.5 6V4a2.5 2.5 0 0 1 5 0v2" />
      </svg>
      PRIVADO · NÃO PROJETAR
    </span>
  );
}



export function Card({ title, color = "#93C5FD", children, className = "" }: { title: string; color?: string; children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-[10px] border border-line-2 bg-panel-2 px-[18px] py-4 ${className}`}>
      <div className="mb-2 text-xs font-bold uppercase tracking-[.06em]" style={{ color }}>
        {title}
      </div>
      {children}
    </div>
  );
}

/**
 * Botão "Controlar pelo celular": mostra um QR Code que leva a credencial do apresentador
 * no fragmento da URL (#t=...), que nunca é enviado ao servidor.
 */
export function RemotePairing({ links, code, className = "" }: { links: Links; code: string; className?: string }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  if (!links.remote) return null;
  const token = load(presenterKey(code)) ?? "";
  const url = `${links.remote}#t=${encodeURIComponent(token)}`;
  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className={`rounded-lg border border-line-3 bg-transparent px-3 py-2 text-[13px] font-medium text-ink-2 hover:border-info ${className}`}
      >
        📱 Controlar pelo celular
      </button>
      {open && (
        <div role="dialog" aria-modal="true" aria-label="Controlar pelo celular" className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(7,12,23,.82)] p-4" onClick={() => setOpen(false)}>
          <div className="flex w-[min(420px,100%)] flex-col items-center gap-4 rounded-2xl border border-line bg-panel p-6 text-center" onClick={(e) => e.stopPropagation()}>
            <h2 className="disp m-0 text-xl font-bold">Controlar pelo celular</h2>
            <p className="m-0 text-sm leading-relaxed text-ink-2">
              Leia o QR Code com o seu celular para abrir o controle remoto: iniciar, abrir e encerrar votação, revelar e avançar, sem precisar do computador.
            </p>
            <JoinQr url={url} loopback={!!links.pub?.loopback} size={240} label="QR Code do controle remoto da apresentação" />
            <p className="m-0 rounded-lg border border-[#92400E] bg-[rgba(245,158,11,.1)] px-3 py-2 text-xs leading-normal text-[#FCD34D]">
              Este QR Code dá controle total da sala. Não projete nem compartilhe; feche esta janela depois de ler.
            </p>
            <button onClick={() => setOpen(false)} className="min-h-[44px] rounded-lg border border-line-3 bg-transparent px-5 text-sm font-semibold text-ink">
              Fechar
            </button>
          </div>
        </div>
      )}
    </>
  );
}

/**
 * Botão "Link para o grupo": QR Code do modo acompanhar (somente leitura). A chave vem do
 * servidor, na visão do apresentador, e só permite ver as informações de apoio; não controla.
 */
export function FollowPairing({ links, followKey, className = "" }: { links: Links; followKey: string | null; className?: string }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  if (!links.follow || !followKey) return null;
  const url = `${links.follow}#k=${encodeURIComponent(followKey)}`;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };
  return (
    <>
      <button
        onClick={() => {
          setCopied(false);
          setOpen(true);
        }}
        className={`rounded-lg border border-line-3 bg-transparent px-3 py-2 text-[13px] font-medium text-ink-2 hover:border-info ${className}`}
      >
        👥 Link para o grupo
      </button>
      {open && (
        <div role="dialog" aria-modal="true" aria-label="Link para o grupo" className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(7,12,23,.82)] p-4" onClick={() => setOpen(false)}>
          <div className="flex w-[min(420px,100%)] flex-col items-center gap-4 rounded-2xl border border-line bg-panel p-6 text-center" onClick={(e) => e.stopPropagation()}>
            <h2 className="disp m-0 text-xl font-bold">Link para o grupo</h2>
            <p className="m-0 text-sm leading-relaxed text-ink-2">
              Quem ler este QR Code acompanha a apresentação no celular, com o resumo, as perguntas com respostas e o roteiro, <b className="text-ink">sem poder avançar nada</b>.
            </p>
            <JoinQr url={url} loopback={!!links.pub?.loopback} size={240} label="QR Code do modo acompanhar" />
            <button onClick={() => void copy()} className="min-h-[44px] rounded-lg border border-line-3 bg-transparent px-4 text-sm font-semibold text-ink">
              {copied ? "Link copiado ✓" : "Copiar link para enviar ao grupo"}
            </button>
            <p className="m-0 rounded-lg border border-[#92400E] bg-[rgba(245,158,11,.1)] px-3 py-2 text-xs leading-normal text-[#FCD34D]">
              O link mostra as respostas esperadas: envie só para o seu grupo e não projete.
            </p>
            <button onClick={() => setOpen(false)} className="min-h-[44px] rounded-lg border border-line-3 bg-transparent px-5 text-sm font-semibold text-ink">
              Fechar
            </button>
          </div>
        </div>
      )}
    </>
  );
}
