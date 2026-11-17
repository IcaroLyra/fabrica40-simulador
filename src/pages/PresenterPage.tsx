/** Central do apresentador: escolhe entre a sala de espera e a Central durante a apresentação. */
import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import type { Command } from "../../shared/room";
import type { Phase } from "../../shared/types";
import { stepPresenter } from "../lib/advance";
import { CenterMessage, ConnectionBadge, Toast } from "../components/ui";
import { useLivePresenter, useRehearsalRoom, type PresenterController } from "../lib/controller";
import { getPublicOrigin, joinUrl } from "../lib/publicUrl";
import { LAST_PRESENTER_ROOM, load, presenterKey, save } from "../lib/storage";
import type { Links } from "./presenter/common";
import { Lobby } from "./presenter/Lobby";
import { Central } from "./presenter/Central";

export function LivePresenterPage({ code }: { code: string }) {
  const hasToken = !!load(presenterKey(code));
  useEffect(() => {
    if (hasToken) save(LAST_PRESENTER_ROOM, code);
  }, [code, hasToken]);
  if (!hasToken) {
    return (
      <CenterMessage title="Acesso do apresentador não encontrado">
        <p className="m-0 text-sm leading-relaxed text-muted">
          Este navegador não guarda a credencial privada da sala <b className="mono text-ink">{code}</b>. O controle só funciona no navegador em que a sala foi
          criada. Para acompanhar sem controlar, abra o telão.
        </p>
        <div className="flex flex-wrap justify-center gap-3 text-sm">
          <Link to={`/telao/${code}`}>Abrir telão</Link>
          <Link to="/sala">Criar nova sala</Link>
        </div>
      </CenterMessage>
    );
  }
  return <LiveShell code={code} />;
}

function LiveShell({ code }: { code: string }) {
  const ctrl = useLivePresenter(code);
  if (ctrl.status === "denied")
    return (
      <CenterMessage title="Credencial inválida">
        <p className="m-0 text-sm text-muted">A credencial salva neste navegador não corresponde à sala {code}.</p>
        <Link to="/sala">Criar nova sala</Link>
      </CenterMessage>
    );
  if (ctrl.status === "not_found")
    return (
      <CenterMessage title="Sala não encontrada">
        <p className="m-0 text-sm text-muted">A sala {code} não existe ou expirou.</p>
        <Link to="/sala">Criar nova sala</Link>
      </CenterMessage>
    );
  const pub = getPublicOrigin();
  return <PresenterShell ctrl={ctrl} links={{ screen: `/telao/${code}`, join: joinUrl(pub.origin, code), remote: `${pub.origin}/controle/${encodeURIComponent(code)}`, follow: `${pub.origin}/acompanhar/${encodeURIComponent(code)}`, pub }} />;
}

export function RehearsalPresenterPage() {
  const [search] = useSearchParams();
  const startWithSlides = search.get("slides") !== "0";
  const ctrl = useRehearsalRoom(startWithSlides);
  return <PresenterShell ctrl={ctrl} links={{ screen: "/ensaio/telao", join: "", remote: "", follow: "", pub: null }} />;
}

function PresenterShell({ ctrl, links }: { ctrl: PresenterController; links: Links }) {
  const [toast, setToast] = useState<string | null>(null);
  const v = ctrl.view;
  const run = useCallback(
    async (cmd: Command, expect?: Phase) => {
      const r = await ctrl.command(cmd, expect);
      if (!r.ok && r.message) setToast(r.message);
      return r.ok;
    },
    [ctrl],
  );
  const closeToast = useCallback(() => setToast(null), []);
  // Ensaio: o telao (outra janela) repassa setas/mouse por BroadcastChannel.
  const { onStepRef, offset } = ctrl;
  useEffect(() => {
    if (!onStepRef) return;
    onStepRef.current = (dir) => v && stepPresenter(dir, v, run, offset);
    return () => {
      onStepRef.current = null;
    };
  }, [onStepRef, v, run, offset]);
  if (!v) return <CenterMessage title="Conectando à sala…">{<ConnectionBadge status={ctrl.status} />}</CenterMessage>;
  return (
    <>
      {v.phase === "LOBBY" ? <Lobby ctrl={ctrl} v={v} run={run} links={links} /> : <Central ctrl={ctrl} v={v} run={run} links={links} />}
      <Toast message={toast ?? ctrl.error} onClose={closeToast} />
    </>
  );
}
