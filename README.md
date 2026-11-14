# Fábrica 4.0 — Simulador Industrial Interativo

Simulador multiplayer para a apresentação do **Grupo 2 · Tecnologias Habilitadoras da Indústria 4.0**.
Uma fábrica inteligente funciona sozinha no telão, um problema surge aos poucos, a simulação **pausa
automaticamente** no limite crítico, o apresentador explica, **as equipes votam pelo celular** e cada
decisão produz consequências visíveis e pontuação.

> **Todos os números industriais são fictícios**, criados para fins didáticos. Não representam limites
> reais de equipamentos nem dados de empresas. A comunicação multiplayer, as votações, a sincronização
> e o controle da apresentação funcionam de verdade.

---

## Sumário

1. [Telas](#telas)
2. [Stack](#stack)
3. [Estrutura de pastas](#estrutura-de-pastas)
4. [Pré-requisitos e instalação](#pré-requisitos-e-instalação)
5. [Execução local](#execução-local)
6. [Testes](#testes)
7. [Modo ensaio](#modo-ensaio)
8. [Uso pelo apresentador](#uso-pelo-apresentador)
9. [Uso pelos alunos](#uso-pelos-alunos)
10. [Implantação na Cloudflare](#implantação-na-cloudflare)
11. [Variáveis de ambiente](#variáveis-de-ambiente)
12. [Decisões de arquitetura](#decisões-de-arquitetura)
13. [Limitações conhecidas](#limitações-conhecidas)

Roteiro para conferir tudo antes da apresentação: [`docs/ROTEIRO-DEMONSTRACAO.md`](docs/ROTEIRO-DEMONSTRACAO.md).
**Uso em sala (celulares, projetor, rede, recuperação):** [`docs/APRESENTACAO-PRESENCIAL.md`](docs/APRESENTACAO-PRESENCIAL.md).

---

## Telas

| Rota | Tela | Quem usa |
| --- | --- | --- |
| `/` | Página inicial | todos |
| `/sala` | Criar sala (modo apresentação ou ensaio) | apresentador |
| `/apresentador/:código` | Sala (QR Code, equipes) e **Central do apresentador** (privada) | apresentador |
| `/telao/:código` | **Telão** 1920×1080, somente leitura | projetor |
| `/monitor/:código` | Monitoramento da fábrica (dashboard), somente leitura | apresentador / projetor |
| `/controle/:código` | **Controle remoto** no celular: iniciar, votação, revelar e avançar, sem a fábrica. Pareado pelo QR Code de "Controlar pelo celular" na Central (só no modo apresentação) | apresentador |
| `/entrar` e `/entrar/:código` | **Celular das equipes** | alunos |
| `/ensaio`, `/ensaio/telao`, `/ensaio/monitor` | Modo ensaio (motor local, equipes simuladas) | apresentador |

## Stack

- **Frontend:** React 19, TypeScript (estrito), Vite 8, Tailwind CSS 4, React Router 7.
  Gráficos e fábrica isométrica em **SVG próprio** (fiel ao protótipo; Recharts e Three.js não foram necessários).
  Animações com CSS e `requestAnimationFrame`. QR Code real com `uqr`.
- **Backend:** Cloudflare Workers + **Durable Objects** (um por sala, armazenamento SQLite) +
  **WebSocket Hibernation API** + **Alarms** para a pausa automática.
- **Validação:** `zod` (somente no servidor).
- **Testes:** Vitest (unitários e ponta a ponta contra o servidor real).
- **Hospedagem:** Workers com Static Assets e o plugin `@cloudflare/vite-plugin` (um único projeto full-stack).

## Estrutura de pastas

```
fabrica40/
├─ shared/                 # código puro usado por servidor, navegador e testes
│  ├─ scenarios.ts         # os 5 cenários: conteúdo educativo, alternativas, pontuação (dados estruturados)
│  ├─ engine.ts            # motor de simulação determinístico (indicadores, estados das máquinas)
│  ├─ room.ts              # máquina de estados da sala (fases, votos, ranking) — fonte de verdade
│  ├─ views.ts             # projeções por papel (apresentador, telão, equipe) — sigilo dos votos
│  ├─ protocol.ts          # mensagens WebSocket validadas com zod
│  ├─ codes.ts             # constantes leves do cliente (código da sala, versão do protocolo)
│  └─ types.ts
├─ server/
│  ├─ index.ts             # Worker: POST /api/rooms, GET /api/rooms/:código, WS /api/rooms/:código/ws
│  ├─ room-do.ts           # Durable Object da sala (WebSockets, alarmes, persistência, limites)
│  └─ crypto.ts            # tokens, hashes SHA-256, códigos
├─ src/
│  ├─ App.tsx              # rotas (carregadas sob demanda)
│  ├─ components/          # FactoryScene (gêmeo digital isométrico), gráficos, QR Code, UI
│  ├─ lib/                 # conexão WebSocket, controladores (real/ensaio), relógio da simulação
│  └─ pages/               # Home, CreateRoom, Presenter, Screen (telão), Monitor, Team (celular)
├─ tests/
│  ├─ unit/                # motor e máquina de estados
│  └─ e2e/                 # apresentação completa via WebSocket no servidor local
├─ docs/ROTEIRO-DEMONSTRACAO.md
├─ wrangler.jsonc
└─ vite.config.ts
```

## Pré-requisitos e instalação

- Node.js 20 ou superior (testado com Node 26) e npm.
- Conta Cloudflare (gratuita) apenas para publicar.

```bash
npm install
```

Se o npm pedir aprovação de scripts de instalação, aprove `workerd` e `esbuild` (são o runtime local
dos Workers e o empacotador), por exemplo com `npm install-scripts approve workerd`.

## Execução local

```bash
npm run dev
```

Abre em `http://localhost:5173`. O mesmo comando roda o React **e** o Worker/Durable Object localmente
(via Miniflare/workerd), com WebSockets e alarmes reais. Para testar com celulares na mesma rede Wi-Fi:

```bash
npm run dev -- --host
```

e acesse pelo IP do computador (ex.: `http://192.168.0.10:5173`). O link e o QR Code usam a origem
pública configurada (`PUBLIC_APP_URL`) ou, sem ela, o endereço em que o painel foi aberto. Se esse
endereço for `localhost`/loopback, o painel e o telão avisam e **não exibem o QR Code** (celulares não
o alcançam). Detalhes em [`docs/APRESENTACAO-PRESENCIAL.md`](docs/APRESENTACAO-PRESENCIAL.md).

## Testes

```bash
npm test
```

Testes unitários (Vitest): evolução determinística, coerência dos indicadores, alerta preventivo,
pausa automática, congelamento durante a pausa, pausa/retomada manual, consequências, reprodutibilidade,
pontuação, ranking com empate, votos inválidos/duplicados/atrasados, sigilo dos votos nas projeções,
reconexão controlada e uma apresentação completa de 5 rodadas. Regressões da auditoria:
origem pública e decodificação real do QR Code (`public-url`), identidade da equipe por aba
(`team-identity`), mensagens de espera (`team-messages`), revelação do ranking sem valores intermediários
(`ranking-reveal`), regra da fábrica principal e temas da atividade (`collective-rule`), identificador de
mensagens fora de contexto seguro (`insecure-context`), rodapé da votação no telão renderizado por fase
sem expor escolhas antes da revelação (`screen-voting`, FINAL-001) e identificação da versão (`build-info`).

```bash
# em um terminal
npm run dev
# em outro terminal
npm run test:e2e
```

Ponta a ponta (servidor real): cria uma sala, conecta **1 apresentador, 1 telão e 3 equipes** via
WebSocket, executa as **5 rodadas** (com pausa automática decidida pelo alarme do servidor), verifica que
nenhuma escolha aparece antes da revelação, rejeita comandos não autorizados, votos fora de hora e
mensagens malformadas, testa reconexão com token e o reinício da experiência. `identity-security`
cobre recarregar cada equipe durante a votação, recuperação oficial por código, tokens inválidos ou de
outra equipe, força bruta no código de reconexão, comandos vindos do telão/equipes/conexões sem
identificação, credencial de outra sala, recarregar painel e telão e vazamento de segredos nas visões.
Para rodar contra outro ambiente de teste: `E2E_BASE_URL=https://seu-ambiente-de-teste npm run test:e2e`.

```bash
npm run typecheck   # TypeScript estrito
npm run build       # build de produção
```

**CI (GitHub Actions, `.github/workflows/ci.yml`):** em todo pull request e push no `main` roda
TypeScript, testes unitários, build (conferindo o commit embutido) e os testes de ponta a ponta contra o
servidor local. O workflow só verifica; a implantação continua pela integração Git da Cloudflare.

**Versão publicada:** rodapé da página inicial (`v1.0.0 · <commit>`) e `GET /api/version`
(`{"version","commit","builtAt"}`), com o SHA curto de `WORKERS_CI_COMMIT_SHA` (Cloudflare Workers
Builds), `GITHUB_SHA` ou do `git` local.

## Modo ensaio

Abra `/ensaio` (ou “Modo ensaio” em `/sala`). Funciona **sem internet e sem servidor**: a mesma máquina de
estados e as mesmas definições de cenário rodam no navegador, com as equipes fictícias Atlas, Byte e
Cobalto. Nada é enviado ao servidor, então não afeta salas reais.

- Botões de voto A/B/C por equipe simulada e “Gerar votos simulados”.
- “⏩ Avançar ao crítico” e velocidade (lenta, normal, rápida, acelerada ×3).
- “Abrir telão ↗” abre `/ensaio/telao`, espelhado em tempo real
  (BroadcastChannel) — use em outra janela/monitor para ensaiar com o projetor.
- Reiniciar cenário, trocar de cenário e reiniciar a experiência a qualquer momento.

## Uso pelo apresentador

1. Acesse `/sala`, escolha **Modo apresentação**, informe a turma (opcional) e clique em **Criar sala**.
   O navegador guarda uma **credencial privada** da sala (não compartilhe esta janela).
2. Na tela da sala aparecem o **código** (ex.: `F4-7K29`) e o **QR Code**. Clique em
   **Abrir o telão em outra janela**, arraste para o projetor (Win + P → Estender) e pressione **F11**.
3. Quando as equipes aparecerem, clique em **Iniciar apresentação**.
4. Em cada simulação, siga o botão destacado como **PRÓXIMO** na barra inferior:
   Iniciar → (pausa automática) → Abrir votação → Encerrar votação → Revelar decisões →
   Mostrar consequências → Exibir explicação (a fábrica se recupera) → Mostrar placar → Próxima simulação.
5. As abas **Visão geral, Explicação do problema, Tecnologias, Análise das alternativas, Roteiro e
   Resultados** trazem todo o conteúdo para explicar sem abrir arquivos externos. As escolhas das
   equipes ficam ocultas até você encerrar a votação; o telão só mostra depois de **Revelar decisões**.
6. Após a quinta rodada, **Finalizar e ranking** exibe o ranking final no telão.
   **Reiniciar experiência** zera a pontuação mantendo as equipes conectadas.

**Trocar o celular de uma equipe:** em “Gerenciar equipes”, clique em **Trocar celular**. Um código de
6 dígitos (válido por 10 minutos, uso único) aparece só no painel. No celular novo, a equipe escolhe
“Minha equipe já entrou em outro celular”, informa o nome e o código. O celular antigo perde o acesso.

## Uso pelos alunos

1. Leia o QR Code do telão ou acesse `/entrar` e digite o código da sala.
2. Informe o nome da equipe e toque em **Entrar na sala**.
3. Acompanhe a fábrica no telão. Quando a votação abrir, escolha uma alternativa e **confirme**
   (o voto não pode ser alterado). O celular mostra a confirmação do servidor.
4. Depois da revelação, o celular mostra a consequência da decisão, os pontos da rodada, o acumulado e a
   posição. Se a página for recarregada, a equipe continua identificada: o token fica salvo no aparelho
   e vinculado à **aba** (várias equipes podem usar abas do mesmo navegador sem trocar de identidade).
   Uma aba nova pede confirmação (“Continuar como …”) em vez de escolher sozinha.

## Implantação na Cloudflare

> Não publicado automaticamente. Execute apenas quando quiser colocar no ar.

```bash
npx wrangler login      # uma vez
npm run deploy          # build + wrangler deploy
```

O Wrangler cria o Worker `fabrica40-simulador` com os arquivos estáticos e a classe de Durable Object
`RoomDurableObject` (migração `v1`, SQLite). O resultado fica em `https://fabrica40-simulador.<sua-conta>.workers.dev`.
Para validar sem publicar: `npm run build && npx wrangler deploy --dry-run`.

Plano gratuito: Workers e Durable Objects com SQLite estão disponíveis no plano Free, com limites
diários de requisições/duração. Para uma apresentação em sala (dezenas de conexões) o consumo é baixo;
salas inativas por 48 h são apagadas automaticamente pelo alarme do Durable Object.

## Variáveis de ambiente

| Variável | Onde | Uso |
| --- | --- | --- |
| `PUBLIC_APP_URL` | `.env.local` (build do Vite) e, opcionalmente, `vars` do `wrangler.jsonc` | Origem pública anunciada às equipes (link e QR Code). Só a origem, ex.: `http://192.168.0.10:5173`. Ver `.env.example`. |
| `E2E_BASE_URL` | terminal | Executar os testes de ponta a ponta contra outro ambiente de teste. |

Nenhuma é obrigatória. Variáveis `PUBLIC_*` vão para o navegador: nunca coloque segredos nelas.
Não há chaves ou segredos no frontend: os tokens do apresentador e das equipes
são gerados no servidor por sala, guardados como hash SHA-256 no Durable Object e entregues apenas ao
dispositivo correspondente.

## Decisões de arquitetura

- **Servidor como fonte de verdade.** `shared/room.ts` valida todas as transições (ex.: não é possível
  revelar antes de encerrar a votação). O Durable Object aplica a máquina de estados, persiste o estado
  completo a cada mudança (`ctx.storage`, SQLite) e o recarrega no construtor — a sala sobrevive a
  hibernação e reinícios.
- **Pausa automática no servidor.** O relógio da simulação é `{t0, startedAt, tickMs}`; o DO agenda um
  **alarme** para o alerta preventivo e outro para o limite crítico. A pausa acontece mesmo se o
  apresentador estiver desconectado. Toda mensagem também aplica transições vencidas.
- **Sem streaming de sensores.** O servidor envia apenas estado/tempos; cada cliente calcula os
  indicadores com o **mesmo motor determinístico** (`shared/engine.ts`), então telão, painel e celulares
  mostram exatamente os mesmos valores. Isso também resolve as inconsistências de valores entre telas do
  protótipo: antes/depois, alertas e consequências vêm todos do motor.
- **Projeções por papel** (`shared/views.ts`): o telão e as equipes nunca recebem escolhas antes da
  etapa de revelação; o apresentador só vê após encerrar a votação; tokens nunca saem do servidor.
- **Proteções:** mensagens validadas (zod, tamanho máximo), limite de mensagens por conexão,
  `expectPhase` nos comandos (clique duplo não pula etapas), votos idempotentes (reenvio igual é aceito,
  troca é rejeitada), verificação de origem na criação de sala.
- **Modo ensaio reutiliza a mesma máquina de estados** no navegador — mesmo comportamento, zero risco
  para salas reais.
- **Uma fábrica por equipe:** consequências, pontos e histórico são individuais (calculados no servidor).
  A fábrica principal do telão demonstra a **decisão coletiva da turma** (a mais votada); em empate ou sem
  votos, segue sem intervenção definida e o telão informa qual caso ocorreu. Cada rodada começa da
  operação normal; só a pontuação se acumula.
- **Origem pública centralizada** (`src/lib/publicUrl.ts`): todo link absoluto enviado aos participantes
  sai dali; API e WebSocket usam a mesma origem da página.
- **Pontuação:** produtividade, custo, qualidade e segurança valem até 25 pontos cada; decisões
  perigosas zeram a segurança. Equipes sem voto recebem 0. Empates dividem a posição.

### Correções em relação ao protótipo

- Etiquetas de máquinas que se sobrepunham (ex.: CNC-01 e CNC-02 “sem material”) agora são afastadas
  automaticamente; a área do SVG foi ampliada para não cortar etiquetas.
- No telão, as sobreposições de alerta/votação ficam do lado oposto à máquina afetada, que continua
  visível e destacada.
- Textos do telão aumentados para leitura à distância; palco 1920×1080 escalado para qualquer tela.
- O painel destaca a **próxima ação** com o selo “PRÓXIMO”.
- **Revelações com suspense no telão:** contagem 3‑2‑1 e cartas viradas uma a uma nas decisões (barras de
  votos só no final, letras em cor neutra para não indicar a melhor resposta); placar revelado do último
  ao primeiro com pontos subindo e pausa “E na liderança…”; ranking final com 3º, 2º, rufar de tambores e
  campeão com confete. Os celulares mostram “Olhe para o telão!” até a revelação terminar, sem spoiler.
  Com “movimento reduzido” ativado no sistema, tudo aparece direto.
- Valores demonstrativos fixos (98 °C, 7,9 mm/s, “12/11 máquinas”, temporizador fictício) foram
  substituídos por valores calculados pelo motor.

## Limitações conhecidas

- Não há testes automatizados de interface com Playwright; as telas foram verificadas no navegador
  (1920×1080, 768×1024 e 375×812) e o fluxo multiplayer completo é coberto pelos testes de ponta a ponta
  via WebSocket.
- O teste com Wi-Fi real, celulares físicos e projetor precisa ser feito no local (roteiro na seção 7 de
  `docs/APRESENTACAO-PRESENCIAL.md`).
- A credencial do apresentador fica no navegador que criou a sala; em outro computador, crie uma nova
  sala (ou use o mesmo navegador).
- Não há limite de criação de salas por IP (apenas verificação de origem). Para uso público amplo,
  considere ativar o Rate Limiting da Cloudflare na rota `POST /api/rooms`.
- As anotações privadas do apresentador ficam salvas apenas no navegador local.
