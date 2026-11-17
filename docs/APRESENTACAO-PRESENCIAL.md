# Fábrica 4.0 — Guia da apresentação presencial

Guia prático para usar o simulador em sala: **notebook do apresentador**, **projetor só com o telão** e
**alunos pelos próprios celulares**, todos na mesma sala.

> **Status:** o fluxo foi validado em um computador (navegador, várias abas, origem de rede local e
> testes automatizados). O **ensaio com Wi-Fi real, três celulares físicos e o projetor ainda precisa
> ser feito** antes da apresentação — use o roteiro da seção 7 e marque o **checklist da seção 11**.

---

## 1. Executar localmente

```bash
npm install
npm run dev
```

Abre em `http://localhost:5173`. O mesmo comando roda o React, a API e os WebSockets (Worker + Durable
Object locais). **`localhost` só funciona neste computador**: o painel avisa “Endereço local: os
celulares não vão conseguir entrar” e **não mostra o QR Code** nesse caso.

## 2. Disponibilizar um endereço acessível aos celulares

Escolha **uma** das opções.

### Opção A — Rede Wi-Fi da sala (notebook como servidor)

1. Conecte o notebook e os celulares **na mesma rede Wi-Fi**. Redes de visitantes costumam isolar os
   aparelhos entre si (“isolamento de cliente”); se os celulares não abrirem o endereço, peça ao
   responsável pela rede ou use a opção B.
2. Descubra o IP do notebook (Windows: `ipconfig` → “Endereço IPv4”, ex.: `192.168.0.10`).
3. Rode o servidor aceitando conexões da rede:

   ```bash
   npm run dev -- --host
   ```

4. Libere a porta 5173 no Firewall do Windows se ele perguntar (rede **privada**).
5. **Abra o painel pelo IP**, não por localhost: `http://192.168.0.10:5173/sala`. O link e o QR Code
   usam o endereço em que o painel foi aberto — ou o configurado na seção 3.

> **Sem Wi-Fi na sala?** Use o hotspot do celular: guia curto em [`SEM-WIFI-HOTSPOT.md`](SEM-WIFI-HOTSPOT.md) (`npm run hotspot`).

### Opção B — Implantação publicada (Cloudflare Workers)

Não depende da rede da sala, apenas de internet nos celulares.

```bash
npx wrangler login      # uma vez
npm run deploy          # build + wrangler deploy
```

O endereço fica `https://fabrica40-simulador.<sua-conta>.workers.dev`. Frontend, API (`/api/rooms`) e
WebSocket (`/api/rooms/<código>/ws`) saem **do mesmo Worker e da mesma origem**, com `wss://` automático
em HTTPS — não há endpoints separados para configurar. Valide antes com
`npm run build && npx wrangler deploy --dry-run`.

**Conferir qual versão está no ar:** o rodapé da página inicial mostra `v1.0.0 · <commit>` (7 primeiros
caracteres do commit) e `https://<endereço>/api/version` responde `{"version", "commit", "builtAt"}`.
Compare o `commit` com o último commit do `main` no GitHub (`git log -1 --format=%h origin/main`) ou
com o commit exibido no painel da Cloudflare (Workers → fabrica40-simulador → Deployments / Builds). O build
pela integração Git da Cloudflare (Workers Builds) usa automaticamente o commit do push; o
`npm run deploy` local usa o `HEAD` do repositório. Só aparecem dados públicos (sem tokens).

> Um túnel de desenvolvimento temporário (ex.: `cloudflared tunnel --url`) serve para testes, **não**
> substitui uma implantação: o endereço muda a cada execução e depende do notebook ligado.

## 3. Configurar a origem pública (`PUBLIC_APP_URL`)

Opcional quando o painel já é aberto pelo endereço correto. Use quando quiser fixar o endereço anunciado
(ex.: abrir o painel por `localhost` mas anunciar o IP da rede, ou um domínio próprio).

1. Copie `.env.example` para `.env.local`.
2. Preencha **somente a origem** (sem caminho e sem barra no final):

   ```
   PUBLIC_APP_URL=http://192.168.0.10:5173
   ```

3. Reinicie `npm run dev` (ou refaça `npm run build`/`npm run deploy`: o valor entra no build).

Regras aplicadas (`src/lib/publicUrl.ts`):

- Valor inválido (sem `http(s)://`, com caminho, usuário/senha) é rejeitado; o painel mostra o erro e
  usa a origem atual.
