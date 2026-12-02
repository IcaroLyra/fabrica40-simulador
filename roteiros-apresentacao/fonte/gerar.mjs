import { writeFileSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { PESSOAS, DONO, MAPA, SLIDES, BASICO, SIMULACAO, EXEMPLOS, PERGUNTAS_GERAIS, GLOSSARIO, CHECKLIST } from "./conteudo.mjs";

const OUT = process.argv[2];
const TMP = process.argv[3];
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
mkdirSync(OUT, { recursive: true });
mkdirSync(TMP, { recursive: true });

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const ul = (items) => `<ul>${items.map((i) => `<li>${esc(i)}</li>`).join("")}</ul>`;

const CSS = `
@page { size: A4; margin: 16mm 15mm 18mm; }
* { box-sizing: border-box; }
body { font-family: "Segoe UI", Arial, sans-serif; color: #1D2632; font-size: 10.5pt; line-height: 1.45; margin: 0; }
h1, h2, h3 { margin: 0; }
.capa { background: #1D2632; color: #F1ECE1; padding: 22px 26px; border-bottom: 8px solid #F0BC00; }
.capa .tag { color: #F0BC00; font-family: Consolas, monospace; letter-spacing: .12em; font-size: 9pt; font-weight: 700; }
.capa h1 { font-size: 24pt; text-transform: uppercase; margin-top: 6px; line-height: 1.05; }
.capa .nome { font-size: 15pt; margin-top: 8px; }
.capa .meus { margin-top: 10px; font-size: 10.5pt; color: #D7DDE5; }
.capa .meus b { background: #F0BC00; color: #1D2632; padding: 1px 7px; margin-right: 4px; font-family: Consolas, monospace; }
h2.sec { font-size: 14pt; text-transform: uppercase; margin: 22px 0 8px; padding-bottom: 4px; border-bottom: 3px solid #1D2632; }
h2.sec span { background: #F0BC00; padding: 0 7px; margin-right: 8px; font-family: Consolas, monospace; }
.intro { background: #ECE8DD; padding: 10px 14px; border-left: 5px solid #F0BC00; margin-top: 12px; }
table { width: 100%; border-collapse: collapse; margin: 6px 0; font-size: 9.8pt; }
th { background: #DDD8CE; text-align: left; padding: 5px 8px; font-family: Consolas, monospace; font-size: 8.8pt; letter-spacing: .04em; }
td { padding: 5px 8px; border-top: 1px solid #C4BFB4; vertical-align: top; }
tr.meu td { background: #FBEFC2; font-weight: 600; }
.slide { border: 1.5px solid #1D2632; margin: 14px 0 0; page-break-inside: auto; }
.slide-head { background: #1D2632; color: #F1ECE1; padding: 8px 12px; display: flex; justify-content: space-between; align-items: center; }
.slide-head .n { background: #F0BC00; color: #1D2632; font-family: Consolas, monospace; font-weight: 700; padding: 1px 8px; margin-right: 10px; }
.slide-head h3 { font-size: 13pt; text-transform: uppercase; display: inline; }
.slide-head .t { font-family: Consolas, monospace; font-size: 9pt; color: #F0BC00; }
.slide-body { padding: 4px 14px 12px; }
.lbl { font-family: Consolas, monospace; font-size: 8.8pt; font-weight: 700; letter-spacing: .08em; color: #5B6470; margin: 10px 0 3px; text-transform: uppercase; }
.fala { background: #F6F3EC; border-left: 4px solid #1D2632; padding: 6px 12px; }
.fala p { margin: 5px 0; }
.pontos li { margin: 2px 0; }
ul { margin: 3px 0; padding-left: 18px; }
.qa { margin: 4px 0; }
.qa .q { font-weight: 700; }
.qa .a { margin-left: 12px; color: #39424E; }
.dica { background: #FBEFC2; padding: 6px 10px; margin-top: 8px; }
.trans { margin-top: 6px; padding: 6px 10px; border: 1.5px dashed #1D2632; }
.basico { border-left: 4px solid #F0BC00; padding: 3px 0 3px 12px; margin: 10px 0; page-break-inside: avoid; }
.basico .h { font-weight: 700; }
.basico .h .n { font-family: Consolas, monospace; background: #1D2632; color: #F0BC00; padding: 0 6px; margin-right: 6px; }
.basico .h .quem { font-weight: 400; color: #5B6470; font-size: 9pt; }
.basico p { margin: 2px 0; }
.motor { display: flex; gap: 4px; margin: 8px 0; }
.motor div { flex: 1; background: #1D2632; color: #F1ECE1; padding: 6px; font-size: 8.8pt; }
.motor div b { color: #F0BC00; display: block; font-family: Consolas, monospace; }
.pb { page-break-before: always; }
.small { font-size: 9pt; color: #5B6470; }
`;

function mapaTabela(chave) {
  const linhas = MAPA.map(([n, tit, desc, dono]) => {
    const quem = dono ? PESSOAS[dono].curto : "A combinar";
    return `<tr class="${dono === chave ? "meu" : ""}"><td>${String(n).padStart(2, "0")}</td><td>${esc(tit)}</td><td>${esc(desc)}</td><td>${esc(quem)}</td></tr>`;
  }).join("");
  return `<table><thead><tr><th>SLIDE</th><th>TÍTULO</th><th>CONTEÚDO</th><th>QUEM APRESENTA</th></tr></thead><tbody>${linhas}
  <tr class="meu"><td>—</td><td>Simulação</td><td>Turma decide em equipes na fábrica virtual (5 rodadas)</td><td>Ícaro (painel e rodada 1) · Victor (2 e 3) · Francisco (4 e 5)</td></tr></tbody></table>`;
}

function slideCompleto(n) {
  const s = SLIDES[n];
  const qa = s.perguntas.map(([q, a]) => `<div class="qa"><div class="q">P: ${esc(q)}</div><div class="a">R: ${esc(a)}</div></div>`).join("");
  return `<div class="slide">
    <div class="slide-head"><div><span class="n">SLIDE ${String(n).padStart(2, "0")}</span><h3>${esc(s.titulo)}</h3></div><span class="t">~${s.tempo}</span></div>
    <div class="slide-body">
      <div class="lbl">O que aparece na tela</div>${ul(s.naTela)}
      <div class="lbl">Sugestão de fala (use suas palavras)</div>
      <div class="fala">${s.fala.map((p) => `<p>${esc(p)}</p>`).join("")}</div>
      <div class="lbl">Não pode esquecer</div><div class="pontos">${ul(s.pontos)}</div>
      ${EXEMPLOS[n] ? `<div class="lbl">Exemplos de serviços e produtos do mercado (não estão no slide)</div>${ul(EXEMPLOS[n])}` : ""}
      <div class="lbl">Perguntas que podem fazer</div>${qa}
      <div class="dica"><b>Dica:</b> ${esc(s.dica)}</div>
      ${s.transicao ? `<div class="trans"><b>Transição:</b> ${esc(s.transicao)}</div>` : ""}
    </div>
  </div>`;
}

const minutos = (t) => (t.match(/(\d+)min/)?.[1] ?? 0) * 1 + (t.match(/min(\d+)/) ? 0.5 : 0) + (t.match(/^(\d+)s$/) ? 0.5 : 0);

const S = SIMULACAO;
const rodadasDe = (k) => S.rodadas.filter((r) => r.dono === k);
const nomesRodadas = (k) => { const ns = rodadasDe(k).map((r) => r.n); return ns.length > 1 ? `rodadas ${ns.slice(0, -1).join(", ")} e ${ns.at(-1)}` : `rodada ${ns[0]}`; };

/** Visão geral da simulação: papéis e divisão das rodadas (destaca as rodadas de `chave`). */
function simulacaoGeral(chave) {
  const div = S.rodadas.map((r) => `<tr class="${r.dono === chave ? "meu" : ""}"><td>${r.n}</td><td>${esc(r.titulo)}</td><td>${esc(PESSOAS[r.dono].curto)}</td></tr>`).join("");
  return `<div class="slide">
    <div class="slide-head"><div><span class="n">SIMULAÇÃO</span><h3>Fábrica 4.0 com a turma</h3></div><span class="t">~${esc(S.tempo)} no total</span></div>
    <div class="slide-body">
      <p>${esc(S.intro)}</p>
      <div class="lbl">Divisão das rodadas</div>
      <table><thead><tr><th style="width:12%">RODADA</th><th>PROBLEMA</th><th style="width:24%">QUEM APRESENTA</th></tr></thead><tbody>${div}</tbody></table>
      <p class="small">O Ícaro opera o painel (os botões) em todas as rodadas.</p>
      <div class="lbl">Papéis em cada rodada</div>${ul(S.papeis)}
      <div class="dica"><b>Dica:</b> não revele a resposta recomendada antes da votação. Na explicação, cite o slide (e o colega) que apresentou a tecnologia.</div>
    </div>
  </div>`;
}

/** Operação do painel: abertura, passo a passo e problemas (parte do Ícaro). */
function simulacaoPainel() {
  const prob = S.problemas.map(([a, b]) => `<tr><td><b>${esc(a)}</b></td><td>${esc(b)}</td></tr>`).join("");
  return `<div class="slide">
    <div class="slide-head"><div><span class="n">PAINEL</span><h3>Abertura e operação do painel · Ícaro</h3></div><span class="t">todas as rodadas</span></div>
    <div class="slide-body">
      <div class="lbl">Fala de abertura (use suas palavras)</div><div class="fala"><p>${esc(S.abertura)}</p></div>
      <div class="lbl">Passo a passo no painel do apresentador</div><ol>${S.passos.map((x) => `<li>${esc(x)}</li>`).join("")}</ol>
      <div class="lbl">Se algo der errado</div>
      <table><tbody>${prob}</tbody></table>
      <p class="small">Ensaio completo do painel: docs/ROTEIRO-DEMONSTRACAO.md no projeto.</p>
    </div>
  </div>`;
}

/** Cartão de uma rodada para quem a apresenta. */
function rodadaCompleta(r) {
  return `<div class="slide">
    <div class="slide-head"><div><span class="n">RODADA ${r.n}</span><h3>${esc(r.titulo)}</h3></div><span class="t">${esc(PESSOAS[r.dono].curto)}</span></div>
    <div class="slide-body">
      <div class="lbl">Quando a fábrica pausar: explique o problema (use suas palavras)</div>
      <div class="fala"><p>${esc(r.pausa)}</p></div>
      <div class="lbl">Pergunta e opções nos celulares</div>
      <p><b>${esc(r.pergunta)}</b><br>${esc(r.opcoes)}</p>
      <div class="lbl">Depois da revelação: o que comentar</div>
      <div class="fala"><p><b>Recomendada: ${esc(r.recomendada)}.</b> ${esc(r.porque)}</p></div>
      <div class="lbl">Ligar com a apresentação</div><p>${esc(r.ligar)}</p>
      <div class="dica"><b>Pergunta para a turma:</b> ${esc(r.paraTurma)}</div>
    </div>
  </div>`;
}

function basicoDe(n) {
  const b = BASICO[n];
  const dono = PESSOAS[DONO[n]].curto;
  return `<div class="basico"><div class="h"><span class="n">${String(n).padStart(2, "0")}</span>${esc(SLIDES[n].titulo)} <span class="quem">· ${esc(dono)}</span></div>
    <p><b>Ideia central:</b> ${esc(b.ideia)}</p>${ul(b.chaves)}${EXEMPLOS[n] ? `<p><b>Exemplos de mercado:</b> ${esc(EXEMPLOS[n].join(" "))}</p>` : ""}</div>`;
}

function html(chave) {
  const p = PESSOAS[chave];
  const outros = Object.keys(PESSOAS).filter((k) => k !== chave);
  const ordem = (() => {
    const meus = p.slides;
    const quem = (n) => PESSOAS[DONO[n]].curto;
    if (chave === "victor") return [
      "Depois do slide 4, passe a palavra para Ícaro pelo nome.",
      "Antes do slide 11, quem fala é Francisco: fique atento à deixa e assuma quando passarem a palavra para você.",
      "Depois do slide 14 (fontes), passe a palavra para Ícaro abrir a simulação.",
      "Simulação: depois da rodada 1 (Ícaro), você apresenta as rodadas 2 e 3; no fim da rodada 3, passe para Francisco.",
      "Nas outras rodadas, circule entre as equipes e ajude quem não conseguiu entrar ou votar.",
    ];
    const extra = chave === "icaro"
      ? ["Depois do slide 14, Victor passa a palavra para você abrir a simulação.", "Simulação: você opera o painel em todas as rodadas e apresenta a rodada 1; depois passe para Victor (rodadas 2 e 3). No fim, mostre o ranking final."]
      : ["Simulação: depois das rodadas 2 e 3 (Victor), você apresenta as rodadas 4 e 5; no fim, o Ícaro mostra o ranking final.", "Nas outras rodadas, circule entre as equipes e ajude quem não conseguiu entrar ou votar."];
    return [...meus.flatMap((n) => [
      DONO[n - 1] && DONO[n - 1] !== chave ? `Antes do slide ${n}, quem fala é ${quem(n - 1)}: fique atento à deixa e assuma quando passarem a palavra para você.` : null,
      DONO[n + 1] && DONO[n + 1] !== chave ? `Depois do slide ${n}, passe a palavra para ${quem(n + 1)} pelo nome.` : null,
    ].filter(Boolean)), ...extra];
  })();

  const secoesOutros = outros.map((k) => {
    const o = PESSOAS[k];
    return `<h3 style="margin-top:12px;font-size:12pt">${esc(o.nome)} · slides ${o.slides.join(", ")}</h3>${o.slides.map(basicoDe).join("")}`;
  }).join("");

  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Roteiro · ${esc(p.curto)}</title><style>${CSS}</style></head><body>
  <div class="capa">
    <div class="tag">SENAI · ELETROMECÂNICA · AIT-ELM-02 · ROTEIRO DE APRESENTAÇÃO</div>
    <h1>Tecnologias Habilitadoras da Indústria 4.0</h1>
    <div class="nome">${esc(p.nome)}</div>
    <div class="meus">Seus slides: ${p.slides.map((n) => `<b>${String(n).padStart(2, "0")}</b>`).join("")} · tempo estimado: cerca de ${p.slides.reduce((a, n) => a + minutos(SLIDES[n].tempo), 0).toLocaleString("pt-BR")} min + ${nomesRodadas(chave)} da simulação${chave === S.operador ? " e operação do painel" : ""}</div>
  </div>
  <div class="intro">Este roteiro tem a sua parte em detalhe (o que está na tela, uma sugestão de fala, os pontos que não podem faltar e perguntas prováveis) e também <b>o básico das partes dos colegas</b>, para que qualquer um consiga responder uma pergunta ou cobrir um slide se for preciso. A sugestão de fala é um guia: <b>não leia</b>, fale com as suas palavras.</div>

  <h2 class="sec"><span>1</span>Mapa da apresentação</h2>
  ${mapaTabela(chave)}
  <div class="lbl">Suas transições</div>${ul(ordem)}

  <h2 class="sec"><span>2</span>O fio condutor: o motor com sensor</h2>
  <p>Toda a apresentação usa o mesmo exemplo: um motor com um sensor de vibração. Ele aparece no slide 4 (visão geral), no 6 (IoT), no 7 (Big Data) e fecha no 13 (conclusão). Todos do grupo precisam saber contar esta sequência:</p>
  <div class="motor">
    <div><b>01 SENSOR MEDE</b>Mede a vibração do motor (IoT)</div>
    <div><b>02 REDE ENVIA</b>Transmite as leituras (protegida pela segurança digital)</div>
    <div><b>03 NUVEM GUARDA</b>Histórico disponível para consulta</div>
    <div><b>04 ANÁLISE ORIENTA</b>Identifica tendência de alta (Big Data)</div>
    <div><b>05 EQUIPE AGE</b>Manutenção inspeciona e planeja a intervenção</div>
  </div>

  <h2 class="sec pb"><span>3</span>Sua parte em detalhe</h2>
  ${p.slides.map(slideCompleto).join("")}
  <h2 class="sec pb"><span>3B</span>Simulação: sua parte (${nomesRodadas(chave)}${chave === S.operador ? " + painel" : ""})</h2>
  ${simulacaoGeral(chave)}
  ${chave === S.operador ? simulacaoPainel() : ""}
  ${rodadasDe(chave).map(rodadaCompleta).join("")}

  <h2 class="sec pb"><span>4</span>O básico das partes dos colegas</h2>
  <p>Você não precisa decorar, mas precisa entender a ideia central e saber responder uma pergunta simples sobre cada slide. A versão completa de cada slide dos colegas está no Anexo, no fim deste roteiro.</p>
  ${secoesOutros}
  <h3 style="margin-top:12px;font-size:12pt">Simulação: rodadas dos colegas</h3>
  ${S.rodadas.filter((r) => r.dono !== chave).map((r) => `<div class="basico"><div class="h"><span class="n">R${r.n}</span>${esc(r.titulo)} <span class="quem">· ${esc(PESSOAS[r.dono].curto)}</span></div><p><b>Recomendada:</b> ${esc(r.recomendada)}. <b>Liga com:</b> ${esc(r.ligar)}</p></div>`).join("")}

  <h2 class="sec"><span>5</span>Perguntas gerais (qualquer um pode responder)</h2>
  ${PERGUNTAS_GERAIS.map(([q, a]) => `<div class="qa"><div class="q">P: ${esc(q)}</div><div class="a">R: ${esc(a)}</div></div>`).join("")}

  <h2 class="sec"><span>6</span>Glossário rápido</h2>
  <table><thead><tr><th style="width:26%">TERMO</th><th>SIGNIFICADO</th></tr></thead><tbody>
  ${GLOSSARIO.map(([t, d]) => `<tr><td><b>${esc(t)}</b></td><td>${esc(d)}</td></tr>`).join("")}</tbody></table>

  <h2 class="sec"><span>7</span>Checklist antes de apresentar</h2>
  <ul style="list-style:'☐  '">${CHECKLIST.map((c) => `<li>${esc(c)}</li>`).join("")}</ul>
  <p class="small" style="margin-top:14px">Fontes usadas nos slides: CNI (Sondagem Especial 83, 2022), NIST, Departamento de Energia dos EUA, CISA, ISA-95, Ministério do Trabalho, IFR, e artigos de Lima e Gomes (2020) e Tessarini e Saltorato (2018). Detalhes no slide 14.</p>

  <h2 class="sec pb"><span>A</span>Anexo: partes completas dos colegas</h2>
  <p>O mesmo detalhe que cada colega tem no próprio roteiro (tela, fala sugerida, pontos-chave e perguntas). Use para cobrir um slide inteiro ou responder uma pergunta mais específica. As falas e transições estão escritas na voz de quem apresenta.</p>
  ${outros.map((k) => {
    const o = PESSOAS[k];
    return `<h3 style="margin-top:16px;font-size:12.5pt">Parte de ${esc(o.nome)} · slides ${o.slides.join(", ")}</h3>${o.slides.map(slideCompleto).join("")}${k === S.operador ? simulacaoPainel() : ""}${rodadasDe(k).map(rodadaCompleta).join("")}`;
  }).join("")}
  </body></html>`;
}

const ARQ = { victor: "Roteiro-Victor.pdf", icaro: "Roteiro-Icaro.pdf", francisco: "Roteiro-Francisco.pdf" };
for (const chave of Object.keys(PESSOAS)) {
  const htmlPath = join(TMP, `${chave}.html`);
  writeFileSync(htmlPath, html(chave), "utf8");
  const pdf = join(OUT, ARQ[chave]);
  execFileSync(EDGE, ["--headless", "--disable-gpu", "--no-pdf-header-footer", `--print-to-pdf=${pdf}`, pathToFileURL(htmlPath).href], { stdio: "ignore" });
  console.log("ok", pdf);
}
