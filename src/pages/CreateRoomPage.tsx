import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { Logo } from "../components/ui";
import { LAST_PRESENTER_ROOM, load, presenterKey, save } from "../lib/storage";

export function CreateRoomPage() {
  const nav = useNavigate();
  const [searchParams] = useSearchParams();
  const [live, setLive] = useState(true);
  const [startWithSlides, setStartWithSlides] = useState(() => searchParams.get("slides") !== "0");
  const [className, setClassName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const last = load(LAST_PRESENTER_ROOM);
  const lastValid = last && load(presenterKey(last)) ? last : null;

  async function create() {
    if (!live) {
      nav(startWithSlides ? "/ensaio" : "/ensaio?slides=0");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/rooms", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ className, mode: "live", startWithSlides }),
      });
      const data = (await res.json().catch(() => ({}))) as { code?: string; presenterToken?: string; error?: string };
      if (!res.ok || !data.code || !data.presenterToken) throw new Error(data.error ?? "Não foi possível criar a sala.");
      save(presenterKey(data.code), data.presenterToken);
      save(LAST_PRESENTER_ROOM, data.code);
      nav(`/apresentador/${data.code}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Falha de conexão. Verifique a internet e tente novamente.");
      setBusy(false);
    }
  }

  const step = (on: boolean) => ({ background: on ? "#1D4ED8" : "#0B1120", color: on ? "#fff" : "#64748B" });

  return (
    <div className="flex min-h-screen flex-col gap-4 bg-bg p-5 text-ink">
      <header className="flex min-h-16 flex-wrap items-center gap-4 rounded-xl border border-line bg-panel px-5 py-2">
        <Logo />
        <div>
          <div className="disp text-[19px] font-bold">Sala da apresentação</div>
          <div className="text-xs text-muted">Preparação antes da primeira simulação</div>
        </div>
        <div className="grow" />
        <ol className="m-0 flex list-none flex-wrap gap-2 p-0 text-[13px]" aria-label="Etapas">
          <li className="rounded-lg px-3 py-2" style={step(true)}>
            1 · Criar sala
          </li>
          <li className="rounded-lg px-3 py-2" style={step(false)}>
            2 · Equipes entram
          </li>
          <li className="rounded-lg px-3 py-2" style={step(false)}>
            3 · Iniciar rodada
          </li>
        </ol>
        <Link to="/" className="ml-3 text-[13px]">
          Sair
        </Link>
      </header>

      <div className="flex grow items-center justify-center py-6">
        <div className="pop box-border flex w-full max-w-[760px] flex-col gap-[22px] rounded-[18px] border border-line bg-panel p-6 sm:p-10">
          <h1 className="disp m-0 text-[38px] font-bold">Criar uma sala</h1>
          <p className="m-0 text-[17px] leading-[1.55] text-ink-2">
            A sala gera um código e um QR Code para as equipes entrarem pelo celular. Escolha como vai conduzir a sessão.
          </p>
          <div className="grid gap-3.5 sm:grid-cols-2" role="radiogroup" aria-label="Modo da sessão">
            <button
              role="radio"
              aria-checked={live}
              onClick={() => setLive(true)}
              className="rounded-xl border-2 px-5 py-[18px] text-left text-ink"
              style={{ background: live ? "#172554" : "#0F182B", borderColor: live ? "#3B82F6" : "#26354F" }}
            >
              <div className="text-[17px] font-bold">Modo apresentação</div>
              <div className="mt-1.5 text-sm leading-[1.45] text-muted">Uso real em sala: telão em tela estendida e equipes votando pelo celular.</div>
            </button>
            <button
              role="radio"
              aria-checked={!live}
              onClick={() => setLive(false)}
              className="rounded-xl border-2 px-5 py-[18px] text-left text-ink"
              style={{ background: !live ? "#2A1A05" : "#0F182B", borderColor: !live ? "#F59E0B" : "#26354F" }}
            >
              <div className="text-[17px] font-bold">Modo ensaio</div>
              <div className="mt-1.5 text-sm leading-[1.45] text-muted">Teste tudo sozinho: equipes e votos simulados, sem celulares e sem afetar salas reais.</div>
            </button>
          </div>
          <label className="flex cursor-pointer items-start gap-3.5 rounded-xl border border-line-3 bg-panel-2 px-4 py-3.5">
            <input
              type="checkbox"
              checked={startWithSlides}
              onChange={(e) => setStartWithSlides(e.target.checked)}
              className="mt-1 h-4 w-4 shrink-0 accent-[#3B82F6]"
            />
            <span className="flex flex-col gap-0.5">
              <span className="text-[15px] font-semibold text-ink">Começar pelos slides da apresentação (14 folhas)</span>
              <span className="text-xs leading-relaxed text-muted">
                O telão abre no Slide 1 (QR Code para as equipes entrarem) e depois segue para a capa e a teoria; depois você libera o QR Code para a parte prática com um clique.
              </span>
            </span>
          </label>
          {live && (
            <div className="flex flex-col gap-2">
              <label htmlFor="turma" className="text-[13px] text-muted">
                Nome da turma (opcional)
              </label>
              <input
                id="turma"
                value={className}
                maxLength={60}
                onChange={(e) => setClassName(e.target.value)}
                placeholder="Ex.: Técnico em Mecatrônica · Turma B"
                className="h-12 rounded-[10px] border border-line-4 bg-bg px-3.5 text-base text-ink"
              />
            </div>
          )}
          {error && (
            <div role="alert" className="rounded-lg border border-[#7F1D1D] bg-[#2A0E0E] px-3 py-2 text-sm text-[#FCA5A5]">
              {error}
            </div>
          )}
          <button onClick={create} disabled={busy} className="h-14 rounded-xl border-none bg-info text-[17px] font-bold text-white">
            {busy ? "Criando sala…" : live ? "Criar sala" : "Abrir modo ensaio"}
          </button>
          {lastValid && (
            <Link to={`/apresentador/${lastValid}`} className="self-center text-sm">
              Voltar para a sala {lastValid} (criada neste navegador)
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