- Endereços de loopback (`localhost`, `127.x`, `::1`, `0.0.0.0`) continuam sinalizados como locais.
- O servidor de desenvolvimento passa a aceitar esse host (útil para túneis de teste).
- Na implantação, para aceitar a criação de salas a partir de outra origem, defina também
  `PUBLIC_APP_URL` em `vars` do `wrangler.jsonc`.
- **Nunca** coloque segredos em variáveis `PUBLIC_*`: elas vão para o navegador.

## 4. Abrir o painel privado

1. Acesse `/sala` **pelo endereço da seção 2**, escolha **Modo apresentação** e clique em **Criar sala**.
2. O navegador guarda a credencial privada da sala. Use **sempre o mesmo navegador** do notebook;
   em outro navegador o painel mostra “Acesso do apresentador não encontrado”.
3. O painel tem o selo **PRIVADO · NÃO PROJETAR**. Ele nunca deve ir para o projetor.

## 5. Abrir o telão na segunda tela

1. Windows: **Win + P → Estender**.
2. No painel, clique em **Abrir o telão em outra janela**, arraste a janela para o projetor e pressione
   **F11**. O telão é somente leitura e nunca recebe votos antes da revelação nem conteúdo privado.
3. Se o telão recarregar, ele volta sozinho para a etapa atual.

## 6. Verificar se o QR Code está correto

No painel (sala de espera), confira:

- Abaixo do código aparece o endereço de rede (ex.: `192.168.0.10:5173/entrar`), **não** `localhost`.
- O quadro “Link das equipes” mostra o link completo; não há aviso amarelo.
- **Leia o QR Code com a câmera de um celular conectado ao Wi-Fi da sala** e confirme que abre a tela
  “Identifique sua equipe” com o código da sala. Link e QR Code são gerados do mesmo valor (teste
  automatizado em `tests/unit/public-url.test.ts` decodifica o QR).

## 7. Ensaio (obrigatório antes da apresentação)

Faça no local, com o mesmo notebook, projetor e Wi-Fi:

1. Sem celulares: rode `/ensaio` para praticar o roteiro (equipes simuladas, nada vai ao servidor).
2. Crie uma sala real pelo endereço de rede e abra o telão no projetor.
3. Entre com **três celulares diferentes** pelo QR Code e pelo código digitado.
4. Rodada 1 completa: iniciar → pausa automática → explicar → **Abrir votação** → três votos →
   encerrar → revelar → consequências → explicação → retomar → próxima.
5. Recarregue um celular durante a votação (deve continuar a mesma equipe, com o mesmo voto).
6. Desligue o Wi-Fi de um celular por 30 s e religue (deve reconectar sozinho).
7. Recarregue o painel e o telão no meio de uma rodada (devem voltar à etapa atual).
8. Da última fileira: leia nomes das máquinas, indicadores e o ranking no projetor.
9. Ao final, use **Reiniciar experiência** ou crie uma sala nova para a apresentação real.

## 8. Recuperar uma equipe desconectada

- **Recarregou a página ou perdeu a conexão:** o celular reconecta sozinho e continua como a mesma
  equipe, com voto e pontos.
- **Fechou a aba / o navegador:** ao abrir de novo o link, aparece “Este aparelho já entrou nesta sala”
  com o botão **Continuar como \<equipe\>**. Toque no nome da **sua** equipe.
- **Trocou de celular ou limpou o navegador:** no painel, “Gerenciar equipes” → **Trocar celular**.
  Aparece um código de 6 dígitos (válido por 10 min, uso único, invalidado após 5 tentativas erradas).
  No celular novo: “Minha equipe já entrou em outro celular” → nome da equipe + código. O celular
  antigo perde o acesso; pontos e histórico são preservados.
- **Várias equipes no mesmo computador/navegador (ensaios):** cada aba guarda a própria equipe.
  Uma aba nova pergunta qual equipe continuar; nunca escolhe sozinha. “Esta não é a sua equipe?”
  desvincula a aba sem remover a equipe da sala.

## 9. Problemas de conexão

| Sintoma | O que fazer |
| --- | --- |
| Painel mostra “Endereço local” / QR indisponível | Abra o painel pelo IP da rede (seção 2) ou configure `PUBLIC_APP_URL`. |
| Celular não abre o endereço | Confirme a mesma rede Wi-Fi; teste o IP no navegador do celular; libere o firewall; redes de visitantes podem bloquear — use a implantação publicada ou o roteador/hotspot próprio. |
| “Reconectando…” no celular | Aguarde: a reconexão é automática (até 10 s entre tentativas). A sala e os votos ficam no servidor. |
| Equipe não aparece mais | Gerenciar equipes → Trocar celular (seção 8). |
| Painel “Credencial inválida” | Use o navegador em que a sala foi criada; se não for possível, crie outra sala. |
| Notebook vai desligar a tela | Desative a suspensão durante a aula: com a opção A, o notebook é o servidor. |

