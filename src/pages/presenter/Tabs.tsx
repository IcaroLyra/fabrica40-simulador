/** Conteúdo das abas da Central (visão geral, problema, tecnologias, alternativas, roteiro e resultados). */
import { Link } from "react-router";
import { clockLabel, metrics, metricsAfter, metricsAtPause, tickForSev } from "../../../shared/engine";
import { getScenario, optionScore } from "../../../shared/scenarios";
import type { MetricKey, Phase } from "../../../shared/types";
import type { PresenterView } from "../../../shared/views";
import { fmt, formatCost, METRIC_META, metricText, RISK_COLOR } from "../../lib/format";
import { stageInfo } from "../../lib/phases";
import { type Run, Card } from "./common";

const ORDER: Phase[] = ["READY", "RUNNING", "WARNING", "CRITICAL_PAUSED", "VOTING_OPEN", "VOTING_CLOSED", "RESULTS", "CONSEQUENCES", "EXPLANATION", "RESUMING", "SCENARIO_COMPLETED"];

const after = (p: Phase, ref: Phase) => ORDER.indexOf(p) >= ORDER.indexOf(ref);

export function TabOverview({ v, stage }: { v: PresenterView; stage: ReturnType<typeof stageInfo> }) {
  const sc = getScenario(v.scenario);
  const occurred = after(v.phase, "CRITICAL_PAUSED");
  const start = metrics(v.scenario, 0, 0);
  const pause = metricsAtPause(v.scenario);
  const lim = (k: MetricKey) => {
    if (k === sc.focus.key) return `atenção ${fmt(sc.focus.warn)}${sc.focus.unit === "%" ? "%" : " " + sc.focus.unit} · crítico ${fmt(sc.focus.limit)}${sc.focus.unit === "%" ? "%" : " " + sc.focus.unit}`;
    if (k === "eff") return "meta ≥ 88%";
    if (k === "qual") return "meta ≥ 96%";
    if (k === "vib") return "normal até 4,5 mm/s";
    if (k === "pedidos") return "normal até 10";
    if (k === "risco") return "crítico acima de 70";
    if (k === "latency") return "normal até 40 ms";
    if (k === "down") return "e aumentando";
    return "";
  };
  const tl = [sc.events[0]!, sc.events[1]!, sc.events[3]!, sc.events[4]!];
  const tlColor = ["#3B82F6", "#F59E0B", "#F59E0B", "#EF4444"];
  return (
    <div className="fade flex flex-col gap-[18px]">
      <section
        aria-label="Entenda o que aconteceu"
        className="flex flex-col gap-3 rounded-xl border-[1.5px] px-[18px] py-4"
        style={occurred ? { background: "rgba(239,68,68,.07)", borderColor: "#7F1D1D" } : { background: "#0F182B", borderColor: "#26354F" }}
      >
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-bold tracking-[.08em]" style={{ color: occurred ? "#FCA5A5" : "#93C5FD" }}>
            ENTENDA O QUE ACONTECEU
          </span>
          <span className="mono rounded-md bg-bg px-2 py-0.5 text-xs text-ink-2">{sc.area}</span>
          <div className="grow" />
          <span className="text-xs text-muted">{occurred ? "Situação ocorrida · simulação pausada · consulte antes de abrir a votação" : "Prévia · a situação ainda não ocorreu nesta simulação"}</span>
        </div>
        <p className="m-0 text-base leading-[1.55]">{sc.understand}</p>
        <div className="grid gap-2.5 md:grid-cols-3">
          {sc.alertMetrics.map((k) => (
            <div key={k} className="rounded-lg bg-bg px-3 py-2.5">
              <div className="text-xs text-muted">{METRIC_META[k].label}</div>
              <div className="mono text-[17px] font-bold">
                <span className="text-muted">{metricText(k, start[k])}</span> → <span className="text-[#F87171]">{metricText(k, pause[k])}</span>
              </div>
              <div className="text-[11px] text-muted">{lim(k)}</div>
            </div>
          ))}
        </div>
        <ol aria-label="Histórico da evolução" className="m-0 grid list-none gap-2.5 p-0 md:grid-cols-4">
          {tl.map((e, i) => (
            <li key={e[2]} className="pt-1.5 text-[13px] leading-[1.4]" style={{ borderTop: `3px solid ${tlColor[i]}` }}>
              <span className="mono text-xs text-muted">{clockLabel(tickForSev(e[0]), false)}</span>
              <br />
              {e[2]}
            </li>
          ))}
        </ol>
      </section>
      <div className="grid gap-4 md:grid-cols-2">
        <Card title="Objetivo de aprendizagem">
          <p className="m-0 text-base leading-[1.55]">{sc.objective}</p>
        </Card>
        <Card title="Resumo do problema">
          <p className="m-0 text-base leading-[1.55]">{sc.summary}</p>
        </Card>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <div>
          <div className="mb-2.5 text-xs uppercase tracking-[.06em] text-muted">Tecnologias envolvidas</div>
          <div className="flex flex-wrap gap-2">
            {sc.tech.map((t) => (
              <span key={t.name} className="rounded-lg border border-[#1E40AF] bg-[#172554] px-3 py-2 text-sm text-[#BFDBFE]">
                {t.name}
              </span>
            ))}
          </div>
        </div>
        <div>
          <div className="mb-2.5 text-xs uppercase tracking-[.06em] text-muted">Indicadores afetados · {sc.equip}</div>
          <div className="flex flex-wrap gap-2">
            {sc.affected.map((a) => (
              <span key={a} className="rounded-lg border border-line-3 bg-bg px-3 py-2 text-sm">
                {a}
              </span>
            ))}
          </div>
        </div>
        <div>
          <div className="mb-2.5 text-xs uppercase tracking-[.06em] text-muted">Estado atual da simulação</div>
          <div className="rounded-[10px] border bg-bg px-3.5 py-3" style={{ borderColor: stage.color }}>
            <div className="text-base font-bold" style={{ color: stage.color }}>
              {stage.label}
            </div>
            <div className="mt-1 text-[13px] text-muted">{stage.hint}</div>
          </div>
        </div>
      </div>
      <div>
        <div className="mb-2.5 text-xs uppercase tracking-[.06em] text-muted">Como o problema evolui na tela</div>
        <div className="grid gap-2.5 md:grid-cols-2 2xl:grid-cols-4">
          {sc.problem.signals.map((s) => (
            <div key={s} className="flex gap-2.5 rounded-[10px] border border-line-2 bg-panel-2 px-3.5 py-3">
              <span className="font-bold text-warn">▲</span>
              <span className="text-sm leading-[1.45]">{s}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function TabProblem({ v }: { v: PresenterView }) {
  const p = getScenario(v.scenario).problem;
  return (
    <div className="fade grid gap-4 md:grid-cols-2">
      <Card title="O que está acontecendo na fábrica" className="md:col-span-2">
        <p className="m-0 text-[17px] leading-[1.55]">{p.what}</p>
      </Card>
      <Card title="Como o problema surgiu">
        <p className="m-0 text-[15px] leading-[1.55]">{p.how}</p>
      </Card>
      <Card title="Como interpretar os gráficos">
        <p className="m-0 text-[15px] leading-[1.55]">{p.charts}</p>
      </Card>
      <Card title="Sinais nos indicadores" color="#FCD34D">
        <ul className="m-0 flex flex-col gap-2 pl-[18px] text-[15px] leading-[1.45]">
          {p.signals.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      </Card>
      <Card title="Possíveis causas">
        <ul className="m-0 flex flex-col gap-2 pl-[18px] text-[15px] leading-[1.45]">
          {p.causes.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      </Card>
      <div className="rounded-[10px] border border-[#7F1D1D] bg-[#1A1420] px-[18px] py-4 md:col-span-2">
        <div className="mb-2.5 text-xs font-bold uppercase tracking-[.06em] text-[#FCA5A5]">Riscos e consequências</div>
        <div className="grid gap-2.5 md:grid-cols-2 2xl:grid-cols-4">
          {p.risks.map((x) => (
            <div key={x} className="rounded-lg bg-[rgba(239,68,68,.08)] px-3 py-2.5 text-sm leading-[1.45]">
              {x}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function TabTech({ v }: { v: PresenterView }) {
  const sc = getScenario(v.scenario);
  return (
    <div className="fade flex flex-col gap-3.5">
      {sc.tech.map((t) => (
        <article key={t.name} className="grid gap-[18px] rounded-xl border border-line-2 bg-panel-2 px-5 py-[18px] lg:grid-cols-[240px_repeat(2,minmax(0,1fr))]">
          <div>
            <div className="disp text-xl font-bold text-[#BFDBFE]">{t.name}</div>
            <p className="mb-0 mt-2 text-sm leading-normal text-ink-2">
              <b>Definição:</b> {t.what}
            </p>
          </div>
          <div className="flex flex-col gap-3">
            <div>
              <div className="text-[11px] uppercase tracking-[.06em] text-muted">Como funciona</div>
              <p className="mb-0 mt-1 text-sm leading-normal">{t.how}</p>
            </div>
            <div>
              <div className="text-[11px] uppercase tracking-[.06em] text-muted">Aplicação industrial</div>
              <p className="mb-0 mt-1 text-sm leading-normal">{t.industry}</p>
            </div>
          </div>
          <div className="flex flex-col gap-3">
            <div>
              <div className="text-[11px] uppercase tracking-[.06em] text-[#FCD34D]">Relação com esta situação</div>
              <p className="mb-0 mt-1 text-sm leading-normal">{t.relation}</p>
            </div>
            <div>
              <div className="text-[11px] uppercase tracking-[.06em] text-muted">Exemplo prático</div>
              <p className="mb-0 mt-1 text-sm leading-normal">{t.example}</p>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}

export function TabOptions({ v }: { v: PresenterView }) {
  const sc = getScenario(v.scenario);
  return (
    <div className="fade flex flex-col gap-3.5">
      <div className="grid gap-3.5 lg:grid-cols-3">
        {sc.options.map((o) => {
          const rec = o.letter === sc.recommended;
          const rc = RISK_COLOR[o.risk]!;
          return (
            <article key={o.letter} className="flex flex-col gap-3 rounded-xl border-[1.5px] bg-panel-2 px-[18px] py-4" style={{ borderColor: rec ? "#166534" : "#1E2B44" }}>
              <div className="flex items-center gap-2.5">
                <span className="disp flex h-9 w-9 items-center justify-center rounded-[9px] text-lg font-bold" style={{ background: rec ? "#14532D" : "#1C2940", color: rec ? "#86EFAC" : "#CBD5E1" }}>
                  {o.letter}
                </span>
                <span className="text-xs font-bold uppercase tracking-[.06em]" style={{ color: rc }}>
                  Risco {o.risk}
                </span>
                <div className="grow" />
                {rec && <span className="rounded-md bg-[rgba(34,197,94,.15)] px-2 py-1 text-[11px] font-bold tracking-[.06em] text-[#4ADE80]">RECOMENDADA</span>}
              </div>
              <div className="text-[17px] font-bold leading-[1.3]">{o.text}</div>
              <p className="m-0 text-sm leading-normal text-ink-2">{o.consequence}</p>
              <p className="m-0 text-sm leading-normal">
                <b>{rec ? "Por que é a melhor:" : "Por que não:"}</b> {o.why}
              </p>
              <div>
                <div className="mb-1 text-[11px] uppercase tracking-[.06em] text-[#4ADE80]">Vantagens</div>
                <ul className="m-0 pl-[18px] text-[13px] leading-normal">
                  {o.pros.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              </div>
              <div>
                <div className="mb-1 text-[11px] uppercase tracking-[.06em] text-[#F87171]">Desvantagens e prejuízos</div>
                <ul className="m-0 pl-[18px] text-[13px] leading-normal">
                  {o.cons.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              </div>
              <div className="text-[12px] text-muted">
                Parada: {o.downtime} · Custo simulado: {formatCost(o.costK)}
              </div>
              <div className="mt-auto flex items-center justify-between border-t border-line-2 pt-2.5">
                <span className="text-xs text-muted">Pontuação da decisão</span>
                <span className="mono text-lg font-bold" style={{ color: rc }}>
                  {optionScore(v.scenario, o.letter)} pts
                </span>
              </div>
            </article>
          );
        })}
      </div>
      <div className="rounded-xl border border-[#166534] bg-[rgba(34,197,94,.08)] px-[18px] py-4">
        <div className="mb-1.5 text-xs font-bold uppercase tracking-[.06em] text-[#4ADE80]">Justificativa da recomendação · alternativa {sc.recommended}</div>
        <p className="m-0 text-base leading-[1.55]">{sc.recJust}</p>
      </div>
    </div>
  );
}

export function TabScript({ v }: { v: PresenterView }) {
  const s = getScenario(v.scenario).script;
  const sc = getScenario(v.scenario);
  return (
    <div className="fade grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
      <div className="flex flex-col gap-3.5">
        <Card title="1 · Fala sugerida para abrir a situação">
          <p className="disp m-0 text-[21px] font-medium leading-[1.45]">{s.intro}</p>
        </Card>
        <Card title="3 · Explicação das tecnologias">
          <p className="m-0 text-base leading-[1.55]">{s.techExplain}</p>
        </Card>
        <Card title="4 · Interpretação dos gráficos">
          <p className="m-0 text-base leading-[1.55]">{sc.problem.charts}</p>
        </Card>
        <Card title="6 · Como apresentar o resultado">
          <p className="m-0 text-base leading-[1.55]">{s.resultHow}</p>
        </Card>
        <div className="rounded-xl border border-[#1E40AF] bg-[rgba(59,130,246,.1)] px-5 py-[18px]">
          <div className="mb-2 text-xs font-bold uppercase tracking-[.06em] text-[#93C5FD]">7 · Conclusão educativa</div>
          <p className="disp m-0 text-[19px] font-medium leading-[1.45]">{s.summary}</p>
        </div>
      </div>
      <div className="flex flex-col gap-3.5">
        <Card title="2 · Perguntas para a turma (com resposta esperada)" color="#FCD34D">
          <ol className="m-0 flex flex-col gap-3 pl-5 text-base leading-[1.45]">
            {s.questions.map((q, i) => (
              <li key={q}>
                <span className="font-semibold">{q}</span>
                {s.answers[i] && (
                  <p className="m-0 mt-1 border-l-2 border-[#166534] pl-2.5 text-sm leading-normal text-ink-2">
                    <b className="text-[#4ADE80]">Resposta esperada:</b> {s.answers[i]}
                  </p>
                )}
              </li>
            ))}
          </ol>
        </Card>
        <Card title="5 · Pontos que devem ser destacados" color="#4ADE80">
          <ul className="m-0 flex flex-col gap-2.5 pl-5 text-base leading-[1.45]">
            {s.highlights.map((h) => (
              <li key={h}>{h}</li>
            ))}
          </ul>
        </Card>
        <Card title="Explicação das respostas" color="#C4B5FD">
          <ul className="m-0 flex flex-col gap-2 pl-5 text-sm leading-[1.45]">
            {sc.options.map((o) => (
              <li key={o.letter}>
                <b>{o.letter}.</b> {o.fx} <span className="text-muted">{o.why}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}

export function TabResults({ v, run, teamName }: { v: PresenterView; run: Run; teamName: Record<string, string> }) {
  const sc = getScenario(v.scenario);
  const shown = !!v.privateVotes;
  const pause = metricsAtPause(v.scenario);
  const afterM = sc.options.map((o) => metricsAfter(v.scenario, o.letter));
  const rows: { ind: string; before: string; vals: string[] }[] = [
    ...sc.outcomeMetrics.map((k) => ({
      ind: METRIC_META[k].label,
      before: metricText(k, pause[k]),
      vals: afterM.map((m) => metricText(k, m[k])),
    })),
    { ind: "Tempo de parada", before: "—", vals: sc.options.map((o) => o.downtime) },
    { ind: "Custo simulado", before: "—", vals: sc.options.map((o) => formatCost(o.costK)) },
  ];
  return (
    <div className="fade flex flex-col gap-4">
      {!shown ? (
        <div className="flex items-center gap-4 rounded-xl border border-dashed border-line-4 bg-panel-2 p-[22px]">
          <svg width="28" height="32" viewBox="0 0 12 14" aria-hidden="true" fill="none" stroke="#94A3B8" strokeWidth="1.2">
            <rect x="1" y="6" width="10" height="7" rx="1.5" />
            <path d="M3.5 6V4a2.5 2.5 0 0 1 5 0v2" />
          </svg>
          <div>
            <div className="text-[17px] font-bold">Decisões das equipes ocultas</div>
            <div className="mt-1 text-sm text-muted">
              Elas aparecem aqui quando a votação for encerrada. O telão só mostra depois que você clicar em “Revelar decisões”. Votos recebidos: {v.votedCount} de {v.teams.length}.
            </div>
          </div>
        </div>
      ) : (
        <div className="grid gap-3.5 md:grid-cols-2 2xl:grid-cols-3">
          {v.teams.map((t) => {
            const l = v.privateVotes?.[t.id];
            const o = l ? sc.options.find((x) => x.letter === l)! : null;
            const color = o ? RISK_COLOR[o.risk]! : "#64748B";
            return (
              <div key={t.id} className="flex flex-col gap-2 rounded-xl border-[1.5px] bg-panel-2 px-[18px] py-4" style={{ borderColor: color }}>
                <div className="flex items-center justify-between">
                  <span className="text-base font-bold">{teamName[t.id]}</span>
                  <span className="mono text-xl font-bold" style={{ color }}>
                    +{l ? optionScore(v.scenario, l) : 0}
                  </span>
                </div>
                <div className="text-sm">{o ? <><b>{o.letter}.</b> {o.text}</> : <i className="text-muted">Sem voto registrado nesta rodada</i>}</div>
                {o && <div className="text-[13px] leading-[1.45] text-muted">{o.consequence}</div>}
              </div>
            );
          })}
        </div>
      )}
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="overflow-x-auto rounded-xl border border-line-2 bg-panel-2 px-[18px] py-4">
          <div className="mb-2.5 text-xs font-bold uppercase tracking-[.06em] text-[#93C5FD]">Indicadores antes e depois (comparação)</div>
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="text-left text-muted">
                <th className="px-1.5 py-2 font-medium">Indicador</th>
                <th className="px-1.5 py-2 font-medium">Na pausa</th>
                {sc.options.map((o) => (
                  <th key={o.letter} className={`px-1.5 py-2 font-medium ${o.letter === sc.recommended ? "text-[#4ADE80]" : ""}`}>
                    Após {o.letter}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((b) => (
                <tr key={b.ind} className="border-t border-line-2">
                  <td className="px-1.5 py-2.5">{b.ind}</td>
                  <td className="mono px-1.5 py-2.5 text-[#F87171]">{b.before}</td>
                  {b.vals.map((val, i) => (
                    <td key={i} className="mono px-1.5 py-2.5">
                      {val}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex flex-col gap-2.5 rounded-xl border border-line-2 bg-panel-2 px-[18px] py-4">
          <div className="text-xs font-bold uppercase tracking-[.06em] text-[#93C5FD]">Pontuação por decisão</div>
          {sc.options.map((o) => (
            <div key={o.letter} className="flex items-center gap-2.5 text-[13px]">
              <span className="w-[18px] font-bold">{o.letter}</span>
              <div className="h-2.5 grow overflow-hidden rounded-md bg-bg">
                <div className="h-2.5" style={{ width: `${optionScore(v.scenario, o.letter)}%`, background: RISK_COLOR[o.risk] }} />
              </div>
              <span className="mono w-[54px] text-right">{optionScore(v.scenario, o.letter)} pts</span>
            </div>
          ))}
          <div className="text-xs leading-[1.45] text-muted">
            A decisão pode render até 25 pontos por critério. O total da rodada é a soma de produtividade, custo, qualidade e segurança. Equipe sem voto recebe 0 ponto.
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-[18px] rounded-xl border border-[#1E40AF] bg-[rgba(59,130,246,.1)] px-[18px] py-4">
        <div className="min-w-[260px] grow">
          <div className="mb-1.5 text-xs font-bold uppercase tracking-[.06em] text-[#93C5FD]">Explicação final</div>
          <p className="m-0 text-base leading-normal">{sc.final}</p>
        </div>
        <button onClick={() => run({ type: "reveal" }, "VOTING_CLOSED")} disabled={v.phase !== "VOTING_CLOSED"} className="h-12 whitespace-nowrap rounded-[10px] border-none bg-info px-[18px] text-sm font-bold text-white">
          Revelar decisões no telão
        </button>
        <button
          onClick={() => run({ type: "showExplanation" }, "CONSEQUENCES")}
          disabled={v.phase !== "CONSEQUENCES"}
          className="h-12 whitespace-nowrap rounded-[10px] border border-info bg-transparent px-[18px] text-sm font-bold text-[#BFDBFE]"
        >
          Exibir explicação no telão
        </button>
      </div>
    </div>
  );
}

export function SessionSummary({ v, run }: { v: PresenterView; run: Run }) {
  return (
    <div className="scroll flex flex-col gap-5 overflow-y-auto p-7">
      <div>
        <div className="text-sm font-bold tracking-[.12em] text-[#93C5FD]">ENCERRAMENTO · {v.history.length} DE 5 SIMULAÇÕES CONCLUÍDAS</div>
        <h1 className="disp mb-0 mt-1.5 text-[40px] font-bold">Ranking final das fábricas</h1>
        <p className="text-muted">O telão está exibindo o ranking final e o resumo educativo.</p>
      </div>
      <ol className="m-0 flex list-none flex-col gap-3 p-0">
        {v.teams.map((t) => (
          <li key={t.id} className="flex items-center gap-4 rounded-xl border border-line-3 bg-panel-2 px-5 py-4">
            <span className="disp w-14 text-3xl font-bold" style={{ color: t.pos === 1 ? "#FCD34D" : "#CBD5E1" }}>
              {t.pos}º
            </span>
            <span className="grow text-xl font-semibold">
              {t.name} {t.tied && <span className="ml-2 rounded bg-[#172554] px-2 py-0.5 text-xs text-[#BFDBFE]">empate</span>}
            </span>
            <span className="mono text-2xl font-bold">{t.total} pts</span>
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap gap-3">
        <button
          onClick={() => {
            if (confirm("Reiniciar a experiência? As equipes continuam na sala, mas toda a pontuação é zerada.")) void run({ type: "resetSession" }, "SESSION_COMPLETED");
          }}
          className="h-12 rounded-[10px] border-none bg-info px-5 text-sm font-bold text-white"
        >
          ↺ Reiniciar experiência para nova apresentação
        </button>
        <Link to="/sala" className="inline-flex h-12 items-center rounded-[10px] border border-line-4 px-5 text-sm font-semibold no-underline">
          Criar uma nova sala
        </Link>
      </div>
    </div>
  );
}
