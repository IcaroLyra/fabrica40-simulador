/** Tipos e peças pequenas compartilhadas pelas telas da Central do apresentador. */
import type { ReactNode } from "react";
import type { Command } from "../../../shared/room";
import type { Phase } from "../../../shared/types";
import type { PublicOrigin } from "../../lib/publicUrl";

export interface Links {
  screen: string;
  /** URL absoluta de entrada das equipes (mesmo valor no texto e no QR Code). */
  join: string;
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