A sala continua existindo mesmo se todos desconectarem; a pausa automática acontece no servidor. Salas
sem atividade por 48 h são apagadas.

## 10. Iniciar uma nova apresentação

- **Mesma turma, recomeçar:** no painel, **Reiniciar experiência** (zera pontos, mantém equipes).
- **Outra turma:** crie uma **nova sala** em `/sala` (novo código e novo QR Code). Celulares da turma
  anterior não entram automaticamente na sala nova.

## 11. Checklist do ensaio presencial (verificações físicas)

> **Status: PENDENTE.** Nenhum item abaixo foi executado com aparelhos físicos. Os testes automatizados
> cobrem o mesmo fluxo em um computador, mas **não substituem** este ensaio. Marque `[x]` somente o que
> for realmente feito no local, anote data, responsável e observações.

Ensaio realizado em: `____/____/______` · Responsável: `__________` · Local/rede: `__________`
Versão testada (rodapé da página inicial ou `/api/version`): `v1.0.0 · _______`

**Projetor e notebook**

- [ ] Win + P → **Estender** (não “Duplicar”): o painel do apresentador fica só no notebook.
- [ ] Telão aberto pelo botão do painel, arrastado para o projetor e em tela cheia (F11).
- [ ] Nada do painel privado (selo **PRIVADO · NÃO PROJETAR**, códigos de recuperação) aparece no projetor.
- [ ] Da última fileira: código da sala, pergunta, alternativas, indicadores e ranking legíveis.
- [ ] Suspensão/protetor de tela do notebook desativados durante a aula.

**QR Code e entrada (três celulares físicos)**

- [ ] Celular 1 lê o QR Code **pela câmera** e abre “Identifique sua equipe” com o código da sala.
- [ ] Celular 2 lê o QR Code pela câmera (outro sistema/modelo, se possível: Android e iPhone).
- [ ] Celular 3 entra **digitando** o endereço e o código da sala.
- [ ] As três equipes aparecem no painel e no telão com os nomes corretos.

**Votação e revelação**

- [ ] Pausa automática no limite crítico; a votação só abre após **Abrir votação**.
- [ ] Votação aberta: o telão mostra “Os votos ficam ocultos até a revelação.” e apenas quem já votou.
- [ ] Votação encerrada: o telão mostra “Votação encerrada. Aguardando o apresentador revelar as decisões.” e **nenhuma** escolha.
- [ ] As escolhas só aparecem no telão depois de **Revelar decisões**.
- [ ] Consequências, explicação e placar da rodada aparecem corretamente.

**Desconexão e reconexão**

- [ ] Recarregar um celular durante a votação: continua a mesma equipe, com o mesmo voto.
- [ ] Desligar o Wi-Fi (ou modo avião) de um celular por ~30 s e religar: reconecta sozinho.
- [ ] Bloquear a tela de um celular por 1 min e desbloquear: volta à etapa atual.
- [ ] Recuperação oficial: “Gerenciar equipes” → **Trocar celular** → código de 6 dígitos em outro aparelho; o antigo perde o acesso e os pontos são mantidos.
- [ ] Recarregar o painel e o telão no meio de uma rodada: ambos voltam à etapa atual.

**Fechamento**

- [ ] Rodada completa com os três celulares, do início ao placar.
- [ ] Ranking final exibido no projetor.
- [ ] **Reiniciar experiência** ou sala nova criada para a apresentação real.

Observações do ensaio:

```
(anote aqui falhas, atrasos de rede, modelos de celular usados etc.)
```

---

## Como o telão decide o estado da fábrica principal

- Cada equipe tem a **própria fábrica**: consequências e pontos seguem **a escolha daquela equipe**
  (sem voto = 0 ponto).
- A **fábrica principal** do telão mostra a **decisão coletiva da turma**: a alternativa **mais votada**
  (`majorityOf` em `shared/room.ts`).
- **Empate** entre as mais votadas ou **nenhum voto**: a fábrica principal segue **sem intervenção
  definida**, e o telão informa qual dos dois casos ocorreu.
- Cada rodada começa da operação normal; não há herança de indicadores físicos entre cenários. Só a
  **pontuação** se acumula.
