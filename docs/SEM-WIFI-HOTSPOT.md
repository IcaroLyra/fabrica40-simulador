# Jogar sem Wi-Fi: hotspot do celular

## Qual opção usar? (leia primeiro)

Se o seu celular está dando internet (hotspot) para o notebook **e** para os convidados, você tem duas formas de jogar:

| | **Opção 1: site normal** | **Opção 2: sem internet (`npm run hotspot`)** |
|---|---|---|
| Como funciona | Todos abrem `https://fabrica40-simulador.ikro.workers.dev` pela internet do celular | O notebook roda o jogo e os convidados entram pela rede do hotspot |
| Precisa de sinal 4G/5G | **Sim** | Não |
| Gasta dados do celular | Um pouco | Quase nada |
| Depende do Firewall do Windows | Não | **Sim** (permitir o Node em Rede privada) |
| Depende do hotspot não isolar os aparelhos | Não | **Sim** |
| Se o sinal cair no meio | Os aparelhos ficam sem conexão. A sala continua no servidor e reconecta sozinha quando a internet voltar | Continua funcionando (não depende de internet) |

**Plano recomendado:** comece pela **Opção 1** (menos coisas para dar errado). Se faltar internet ou o site não abrir, passe para a **Opção 2** (este guia).

> **Atenção ao trocar no meio da aula:** a Opção 2 é um servidor separado, no notebook. Você terá que **criar uma sala nova** e todos precisam **entrar de novo pelo novo QR Code**. O andamento da sala do site (equipes, votos e pontos) **não passa** para a sala local. Por isso, o melhor momento para trocar é **entre simulações**, avisando a turma de que a pontuação recomeça.

> Dica: deixe a Opção 2 **testada em casa** antes da aula, para trocar em poucos minutos se precisar.

---

Use este guia quando **não houver Wi-Fi na sala**. O notebook roda o jogo e os convidados entram
na **rede (hotspot) do seu celular**. Não precisa de internet.

---

## Antes da aula (só uma vez)

- [ ] Rode `npm install` no notebook.
- [ ] Faça um **teste completo** em casa com pelo menos 1 celular de verdade (passos abaixo).
- [ ] Na primeira vez, o Windows vai perguntar sobre o **Firewall**. Marque **Rede privada** e permita.

---

## Na hora: passo a passo

**1. Ligue o hotspot no celular** (use um nome e senha simples para falar em voz alta).

**2. Conecte o notebook nesse hotspot.**

**3. No notebook, abra o terminal na pasta do projeto e rode:**

```
npm run hotspot
```

Isso descobre o IP do notebook, sobe o jogo e **abre o painel sozinho** pelo endereço certo
(algo como `http://192.168.43.5:5173/sala`). O link e o QR Code já saem com esse IP, mesmo que o
projeto tenha um endereço antigo configurado (`PUBLIC_APP_URL`).

Se o notebook estiver em mais de uma rede, o script **lista as opções e pergunta qual usar**: escolha
o IP da rede do hotspot (ou do hotspot criado pelo próprio notebook, se for o caso).

**4. Crie a sala no painel** e abra o **telão** numa segunda janela (projetor).

**5. Peça aos convidados:**
1. Conectar no **Wi-Fi do seu celular** (nome e senha).
2. Escanear o **QR Code** do slide de entrada.

Pronto. Para encerrar: `Ctrl+C` no terminal.

---

## Se algo der errado

| Problema | O que fazer |
|---|---|
| Celular dos convidados **não abre a página** | Firewall: permita o Node em **Rede privada**. Se o Windows chamar o hotspot de "Pública", mude para "Privada". |
| Continua sem abrir | O hotspot pode **isolar os aparelhos** entre si. Teste outro celular como hotspot ou use o **notebook como hotspot**. |
| Não aparece QR Code | O painel foi aberto por `localhost`. Feche e abra pelo endereço com números (o `npm run hotspot` já faz isso). |
| O script diz que não achou o IP | O notebook não está no hotspot. Conecte e rode de novo. |
| O script mostra mais de uma rede | Escolha a que os convidados vão usar. O IP do hotspot do celular costuma começar com `192.168.43.` (Android) ou `172.20.10.` (iPhone). |
| Deu "porta 5173 em uso" | Tem outro `npm run dev` aberto. Feche-o e rode de novo. |
| Alguns convidados não conectam | Hotspots aceitam poucos aparelhos (em geral 5 a 10). Veja o limite nas configurações do celular. |
| O endereço mudou | O IP muda quando reconecta. Pare (`Ctrl+C`) e rode `npm run hotspot` de novo. |
| Uma equipe caiu no meio do jogo | Veja a seção 8 de [`APRESENTACAO-PRESENCIAL.md`](APRESENTACAO-PRESENCIAL.md). |

---

## Plano B: sem celulares dos convidados

O **modo ensaio offline** roda só no notebook, com equipes simuladas (Atlas, Byte e Cobalto).
Abra `http://localhost:5173` e use o modo ensaio. Serve para uma demonstração sem rede.

---

## Dicas

- Deixe o celular do hotspot **carregando** (hotspot gasta bateria).
- Mantenha o celular do hotspot **perto do notebook**.
- O jogo **não gasta dados móveis**. Só gasta se você usar a internet do notebook nesse hotspot.
- Se travar na hora, **peça ajuda ao Claude** descrevendo o que aparece na tela (ou mande um print).
  Ele consegue olhar o terminal, ajustar o script e destravar o problema.
