<div align="center">

<img src="public/favicon.svg" alt="" width="80">

# Fábrica 4.0

**Simulador de decisões industriais em tempo real**

[**Abrir simulador**](https://fabrica40-simulador.ikro.workers.dev/) · [Ver slides](https://fabrica40-simulador.ikro.workers.dev/slides) · [Galeria](#galeria) · [Apresentação em PDF](public/fabrica40-slides.pdf) · [Experimentar](#como-testar) · [Cenários](#cinco-desafios) · [Guia técnico](#guia-técnico)

</div>

**Você pararia a produção a 30 minutos de concluir um lote?** Na primeira rodada, a temperatura de uma máquina CNC passa de 95 °C e a vibração aumenta. Cada equipe decide pelo celular o que fazer. O telão mostra quanto tempo a linha ficou parada e como a escolha afetou o custo e a segurança.

O projeto reúne slides sobre oito tecnologias da Indústria 4.0 e cinco simulações para discutir em sala no curso de Eletromecânica do SENAI.

**Desenvolvimento do simulador** · [Ícaro Lyra Rangel Tercio](https://github.com/IcaroLyra)  
**Apresentação e explicação do conteúdo** · Ícaro Lyra Rangel Tercio, Victor Meirison Garcia e Francisco Lopes (Grupo 2)

## Galeria

[![Página inicial do Fábrica 4.0 com a prévia da linha de produção](docs/telas/inicio.webp)](https://fabrica40-simulador.ikro.workers.dev/)

| [Slides interativos](docs/telas/slides.webp) | [Central do apresentador](docs/telas/painel.webp) |
| --- | --- |
| [![Slide sobre Internet das Coisas e sensores de vibração](docs/telas/slides.webp)](docs/telas/slides.webp) | [![Central com roteiro, equipes e controles da simulação](docs/telas/painel.webp)](docs/telas/painel.webp) |
| A aula começa com 14 slides sobre oito tecnologias da Indústria 4.0. | O apresentador acompanha os sensores e escolhe quando abrir a votação. |

<table>
<tr><th width="72%">Monitor da fábrica</th><th>Celular da equipe</th></tr>
<tr>
<td align="center"><a href="docs/telas/monitor.webp"><img src="docs/telas/monitor.webp" alt="Linha de produção, temperatura, vibração e alertas da máquina CNC"></a></td>
<td align="center"><a href="docs/telas/celular.webp"><img src="docs/telas/celular.webp" alt="Equipe Atlas votando no celular entre quatro alternativas" width="190"></a></td>
</tr>
</table>

As capturas usam dados de demonstração. O código `F4-DEMO` identifica uma sala de teste local. Para experimentar sem celulares, [abra o modo ensaio](https://fabrica40-simulador.ikro.workers.dev/ensaio).

## Como funciona

```mermaid
flowchart TD
    A["O telão mostra a linha em operação"] --> B["Um sensor atinge o limite crítico"]
    B --> C["A simulação pausa e as equipes votam"]
    C --> D["O apresentador revela as escolhas"]
    D --> E["A turma compara os resultados e o diagnóstico"]
```

### Exemplo de uma rodada

Na simulação de superaquecimento, três equipes fictícias tomaram decisões diferentes.

| Equipe | Decisão | Consequência | Pontos |
| --- | --- | --- | ---: |
| Atlas | Parar e inspecionar a CNC | A máquina voltou a operar após 40 minutos | **90** |
| Cobalto | Reduzir o ritmo | A temperatura caiu, mas a causa persistiu | **64** |
| Byte | Manter o ritmo até concluir o lote | A máquina quebrou e ficou dias parada | **18** |

Cada rodada vale até 100 pontos, distribuídos igualmente entre **produtividade, custo, qualidade e segurança**.

> Os dados e os limites de operação são fictícios. O simulador foi desenvolvido para fins educacionais.

## Como testar

### No seu computador

Com Git, Node.js e npm instalados, execute os comandos abaixo. O projeto foi testado com Node.js 26.

```bash
git clone https://github.com/IcaroLyra/fabrica40-simulador.git
cd fabrica40-simulador
npm ci
npm run dev
```

1. Abra o [modo ensaio](http://localhost:5173/ensaio) e clique em **Abrir telão**. Deixe as duas janelas lado a lado.
2. Se os slides estiverem abertos, selecione **Mostrar como jogar**. Inicie a apresentação e a simulação.
3. Clique em **Avançar ao crítico** e abra a votação.
4. Escolha uma alternativa para cada equipe ou use **Gerar votos simulados**.
5. Revele as decisões e compare as consequências antes de exibir o placar.

### Com a turma

Crie uma sala em `/sala`, abra o telão no projetor e peça às equipes que leiam o QR Code. Para conectar celulares em rede local, execute `npm run dev -- --host` e abra a central pelo IP do computador na rede. O QR Code fica oculto em `localhost`.

[Preparar a aula](docs/ROTEIRO-DEMONSTRACAO.md) · [Conduzir a apresentação](docs/APRESENTACAO-PRESENCIAL.md) · [Usar um hotspot](docs/SEM-WIFI-HOTSPOT.md)

## Cinco desafios

| Cenário | Estação | O que a turma precisa decidir |
| --- | --- | --- |
| Superaquecimento | `CNC-01` | Quando interromper a usinagem para investigar uma falha? |
| Falta de materiais | `ARM-01` | Como manter a linha abastecida com o aumento do consumo? |
| Produtos fora da especificação | `INS-01` | Como identificar a origem do defeito e rastrear as peças afetadas? |
| Peça indisponível | `CNC-02` | Como repor um componente que falta no almoxarifado? |
| Incidente de segurança digital | `SRV-01` | Como proteger os dados e a operação conectada? |

## Guia técnico

O **React** exibe a fábrica em SVG. Cada sala ao vivo tem um **Durable Object** que coordena a simulação. O servidor envia por **WebSocket** apenas os dados que cada tela pode exibir. Assim, as equipes acompanham o andamento da votação sem conhecer as escolhas das outras. No ensaio, as abas se comunicam por `BroadcastChannel`.

<details>
<summary><strong>Telas, permissões e rotas</strong></summary>

## Telas e rotas

| Rota | Tela | Público | Descrição |
| --- | --- | --- | --- |
| `/` | Página inicial | Todos | Apresentação do projeto, tecnologias e acesso rápido. |
| `/slides` | Slides teóricos | Apresentador / Público | Entrada na sala e apresentação das oito tecnologias habilitadoras da Indústria 4.0. |
| `/sala` | Criar sala | Apresentador | Inicia uma sessão em **Modo apresentação** ou **Modo ensaio**. |
| `/apresentador/:codigo` | Central do apresentador | Apresentador (privado) | Lobby com QR Code, gerenciamento de equipes, roteiro, abas de apoio e controle da rodada. |
| `/telao/:codigo` | Telão `1920×1080` | Projetor (somente leitura) | Palco principal escalável com fábrica isométrica, alertas, votações e pódio final. |
| `/monitor/:codigo` | Dashboard de monitoramento | Apresentador / Projetor | Painel de telemetria e indicadores da fábrica em modo somente leitura. |
| `/controle/:codigo` | Controle remoto | Apresentador (celular) | Pareado por QR Code para iniciar, abrir/encerrar votação, revelar e avançar etapas. |
| `/acompanhar/:codigo` | Modo acompanhar | Grupo apresentador | Exibe roteiro, perguntas e respostas esperadas no celular sem permissão de controle. |
| `/entrar` e `/entrar/:codigo` | Celular das equipes | Alunos | Entrada na sala, votação confirmada pelo servidor e feedback de pontuação/posição. |
| `/ensaio`, `/ensaio/telao`, `/ensaio/monitor` | Modo ensaio | Apresentador | Simulação 100% local no navegador com equipes fictícias e velocidade ajustável. |

</details>

<details>
<summary><strong>Operação em sala e troca de celular</strong></summary>

## Guias de uso

### 1. Modo ensaio (offline / sem servidor)

1. Acesse `/ensaio` (ou selecione **Modo ensaio** em `/sala`).
2. Clique em **Abrir telão ↗** (`/ensaio/telao`) em outra janela ou monitor para simular o projetor via `BroadcastChannel`.
3. Use os botões **A / B / C / D** das equipes simuladas (**Atlas**, **Byte** e **Cobalto**) ou **Gerar votos simulados**, controle a velocidade (`lenta`, `normal`, `rápida`, `acelerada ×3`) e use **⏩ Avançar ao crítico** para pular direto ao ponto de decisão.

### 2. Uso pelo apresentador (ao vivo)

1. Em `/sala`, escolha **Modo apresentação**, informe a turma (opcional) e clique em **Criar sala**.
2. Abra o **Telão** em outra janela, mova para o projetor (`Win + P` → *Estender*) e ative tela cheia (**F11**).
3. *(Opcional)* Leia os QR Codes da Central para abrir o **Controle remoto** (`/controle/:codigo`) no seu celular ou o modo **Acompanhar** (`/acompanhar/:codigo`) para o restante do grupo.
   Ao terminar os slides, clique em **Mostrar como jogar**. O telão explica as regras e a pontuação enquanto as equipes entram.
4. Quando as equipes entrarem, clique em **Iniciar apresentação** e siga o botão destacado como **PRÓXIMO**:
   `Iniciar` → *(pausa automática)* → `Abrir votação` → *(último voto encerra a votação)* → `Revelar decisões` → `Mostrar consequências` → `Exibir explicação` → `Mostrar placar` → `Próxima simulação`.
   Se faltar algum voto, o apresentador pode encerrar a votação manualmente.
5. Na explicação da 5ª rodada, clique em **Finalizar e ranking** para ir direto ao pódio. **Reiniciar experiência** zera os pontos mantendo as equipes conectadas.

> [!TIP]
> **Trocar o celular de uma equipe durante a apresentação:** em *Gerenciar equipes*, clique em **Trocar celular** para gerar um código único de 6 dígitos (válido por 10 minutos). No novo aparelho, a equipe escolhe *"Minha equipe já entrou em outro celular"*, informa o nome e o código — o aparelho antigo é desconectado automaticamente.

### 3. Uso pelos alunos

1. Leia o QR Code exibido no telão ou acesse `/entrar` e digite o código da sala (ex.: `F4-7K29`).
2. Informe o nome da equipe e toque em **Entrar na sala**.
3. Quando a votação abrir, escolha uma alternativa (`A`, `B`, `C` ou `D`) e confirme *(o voto não pode ser alterado após confirmação do servidor)*.
4. Após a revelação no telão, acompanhe no celular a consequência da decisão, os pontos da rodada, o acumulado e a posição no ranking. A sessão fica vinculada à **aba** do navegador para evitar conflito de identidade.

</details>

<details>
<summary><strong>Tecnologias e estrutura do projeto</strong></summary>

## Stack tecnológica

| Camada | Tecnologias |
| --- | --- |
| **Frontend** | React 19, TypeScript (estrito), Vite 8, Tailwind CSS 4, React Router 7, Lucide Icons, SVG próprio, `uqr` (QR Code) |
| **Backend & Tempo Real** | Cloudflare Workers, Durable Objects (armazenamento SQLite por sala), WebSocket Hibernation API, Alarms |
| **Validação & Segurança** | `zod` no servidor, tokens por sala armazenados como hash SHA-256, verificação de origem |
| **Testes & Build** | Vitest (unitários + E2E contra servidor real), `jsqr`, `@cloudflare/vite-plugin`, Wrangler 4 |

---

## Estrutura de pastas

```text
fabrica40/
├─ shared/                       # Lógica pura compartilhada entre Worker, navegador e testes
│  ├─ content/
│  │  ├─ scenarios.json          # Dados dos 5 cenários, alternativas (A-D) e pontuação
│  │  └─ home-techs.json         # Tecnologias exibidas na página inicial
│  ├─ scenarios.ts               # Tipagem e carregamento dos cenários
│  ├─ slides.ts                  # Metadados dos 14 slides teóricos
│  ├─ engine.ts                  # Motor de simulação determinístico (sensores e estados)
│  ├─ room.ts                    # Máquina de estados da sala (fonte de verdade)
│  ├─ views.ts                   # Projeções por papel (sigilo de votos e tokens)
│  ├─ protocol.ts                # Contrato WebSocket validado com zod
│  ├─ codes.ts                   # Normalização de código de sala e versão de protocolo
│  ├─ build.ts                   # Metadados de versão e commit embutidos no build
│  └─ types.ts
├─ server/                       # Cloudflare Worker + Durable Object
│  ├─ index.ts                   # Rotas HTTP (/api/rooms, /api/version, /api/health) e upgrade WS
│  ├─ room-do.ts                 # Durable Object da sala (WebSockets, alarmes e SQLite)
│  ├─ origin.ts                  # Verificação de origem na criação de salas
│  └─ crypto.ts                  # Geração de códigos, tokens e hashes SHA-256
├─ src/                          # Aplicação React (rotas carregadas sob demanda)
│  ├─ App.tsx                    # Definição das rotas
│  ├─ components/                # FactoryScene, SlideView, Confetti, componentes de UI
│  ├─ lib/                       # Conexão WS, controladores (live/ensaio), relógio e identidade
│  └─ pages/                     # Home, Slides, CreateRoom, Presenter, Screen, Monitor, Remote, Team
├─ tests/
│  ├─ unit/                      # Testes unitários do motor, sala, views, QR Code e segurança
│  └─ e2e/                       # Testes ponta a ponta via WebSocket contra servidor real
├─ docs/                         # Roteiros de demonstração e apresentação presencial
├─ public/                       # Assets estáticos (favicon.svg)
├─ .github/workflows/ci.yml      # Pipeline de verificação no GitHub Actions
├─ wrangler.jsonc                # Configuração do Worker e Durable Object (SQLite)
└─ vite.config.ts
```

</details>

<details>
<summary><strong>Ambiente local e rede Wi-Fi</strong></summary>

## Execução local

### Pré-requisitos

- **Node.js 20+** (testado com Node 26) e **npm**
- **Conta Cloudflare** *(gratuita, necessária apenas para publicação com `wrangler deploy`)*

### Instalação

```bash
npm install
```

> [!NOTE]
> Se o npm solicitar aprovação de scripts de instalação para o runtime local dos Workers e empacotador (`workerd` e `esbuild`), aprove-os (ex.: `npm install-scripts approve workerd`).

### Subindo o ambiente de desenvolvimento

```bash
npm run dev
```

Acesse **`http://localhost:5173`**. O mesmo comando sobe o frontend em React **e** o Cloudflare Worker / Durable Object localmente (via Miniflare/`workerd`), com WebSockets e alarmes reais.

#### Testando com celulares na mesma rede Wi-Fi

```bash
npm run dev -- --host
```

Em seguida, abra pelo IP da máquina na rede local (ex.: `http://192.168.0.10:5173`).

> [!IMPORTANT]
> O link de entrada e o QR Code usam `PUBLIC_APP_URL` ou a origem em que a Central foi aberta. Se o painel estiver aberto em `localhost` ou endereço de loopback, a interface avisa e **omite o QR Code** automaticamente, pois celulares na rede não conseguem acessar `localhost`.

</details>

<details>
<summary><strong>Testes automatizados e integração contínua</strong></summary>

## Testes e CI

### Comandos disponíveis

```bash
npm test              # Testes unitários (Vitest)
npm run typecheck     # Verificação estrita de TypeScript
npm run build         # Build de produção (Worker + cliente)
```

### Testes ponta a ponta (E2E) contra o servidor real

```bash
# Terminal 1 — sobe o servidor local (Vite + workerd)
npm run dev

# Terminal 2 — executa a suíte E2E via WebSocket
npm run test:e2e
```

Para validar outro ambiente publicado ou de homologação:

```bash
E2E_BASE_URL=https://seu-ambiente-de-teste npm run test:e2e
```

<details>
<summary><strong>Ver cobertura detalhada dos testes unitários, E2E e CI</strong></summary>

- **Testes unitários (`tests/unit/`):** evolução determinística do motor, coerência dos indicadores, alerta preventivo, pausa automática, congelamento durante pausa, pausa/retomada manual, consequências, reprodutibilidade, cálculo de pontuação, ranking com empates, rejeição de votos inválidos/duplicados/atrasados, sigilo nas projeções por papel, reconexão controlada, origem pública e decodificação real de QR Code (`public-url`), identidade por aba (`team-identity`), mensagens fora de contexto seguro (`insecure-context`), rodapé da votação no telão sem expor escolhas (`screen-voting`), slides (`slides`) e versão embutida (`build-info`).
- **Testes E2E (`tests/e2e/`):**
  - `fullflow.test.ts`: cria uma sala real, conecta **1 apresentador, 1 telão e 3 equipes** via WebSocket, percorre as **5 rodadas** completas (com pausa automática acionada pelo alarme do servidor), verifica sigilo antes da revelação, rejeita comandos não autorizados e testa reconexão e reinício da experiência.
  - `identity-security.test.ts`: cobre recarregamento de equipe durante votação, recuperação por código de 6 dígitos, tokens inválidos ou de outra equipe, proteção contra força bruta, comandos indevidos do telão/equipes e vazamento de segredos nas views.
- **CI (`.github/workflows/ci.yml`):** em todo `push` para `main` e `pull_request`, executa `typecheck`, testes unitários, `build` (validando o SHA curto embutido no Worker e no bundle do cliente) e os testes E2E contra o servidor local.
- **Versão publicada:** exibida no rodapé da página inicial (`v1.0.0 · <commit>`) e exposta em `GET /api/version` (`{"version","commit","builtAt"}`).

</details>

</details>

<details>
<summary><strong>Implantação na Cloudflare e variáveis de ambiente</strong></summary>

## Implantação na Cloudflare

> [!NOTE]
> O workflow de CI apenas verifica o código; a publicação é manual (via Wrangler) ou pela integração Git do Cloudflare Workers Builds.

```bash
npx wrangler login      # autentica na conta Cloudflare (uma única vez)
npm run deploy          # gera o build e publica Worker + Durable Object
```

Para validar o empacotamento antes de publicar:

```bash
npm run build && npx wrangler deploy --dry-run
```

O `wrangler.jsonc` provisiona o Worker `fabrica40-simulador` com os assets estáticos e a classe `RoomDurableObject` (migração `v1` com SQLite). O endereço publicado segue o padrão `https://fabrica40-simulador.<sua-conta>.workers.dev`. Salas inativas por **48 horas** são limpas automaticamente pelo alarme do Durable Object.

---

## Variáveis de ambiente

| Variável | Onde configurar | Finalidade |
| --- | --- | --- |
| `PUBLIC_APP_URL` | `.env.local` (build Vite) ou `vars` no `wrangler.jsonc` | Origem pública usada nos links e QR Codes enviados às equipes (ex.: `http://192.168.0.10:5173`). Consulte `.env.example`. |
| `E2E_BASE_URL` | Terminal | Aponta `npm run test:e2e` para outra URL de teste. |

> [!WARNING]
> Nenhuma variável é obrigatória. Nunca coloque segredos em variáveis `PUBLIC_*`, pois elas são embutidas no código enviado ao navegador. Tokens de apresentador, controle remoto e equipes são gerados exclusivamente no servidor e persistidos como hash SHA-256 no Durable Object.

</details>

<details>
<summary><strong>Arquitetura e limitações conhecidas</strong></summary>

## Arquitetura

```mermaid
flowchart TB
    subgraph Clientes["Dispositivos Conectados"]
        T["Telão 1920×1080<br/>(/telao/:codigo)"]
        P["Central do Apresentador<br/>(/apresentador/:codigo)"]
        R["Controle Remoto<br/>(/controle/:codigo)"]
        C["Celulares das Equipes<br/>(/entrar/:codigo)"]
    end

    subgraph Shared["shared/ (Lógica Compartilhada)"]
        E["engine.ts<br/>Motor determinístico"]
        M["room.ts & views.ts<br/>Estados e projeções"]
    end

    subgraph CF["Cloudflare Workers"]
        W["server/index.ts<br/>HTTP + Upgrade WebSocket"]
        DO["RoomDurableObject<br/>SQLite + Alarms + zod"]
    end

    Clientes <-->|"WebSocket / JSON"| W
    W <--> DO
    Clientes -.->|"Cálculo local de sensores"| E
    DO -.->|"Valida transições e sigilo"| M
```

<details>
<summary><strong>Decisões de arquitetura, melhorias pós-protótipo e limitações conhecidas</strong></summary>

### Decisões de arquitetura

- **Servidor como fonte de verdade:** `shared/room.ts` valida todas as transições; o `RoomDurableObject` persiste o estado completo no SQLite (`ctx.storage`) a cada mudança e sobrevive a hibernações e reinícios.
- **Pausa automática no servidor:** o relógio `{t0, startedAt, tickMs}` agenda alarmes no Durable Object para o alerta preventivo e para o limite crítico, garantindo a pausa mesmo se o apresentador desconectar.
- **Sem streaming contínuo de sensores:** o servidor transmite apenas estado e timestamps; cada cliente calcula os indicadores com o mesmo motor determinístico (`shared/engine.ts`), garantindo consistência entre telão, painel e celulares.
- **Proteções:** payloads validados com `zod` e limite de tamanho, controle de taxa por conexão, `expectPhase` nos comandos (evita pular etapas com clique duplo), votos idempotentes e verificação de origem na criação de salas.
- **Fábrica coletiva no telão:** cada equipe tem consequências, histórico e pontuação individuais no servidor; o telão demonstra a decisão mais votada pela turma (informando quando há empate ou ausência de votos).

### Correções em relação ao protótipo

- Afastamento automático de etiquetas de máquinas sobrepostas (como `CNC-01` e `CNC-02`) e ampliação do SVG para evitar cortes.
- Sobreposições de alerta e votação no telão posicionadas no lado oposto à máquina afetada.
- Tipografia ampliada no palco `1920×1080`, botão **PRÓXIMO** destacado na barra do apresentador e revelações com suspense (contagem 3-2-1, cartas viradas uma a uma, placar ascendente e confete no campeão — respeitando *movimento reduzido* do sistema).
- Substituição de leituras demonstrativas fixas por valores calculados dinamicamente pelo motor.

### Limitações conhecidas

- Não há suíte automatizada de interface com Playwright; o fluxo completo é coberto por testes E2E via WebSocket e a UI foi verificada manualmente em `1920×1080`, `768×1024` e `375×812`.
- Testes em ambiente real (Wi-Fi local, projetor e celulares físicos) devem ser executados antes da apresentação conforme [`docs/APRESENTACAO-PRESENCIAL.md`](docs/APRESENTACAO-PRESENCIAL.md).
- A credencial do apresentador fica salva no navegador que criou a sala (em outro computador, crie uma nova sala ou pareie o controle remoto via QR Code).
- Não há rate limiting por IP na rota `POST /api/rooms` (apenas verificação de origem); para exposição pública ampla, recomenda-se configurar o Rate Limiting da Cloudflare.
- Anotações privadas do apresentador são armazenadas apenas localmente no navegador.

</details>

</details>

