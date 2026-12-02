# HANDOFF — Fábrica 4.0 · Simulador Industrial Interativo

Arquivo de continuidade do projeto, independente de qualquer ferramenta de IA. Leia antes de começar e
atualize a cada etapa relevante.

## Objetivo

Apresentação do grupo (Ícaro Lyra Rangel Tercio, Victor Meirison Garcia e Francisco Lopes) sobre
**Tecnologias Habilitadoras da Indústria 4.0** (SENAI · Eletromecânica · AIT-ELM-02, professor Anderson
de Candido Vieira). Tem duas partes: 14 slides teóricos no telão e uma simulação multiplayer em que as
equipes da turma votam pelo celular em 5 cenários de uma fábrica virtual.

## Stack

- Frontend: React 19, TypeScript, Vite, Tailwind CSS 4, React Router.
- Backend: Cloudflare Workers + Durable Objects (salas, WebSocket, alarmes do servidor).
- Testes: Vitest (unitários e E2E).
- Validação: zod. QR Code: uqr.

## Estado atual

- Simulador e slides funcionando (detalhes no `README.md`).
- Roteiros de apresentação por integrante prontos em `roteiros-apresentacao/` (PDFs e fonte).
- O ensaio presencial com Wi-Fi real, três celulares e projetor **ainda não foi feito**: checklist na
  seção 11 de `docs/APRESENTACAO-PRESENCIAL.md`.

## Funcionalidades implementadas

- 14 slides (`shared/slides.ts`, `src/components/SlideView.tsx`) com navegação por setas e mouse.
- Sala com QR Code, telão, painel privado do apresentador, controle remoto e celulares das equipes.
- 5 cenários (`shared/content/scenarios.json`): superaquecimento da CNC-01, falta de materiais, produtos
  defeituosos, peça de reposição indisponível e incidente de segurança digital.
- Votação secreta, revelação, consequências, explicação, placar e ranking final.
- Modo ensaio (`/ensaio`) com equipes simuladas, sem servidor.

## Tarefas

- **Concluídas:** simulador, slides, referências (artigos e CNI), ajustes de tipografia, roteiros de
  apresentação por integrante.
- **Em andamento:** nenhuma.
- **Pendentes:** ensaio presencial completo; ensaio do grupo com os roteiros (tempo e transições).

## Divisão da apresentação (usada nos roteiros)

- Victor: slides 2 (capa), 3, 4, 11, 12, 13 e 14 (fontes).
- Ícaro: slides 5, 6 e 7; prepara a sala (slide 1, QR Code) e opera o painel durante a simulação.
- Francisco: slides 8, 9 e 10.
- Simulação, por tecnologia: rodada 1 Ícaro; rodadas 2 e 3 Victor; rodadas 4 e 5 Francisco.

## Decisões técnicas

- Roteiros gerados a partir de dados (`roteiros-apresentacao/fonte/conteudo.mjs`) e impressos em PDF
  pelo Microsoft Edge headless (`gerar.mjs`), para regenerar os três de forma consistente quando o
  conteúdo mudar. O conteúdo segue o texto dos slides e dos cenários do próprio projeto.
- Exemplos de serviços e produtos de mercado (slides 5 a 12) ficam em `EXEMPLOS`, em `conteudo.mjs`; vêm
  de conhecimento geral, não dos slides, e o roteiro avisa isso.
- Cada roteiro traz a parte do integrante em detalhe, o básico das partes dos colegas e um anexo com a
  parte completa deles, para que qualquer um consiga cobrir outro integrante.
- A pasta `roteiros-apresentacao/html/` é intermediária e não vai para o Git.

## Arquivos relevantes

- `shared/slides.ts`, `src/components/SlideView.tsx`: conteúdo dos slides.
- `shared/content/scenarios.json`: cenários da simulação.
- `docs/APRESENTACAO-PRESENCIAL.md`, `docs/ROTEIRO-DEMONSTRACAO.md`, `docs/SEM-WIFI-HOTSPOT.md`: operação em sala.
- `roteiros-apresentacao/`: roteiros em PDF, fonte e instruções (`PROGRESSO.md`).

## Bugs e problemas conhecidos

- Nenhum bug conhecido no código.
- Os PDFs não tiveram as quebras de página conferidas visualmente (apenas o HTML de origem).
- Uma cópia dos PDFs está numa pasta do Google Drive do Ícaro; ela não se atualiza sozinha quando os
  PDFs são regenerados.

## Testes

- Comandos: `npm test` (unitários), `npm run test:e2e`, `npm run typecheck`.
- A tarefa dos roteiros não alterou código do simulador; os testes não foram rodados nela.

## Próximos passos (por prioridade)

1. Fazer o ensaio presencial (Wi-Fi, três celulares, projetor) e marcar o checklist.
2. Ensaiar a apresentação completa com os roteiros, cronometrando slides e simulação.
3. Se algum texto dos slides ou cenários mudar, atualizar `conteudo.mjs` e regenerar os PDFs.

## Git

- Branch principal: `main`.
- PR da tarefa dos roteiros: ver a lista de PRs do repositório (IcaroLyra/fabrica40-simulador).
- Para o estado exato, consulte `git log` e `git status`.
