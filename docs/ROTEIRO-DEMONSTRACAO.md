# Roteiro de demonstração — conferência antes da apresentação

Use este roteiro no dia anterior e novamente cerca de 30 minutos antes da apresentação.
Tempo estimado: 15 minutos (modo ensaio) + 15 minutos (sala real com celulares).

## 0. Preparação

- [ ] `npm install` e `npm test` passam (ou a versão publicada está no ar).
- [ ] Notebook conectado ao projetor; Windows em **Win + P → Estender**.
- [ ] Wi-Fi da sala funcionando nos celulares (teste abrir qualquer site).
- [ ] Se estiver rodando localmente: `npm run dev -- --host` e anote o IP do notebook.

## 1. Ensaio sozinho (sem celulares)

1. Abra `/ensaio`. Confira as equipes simuladas **Atlas, Byte e Cobalto**.
2. Clique em **Abrir o telão em outra janela**, arraste para o projetor e pressione **F11**.
3. Clique em **Iniciar apresentação**.
4. **Simulação 1**: clique em **▶ Iniciar simulação**.
   - [ ] A fábrica anima (esteira, braço robótico, CNC).
   - [ ] A temperatura sobe sozinha; aparece o **alerta preventivo** (amarelo) e a fábrica continua.
   - [ ] No limite (≈ 98 °C) a simulação **pausa sozinha**; a CNC-01 fica destacada em vermelho e visível.
5. Leia as abas **Visão geral → Roteiro** (tudo que vai falar está lá).
6. **Abrir votação** → registre votos com A/B/C de cada equipe ou **Gerar votos simulados**.
   - [ ] O telão mostra apenas “x de 3 equipes já votaram” (sem as escolhas).
7. O último voto encerra a votação. A aba **Resultados** mostra as escolhas no painel, e o telão aguarda a revelação.
8. **Revelar decisões** → **Mostrar consequências** → **Exibir explicação**.
   - [ ] Valores antes/depois iguais no telão, no painel e no monitor.
9. Na explicação, a fábrica já aplica a decisão mais votada. Nas quatro primeiras rodadas, use **Mostrar placar** e avance.
10. Para as simulações 2–5 use **⏩ Avançar ao crítico** para ganhar tempo e repita a votação e a revelação.
11. Na explicação da 5ª rodada, clique em **Finalizar e ranking** para abrir o placar final.
12. **Reiniciar experiência** volta à sala com pontuação zerada.

## 2. Sala real (1 apresentador, 1 telão, 3 celulares)

1. Em `/sala`, **Modo apresentação** → **Criar sala**. Anote o código.
2. Abra o telão em outra janela (F11 no projetor). Ele mostra o QR Code e o código.
3. Em **três celulares**, leia o QR Code (ou acesse `/entrar` e digite o código) e entre com nomes diferentes.
   - [ ] As três equipes aparecem no painel e no telão como online.
4. Em um celular, **recarregue a página**: a equipe continua identificada.
5. **Iniciar apresentação** → **Iniciar simulação** → aguarde a **pausa automática**.
6. **Abrir votação**. Nos celulares, escolha e **confirme** o voto.
   - [ ] Cada celular mostra “Voto registrado”.
   - [ ] O painel mostra “Voto recebido” para cada equipe (sem a letra).
   - [ ] Tentar votar de novo não altera o voto.
7. Confira se a votação encerra assim que a última equipe confirma. Clique em **Revelar decisões** e **Mostrar consequências**.
   - [ ] Cada celular mostra a própria consequência, os pontos, o acumulado e a posição.
8. Nas primeiras quatro rodadas, clique em **Exibir explicação**, **Mostrar placar** e **Próxima simulação**.
9. Na quinta, depois de **Exibir explicação**, clique em **Finalizar e ranking**. Os celulares mostram o resultado final.
10. Teste a troca de celular: em **Gerenciar equipes → Trocar celular**, use o código de 6 dígitos em
    outro aparelho (“Minha equipe já entrou em outro celular”).
11. **Reiniciar experiência** para deixar a sala pronta para a turma.

## 3. Se algo der errado durante a apresentação

| Situação | O que fazer |
| --- | --- |
| Celular perdeu a conexão | Ele reconecta sozinho; se recarregar a página, a equipe continua identificada. |
| Equipe trocou de celular | Gerenciar equipes → Trocar celular → código de 6 dígitos. |
| Uma equipe não votou | Encerrar votação mesmo assim (confirmação); a equipe fica com 0 ponto na rodada. |
| Precisa repetir a rodada | **↺ Reiniciar cenário** (descarta votos e pontos da rodada). |
| Telão fechou | Abra de novo `/telao/<código>`: ele recupera o estado atual. |
| Notebook do apresentador reiniciou | Abra `/apresentador/<código>` **no mesmo navegador**; a sala continua de onde parou. |
| Sem internet | Use o **modo ensaio** com o telão espelhado (`/ensaio/telao`). |
