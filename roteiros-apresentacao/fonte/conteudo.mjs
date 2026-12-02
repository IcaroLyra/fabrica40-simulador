// Conteúdo dos roteiros de apresentação (baseado em shared/slides.ts e src/components/SlideView.tsx)

export const PESSOAS = {
  victor: { nome: "Victor Meirison Garcia", curto: "Victor", slides: [2, 3, 4, 11, 12, 13, 14] },
  icaro: { nome: "Ícaro Lyra Rangel Tercio", curto: "Ícaro", slides: [5, 6, 7] },
  francisco: { nome: "Francisco Lopes", curto: "Francisco", slides: [8, 9, 10] },
};

export const DONO = { 2: "victor", 14: "victor", 3: "victor", 4: "victor", 5: "icaro", 6: "icaro", 7: "icaro", 8: "francisco", 9: "francisco", 10: "francisco", 11: "victor", 12: "victor", 13: "victor" };

export const MAPA = [
  [1, "Entre na sala", "Tela de espera com o QR Code (sem fala); prepare antes", "icaro"],
  [2, "Capa", "Tema, turma, equipe e professor", "victor"],
  [3, "O que é Indústria 4.0", "Fábrica conectada + dados da CNI (48% → 69%)", "victor"],
  [4, "Oito tecnologias", "Visão geral do que será apresentado", "victor"],
  [5, "Computação em nuvem", "Item 01/08", "icaro"],
  [6, "Internet das Coisas (IoT)", "Item 02/08", "icaro"],
  [7, "Big Data", "Item 03/08", "icaro"],
  [8, "Segurança digital", "Item 04/08", "francisco"],
  [9, "Manufatura digital", "Item 05/08", "francisco"],
  [10, "Manufatura aditiva", "Item 06/08", "francisco"],
  [11, "Integração vertical", "Item 07/08", "victor"],
  [12, "Robótica avançada", "Item 08/08", "victor"],
  [13, "Tecnologias trabalhando juntas", "Conclusão: o exemplo do motor", "victor"],
  [14, "Fontes", "Artigos, sondagem da CNI e entrevista", "victor"],
];

/** Detalhe completo de cada slide (usado no roteiro de quem apresenta). */
export const SLIDES = {
  2: {
    titulo: "Capa",
    tempo: "30s",
    naTela: [
      "Título: \"Tecnologias Habilitadoras da Indústria 4.0\" e a frase \"Oito tecnologias para entender como uma fábrica conectada funciona\".",
      "SENAI · Eletromecânica · AIT-ELM-02.",
      "Equipe: Ícaro Lyra Rangel Tercio, Victor Meirison Garcia e Francisco Lopes. Professor: Anderson de Candido Vieira.",
      "Desenho técnico animado de duas engrenagens acopladas.",
    ],
    fala: [
      "Bom dia (ou boa tarde) a todos. Nós somos o Ícaro, o Francisco e eu, Victor, da turma AIT-ELM-02, e o nosso tema é Tecnologias Habilitadoras da Indústria 4.0.",
      "Vamos apresentar oito tecnologias para entender como uma fábrica conectada funciona. Depois dos exemplos, vocês vão tomar decisões numa fábrica simulada pelo celular, em equipes. Quem ainda não entrou pelo QR Code ainda pode entrar.",
    ],
    pontos: [
      "Cumprimentar e apresentar os três integrantes e a turma.",
      "Dizer o tema e que são oito tecnologias.",
      "Avisar que no final haverá a simulação com a turma pelo celular.",
    ],
    perguntas: [],
    dica: "Fale com calma e olhando para a turma: é a primeira impressão.",
  },
  3: {
    titulo: "O que é Indústria 4.0",
    tempo: "1min30",
    naTela: [
      "Dois tópicos: \"É a fábrica conectada\" e \"Máquinas, sistemas e pessoas trocam informação o tempo todo, e a produção passa a ser guiada por dados\".",
      "Frase de apoio: \"Por isso também é chamada de quarta revolução industrial\".",
      "Gráfico de barras: empresas industriais que usavam pelo menos uma tecnologia digital: 48% em 2016 e 69% em 2021.",
      "Selo \"Diferença de 21 pontos percentuais\" e a observação: a pesquisa avaliou 10 tecnologias em 2016 e 18 em 2021.",
      "Rodapé: CNI, Sondagem Especial 83 (2022).",
    ],
    fala: [
      "Indústria 4.0 é, de forma simples, a fábrica conectada. Máquinas, sistemas e pessoas trocam informação o tempo todo, e as decisões da produção passam a ser tomadas com base em dados, e não só na experiência ou no \"achismo\".",
      "Por isso ela é chamada de quarta revolução industrial: a primeira veio com a máquina a vapor, a segunda com a eletricidade e a produção em massa, a terceira com a eletrônica e a automação, e a quarta com a conectividade e o uso de dados.",
      "E isso já está acontecendo no Brasil. Segundo a Sondagem Especial 83 da CNI, em 2016, 48% das empresas industriais pesquisadas usavam pelo menos uma tecnologia digital. Em 2021, esse número subiu para 69%, uma diferença de 21 pontos percentuais.",
      "Um detalhe importante: a lista da pesquisa cresceu de 10 para 18 tecnologias entre as duas edições, então parte do aumento também vem de a pesquisa olhar para mais tecnologias.",
    ],
    pontos: [
      "Indústria 4.0 = fábrica conectada + decisões guiadas por dados.",
      "Quarta revolução: vapor → eletricidade → automação/eletrônica → conectividade e dados.",
      "CNI: 48% (2016) → 69% (2021) = +21 pontos percentuais.",
      "A pesquisa passou de 10 para 18 tecnologias (comparação não é exatamente igual).",
    ],
    perguntas: [
      ["Por que \"pontos percentuais\" e não \"21%\"?", "Porque é a diferença entre duas porcentagens (69 − 48 = 21). Em termos relativos, o aumento seria de cerca de 44%."],
      ["De onde vêm esses números?", "Da Sondagem Especial nº 83 da Confederação Nacional da Indústria (CNI), \"Indústria 4.0: cinco anos depois\", publicada em abril de 2022. O link está no slide de fontes."],
      ["Indústria 4.0 significa fábrica sem pessoas?", "Não. As pessoas continuam decidindo e atuando; a diferença é que passam a ter dados melhores para decidir. O próprio slide fala em máquinas, sistemas E pessoas."],
    ],
    dica: "Aponte para as barras enquanto fala os números. Não precisa decorar as revoluções; o essencial é: fábrica conectada e guiada por dados.",
  },
  4: {
    titulo: "Oito tecnologias da apresentação",
    tempo: "1min",
    naTela: [
      "Tabela com 3 colunas: ITEM, TECNOLOGIA e PARA QUE SERVE.",
      "01 Computação em nuvem: armazenar e processar dados sob demanda pela rede.",
      "02 Internet das Coisas: ligar máquinas e sensores na rede.",
      "03 Big Data: encontrar padrões em grandes conjuntos de dados.",
      "04 Segurança digital: proteger sistemas e informações.",
      "05 Manufatura digital: usar software e simulação na produção.",
      "06 Manufatura aditiva: fazer peças com impressão 3D.",
      "07 Integração vertical: ligar o chão de fábrica aos sistemas de gestão.",
      "08 Robótica avançada: automatizar tarefas com robôs e sensores.",
    ],
    fala: [
      "Existem várias tecnologias que tornam a Indústria 4.0 possível. Nós escolhemos oito para apresentar, e nesta tabela está, em uma linha, para que serve cada uma.",
      "Um exemplo que vai aparecer ao longo da apresentação: um sensor instalado em um motor mede a vibração e envia esses dados para a equipe de manutenção. Só nesse exemplo já aparecem várias dessas tecnologias juntas.",
      "A divisão é assim: o Ícaro apresenta nuvem, Internet das Coisas e Big Data; o Francisco apresenta segurança digital, manufatura digital e manufatura aditiva; e eu volto com integração vertical, robótica e a conclusão.",
    ],
    pontos: [
      "São 8 tecnologias, cada uma com uma função clara.",
      "Apresente o exemplo do motor com sensor: ele é o fio condutor da apresentação.",
      "Anuncie a divisão do grupo e passe a palavra para o Ícaro.",
    ],
    perguntas: [
      ["Por que essas oito e não outras?", "São tecnologias habilitadoras citadas com frequência na literatura e nas pesquisas da CNI, e todas aparecem no dia a dia de um técnico em eletromecânica (sensores, CLPs, redes, manutenção, robôs)."],
      ["Existem outras tecnologias da Indústria 4.0?", "Sim, por exemplo inteligência artificial e sistemas ciberfísicos. A pesquisa da CNI de 2021 avaliou 18 tecnologias; escolhemos oito para caber no tempo."],
    ],
    dica: "Não leia a tabela inteira linha por linha: leia os nomes rapidamente e dê o exemplo do motor. Termine passando a palavra para o Ícaro pelo nome.",
    transicao: "\"Para começar, o Ícaro vai falar de computação em nuvem.\"",
  },
  5: {
    titulo: "Computação em nuvem",
    tempo: "1min30",
    naTela: [
      "Frase principal: \"A nuvem oferece armazenamento e processamento sob demanda pela rede\".",
      "Exemplo: uma fábrica pode enviar dados de produção para consultar relatórios de outro local.",
      "Diagrama animado: FÁBRICA (sensores) → NUVEM → ACESSO (celular/PC).",
      "01 Relatórios de produção abertos no celular ou no escritório, longe da linha.",
      "02 Capacidade de processamento que pode crescer quando a produção precisa.",
      "03 Histórico de produção disponível para comparar turnos e máquinas.",
      "Rodapé: NIST, definição de computação em nuvem.",
    ],
    fala: [
      "Computação em nuvem é usar armazenamento e processamento que ficam em servidores acessados pela rede, em vez de depender só de um computador dentro da fábrica. E é \"sob demanda\": a empresa usa e paga conforme a necessidade.",
      "Seguindo o diagrama: os sensores da fábrica geram dados, esses dados vão para a nuvem, e de lá qualquer pessoa autorizada consegue acessar pelo celular ou pelo computador.",
      "Na prática, isso significa três coisas: o gestor abre o relatório de produção no escritório ou no celular, longe da linha; a capacidade de processamento pode aumentar quando a produção precisa; e o histórico fica guardado, permitindo comparar turnos e máquinas.",
    ],
    pontos: [
      "Nuvem = armazenar e processar dados sob demanda, acessando pela rede.",
      "Fluxo: fábrica → nuvem → acesso remoto.",
      "Benefícios: acesso remoto, capacidade que cresce, histórico para comparação.",
      "Definição de referência: NIST (instituto de padrões dos EUA).",
    ],
    perguntas: [
      ["E se a internet cair?", "O comando das máquinas continua local, no CLP; a nuvem é usada para dados, relatórios e histórico. Por isso as fábricas costumam ter armazenamento local temporário e conexão redundante."],
      ["Os dados na nuvem são seguros?", "Dependem de boas práticas: controle de acesso, senha forte, criptografia e backups. Isso o Francisco aprofunda no slide de segurança digital."],
      ["Qual a diferença para um servidor dentro da fábrica?", "No servidor próprio a empresa compra e mantém o equipamento; na nuvem ela usa a capacidade de um provedor e paga conforme o uso, podendo aumentar ou diminuir rápido."],
    ],
    dica: "Use o diagrama: aponte da esquerda para a direita (fábrica → nuvem → acesso). A palavra-chave é \"sob demanda\".",
  },
  6: {
    titulo: "Internet das Coisas (IoT)",
    tempo: "1min30",
    naTela: [
      "Frase principal: \"Máquinas e sensores ligados à rede enviam dados para que os sistemas acompanhem a operação\".",
      "Fluxo com setas animadas: MOTOR → SENSOR DE VIBRAÇÃO → REDE → SISTEMA → ALERTA.",
      "Texto de apoio: se a vibração do motor subir ao longo do tempo, a equipe pode investigar o rolamento e planejar a manutenção antes de uma falha. Esse é um exemplo de manutenção preditiva.",
      "Rodapé: Departamento de Energia dos EUA, análise de vibração.",
    ],
    fala: [
      "Internet das Coisas, ou IoT, é ligar máquinas e sensores na rede para que eles enviem dados automaticamente para os sistemas da fábrica.",
      "Vamos seguir as setas: o motor está funcionando; um sensor de vibração instalado nele mede a vibração; a rede envia essas leituras; o sistema analisa; e, quando identifica uma tendência que merece investigação, gera um alerta.",
      "Por exemplo: se a vibração do motor vai subindo ao longo das semanas, isso pode indicar desgaste no rolamento. Com o alerta, a equipe investiga e planeja a manutenção antes da falha acontecer. Isso é manutenção preditiva: agir com base na condição real do equipamento, e não só depois que quebra ou por data fixa.",
    ],
    pontos: [
      "IoT = máquinas e sensores conectados enviando dados.",
      "Cadeia: motor → sensor → rede → sistema → alerta.",
      "Vibração subindo pode indicar problema no rolamento.",
      "Manutenção preditiva: intervir antes da falha, pela condição do equipamento.",
    ],
    perguntas: [
      ["Qual a diferença entre manutenção corretiva, preventiva e preditiva?", "Corretiva: conserta depois que quebra. Preventiva: troca ou revisa em datas ou horas fixas. Preditiva: acompanha a condição real (vibração, temperatura) e intervém quando os dados indicam necessidade."],
      ["O alerta já diz qual é o defeito?", "Não necessariamente. Ele aponta uma tendência anormal; a equipe de manutenção investiga e confirma a causa."],
      ["Que outros sensores podem ser usados?", "Temperatura, corrente elétrica, pressão, nível, entre outros. A vibração é muito usada em motores e rolamentos."],
    ],
    dica: "Aponte para cada caixa do fluxo enquanto fala. O exemplo do motor volta na conclusão do Victor, então capriche aqui.",
  },
  7: {
    titulo: "Big Data",
    tempo: "1min30",
    naTela: [
      "Tópico 1: \"A fábrica gera muitos dados, de vários tipos e em ritmos diferentes\".",
      "Tópico 2: \"Big Data envolve tratar e analisar esses dados em escala para encontrar padrões\".",
      "Três cartões (os 3 Vs):",
      "VOLUME: milhares de medições do motor ao longo de um turno.",
      "VELOCIDADE: leituras de vibração chegando várias vezes por segundo.",
      "VARIEDADE: leituras, fotos e registros de manutenção do mesmo motor.",
      "Rodapé: NIST, definições de Big Data.",
    ],
    fala: [
      "Com tantos sensores conectados, a fábrica passa a gerar muitos dados, de vários tipos e em ritmos diferentes. Big Data é tratar e analisar esses dados em grande escala para encontrar padrões que uma pessoa sozinha não conseguiria ver.",
      "Para entender, usamos os três Vs, com o mesmo motor do slide anterior. Volume: são milhares de medições do motor ao longo de um único turno. Velocidade: as leituras de vibração chegam várias vezes por segundo. Variedade: do mesmo motor temos números das leituras, fotos e registros escritos de manutenção.",
      "Analisando tudo isso junto, é possível encontrar o padrão que indica que o motor está começando a ter problema.",
    ],
    pontos: [
      "Big Data = tratar e analisar muitos dados para encontrar padrões.",
      "Volume = quantidade; Velocidade = frequência com que chegam; Variedade = tipos diferentes.",
      "Mesmo exemplo do motor: liga IoT (que gera os dados) com a análise.",
    ],
    perguntas: [
      ["Quanto é \"muito dado\" para ser Big Data?", "Não há um número fixo. É quando o volume, a velocidade ou a variedade tornam difícil tratar os dados com ferramentas comuns, como uma planilha."],
      ["Qual a relação entre Big Data e nuvem?", "A nuvem fornece o armazenamento e o processamento; o Big Data é a análise feita sobre esses dados."],
      ["Existem outros Vs?", "Alguns autores incluem veracidade e valor. Na apresentação usamos os três clássicos."],
    ],
    dica: "Os 3 Vs são fáceis de lembrar: quanto (volume), quão rápido (velocidade), de que tipo (variedade).",
    transicao: "\"Com tanta coisa conectada e tantos dados, surge uma preocupação: a segurança. Quem explica é o Francisco.\"",
  },
  8: {
    titulo: "Segurança digital",
    tempo: "1min30",
    naTela: [
      "Tópico 1: \"Quanto mais coisa conectada, mais portas para um ataque\".",
      "Tópico 2: \"Uma invasão pode parar a produção inteira ou vazar projetos da empresa\".",
      "Diagrama animado: REDE EXTERNA (escritório/web) → ameaça bloqueada pelo FIREWALL → REDE FÁBRICA (CLPs isolados).",
      "Checklist: rede da fábrica separada da rede do escritório; cada um acessa só o que precisa, com senha forte; fazer backups e testar a restauração; manter os sistemas atualizados; treinar as pessoas contra golpes e e-mails falsos.",
      "Rodapé: CISA, boas práticas de segurança industrial.",
    ],
    fala: [
      "Tudo o que vimos até agora depende de conexão. E quanto mais coisa conectada, mais portas existem para um ataque. Uma invasão pode parar a produção inteira ou vazar projetos da empresa.",
      "No diagrama, a rede externa, do escritório e da internet, fica separada da rede da fábrica, onde estão os CLPs. Entre elas existe um firewall, que bloqueia o acesso que não é permitido.",
      "As boas práticas estão no checklist: separar a rede da fábrica da rede do escritório; cada pessoa acessa só o que precisa, com senha forte; fazer backups e, principalmente, testar se eles realmente restauram; manter os sistemas atualizados; e treinar as pessoas, porque muitos ataques começam com um e-mail falso.",
    ],
    pontos: [
      "Mais conexão = mais pontos de ataque.",
      "Risco real: parada da produção e vazamento de projetos.",
      "Firewall e separação de redes protegem os CLPs.",
      "Backup só vale se a restauração for testada.",
      "Pessoas treinadas fazem parte da segurança.",
    ],
    perguntas: [
      ["O que é um firewall?", "Um equipamento ou programa que controla o tráfego entre redes, deixando passar só o que é permitido."],
      ["Por que testar a restauração do backup?", "Porque um backup que não restaura não serve na hora da emergência. Só o teste comprova que os dados podem ser recuperados."],
      ["Por que separar a rede da fábrica da do escritório?", "Se um computador do escritório for infectado, o ataque não chega facilmente às máquinas e CLPs da produção."],
    ],
    dica: "O checklist tem 5 itens: leia pelo menos os títulos. A frase que fica é \"mais coisa conectada, mais portas para ataque\".",
  },
  9: {
    titulo: "Manufatura digital",
    tempo: "1min30",
    naTela: [
      "Tópicos: \"A manufatura digital usa software para planejar, simular e acompanhar a produção\" e \"Um gêmeo digital acompanha o equipamento real por meio de dados\".",
      "Ícone \"GÊMEO DIGITAL\".",
      "Tabela comparando JEITO TRADICIONAL x COM MANUFATURA DIGITAL:",
      "Mudar a linha: testa na linha física x testa antes em um modelo da linha.",
      "Preparar uma máquina: testa direto no equipamento x valida em simulação (comissionamento virtual).",
      "Manutenção: consulta o manual em papel x realidade aumentada mostra o passo a passo.",
      "Rodapé: NIST, gêmeos digitais na manufatura.",
    ],
    fala: [
      "Manufatura digital é usar software para planejar, simular e acompanhar a produção. A ideia é testar no computador antes de mexer no mundo real.",
      "Um conceito importante é o gêmeo digital: um modelo virtual que acompanha o equipamento real por meio de dados. O que acontece na máquina aparece no modelo.",
      "A tabela compara o jeito tradicional com o digital. Para mudar a linha, em vez de testar direto na linha física, testa-se antes em um modelo. Para preparar uma máquina, em vez de testar direto no equipamento, valida-se o funcionamento em simulação, o que chamamos de comissionamento virtual. E na manutenção, em vez do manual em papel, a realidade aumentada pode mostrar o passo a passo sobre o próprio equipamento.",
    ],
    pontos: [
      "Manufatura digital = software para planejar, simular e acompanhar.",
      "Gêmeo digital = cópia virtual que acompanha o equipamento real com dados.",
      "Comissionamento virtual = testar a máquina/programa em simulação antes de ligar o real.",
      "Realidade aumentada = informação digital sobreposta à visão real (ex.: tablet ou óculos).",
    ],
    perguntas: [
      ["Qual a diferença entre simulação e gêmeo digital?", "A simulação pode ser feita uma vez, com um modelo. O gêmeo digital fica ligado ao equipamento real e é atualizado com dados dele."],
      ["Qual a vantagem do comissionamento virtual?", "Encontrar erros de programa e de projeto antes, reduzindo risco de dano, tempo parado e custo na partida da máquina."],
      ["Realidade aumentada é o mesmo que realidade virtual?", "Não. Na aumentada você continua vendo o mundo real com informações por cima; na virtual você fica num ambiente totalmente simulado."],
    ],
    dica: "Leia a tabela pela linha: situação → tradicional → digital. A mensagem é \"testar antes no virtual\".",
  },
  10: {
    titulo: "Manufatura aditiva",
    tempo: "1min30",
    naTela: [
      "Dois quadros animados lado a lado:",
      "SUBTRATIVA: torno e fresa. Começa com um bloco e tira material até chegar na peça.",
      "ADITIVA: impressão 3D. A peça é construída camada por camada a partir de um modelo no computador.",
      "Usos na indústria: protótipos, gabaritos e peças de reposição produzidas sob demanda, com validação para o uso.",
      "Materiais: plásticos, resinas e até metais.",
      "Rodapé: NIST, manufatura aditiva.",
    ],
    fala: [
      "Para entender a manufatura aditiva, vale comparar com o que já conhecemos. Na manufatura subtrativa, como no torno e na fresa, começamos com um bloco de material e vamos tirando material até chegar na peça.",
      "Na manufatura aditiva, a famosa impressão 3D, é o contrário: a peça é construída camada por camada, a partir de um modelo feito no computador. Só se coloca material onde precisa.",
      "Na indústria ela é usada para protótipos, gabaritos e dispositivos, e peças de reposição produzidas sob demanda. Mas atenção: uma peça de reposição só entra em uso depois de verificar se atende aos requisitos da aplicação, como resistência e temperatura. Os materiais vão de plásticos e resinas até metais.",
    ],
    pontos: [
      "Subtrativa retira material (torno, fresa); aditiva acrescenta camadas (impressão 3D).",
      "Parte de um modelo no computador (CAD).",
      "Usos: protótipos, gabaritos, peças de reposição sob demanda.",
      "Peça impressa precisa ser validada antes de usar.",
      "Materiais: plásticos, resinas e metais.",
    ],
    perguntas: [
      ["A impressão 3D vai substituir o torno e a fresa?", "Não; elas se complementam. A aditiva é ótima para formas complexas e poucas unidades; a usinagem costuma ser melhor para precisão, acabamento e grandes quantidades."],
      ["Por que a peça de reposição precisa ser validada?", "Porque a peça impressa pode ter resistência, tolerância e comportamento térmico diferentes da original. Usar sem verificar pode causar falha ou acidente."],
      ["Qual a vantagem de imprimir peças de reposição?", "Reduz estoque e tempo de espera: produz-se a peça quando precisa, desde que ela seja aprovada para a aplicação."],
    ],
    dica: "Aponte para as animações: a fresa tirando material e as camadas subindo. Lembre de falar da validação da peça.",
    transicao: "\"Agora o Victor volta para mostrar como todos esses sistemas se conectam dentro da empresa, com a integração vertical.\"",
  },
  11: {
    titulo: "Integração vertical",
    tempo: "1min30",
    naTela: [
      "Tópicos: \"Os sistemas da fábrica trocam dados, do sensor até a gestão\" e \"O sensor mede, o controlador lógico programável (CLP) comanda a máquina e os sistemas registram o que acontece\".",
      "Exemplo: um pedido recebido no ERP vira uma ordem acompanhada pelo MES.",
      "Pirâmide (de cima para baixo): ERP: gerencia pedidos e materiais; MES: acompanha as ordens na linha; SCADA: exibe leituras e alarmes; CLP E SENSORES: medem e controlam o processo.",
      "Setas nos dois sentidos (as informações sobem e descem).",
      "Rodapé: ISA-95, integração entre fábrica e gestão.",
    ],
    fala: [
      "Integração vertical é fazer os sistemas da fábrica trocarem dados em todos os níveis, do sensor no chão de fábrica até a gestão da empresa.",
      "Vamos contar o caminho de um pedido, de cima para baixo. O pedido chega e é registrado no ERP, que gerencia pedidos e materiais. Ele vira uma ordem de produção acompanhada pelo MES, na linha. O SCADA mostra para o operador as leituras e os alarmes. E lá embaixo, o CLP comanda a máquina usando os dados dos sensores.",
      "As setas vão nos dois sentidos: as ordens descem, e os dados do que realmente aconteceu sobem. Assim a gestão sabe em tempo real quanto foi produzido, e a produção sabe o que precisa fazer.",
    ],
    pontos: [
      "Integração vertical = do sensor até a gestão, trocando dados.",
      "ERP (pedidos/materiais) → MES (ordens na linha) → SCADA (leituras/alarmes) → CLP e sensores (medem e controlam).",
      "Informação desce (ordens) e sobe (o que aconteceu).",
      "Referência: norma ISA-95.",
    ],
    perguntas: [
      ["O que significam as siglas?", "ERP: Enterprise Resource Planning (planejamento dos recursos da empresa). MES: Manufacturing Execution System (sistema de execução da manufatura). SCADA: Supervisory Control and Data Acquisition (supervisão e aquisição de dados). CLP: Controlador Lógico Programável."],
      ["Qual a diferença entre o SCADA e o CLP?", "O CLP executa o controle da máquina, ligando e desligando saídas conforme o programa. O SCADA supervisiona: mostra telas, leituras, alarmes e históricos para o operador."],
      ["E integração horizontal?", "É a troca de dados entre setores ou empresas da mesma etapa da cadeia, como fornecedores, fábrica e clientes. A vertical é entre os níveis dentro da empresa."],
    ],
    dica: "Conte como uma história de pedido, de cima para baixo. Saiba as siglas por extenso, é uma pergunta comum.",
  },
  12: {
    titulo: "Robótica avançada",
    tempo: "1min30",
    naTela: [
      "Tópicos: \"Robôs industriais podem operar em células isoladas ou em aplicações colaborativas\" e \"Sensores ajudam a detectar peças e acompanhar o ambiente\".",
      "Diagrama: CÉLULA ISOLADA (área protegida por grade) x ROBÔ COM SENSORES (detecta peças e obstáculos).",
      "Tabela: 01 Cobot: pode trabalhar perto do operador quando a tarefa e as proteções são definidas por uma avaliação de riscos. 02 AGV: transporta materiais sem motorista por uma rota guiada. 03 Manipulador: solda, pinta e monta com precisão. 04 Drone: inspeciona estruturas e estoques do alto.",
      "Rodapé: Ministério do Trabalho (robôs colaborativos) e IFR (veículos guiados).",
    ],
    fala: [
      "Robôs industriais podem trabalhar de duas formas: em células isoladas, protegidas por grade, onde as pessoas não entram com o robô em funcionamento; ou em aplicações colaborativas, mais perto das pessoas. Os sensores ajudam o robô a detectar peças e acompanhar o ambiente.",
      "Na tabela, quatro tipos. O cobot, robô colaborativo, pode trabalhar perto do operador, mas só quando a tarefa e as proteções foram definidas por uma avaliação de riscos. O AGV é um veículo que transporta materiais sem motorista, seguindo uma rota guiada. O manipulador é o braço robótico clássico, que solda, pinta e monta com precisão. E o drone inspeciona estruturas e estoques do alto.",
    ],
    pontos: [
      "Duas formas: célula isolada (grade) ou colaborativa.",
      "Sensores = robô percebe peças e obstáculos.",
      "Cobot: perto do operador SÓ com avaliação de riscos.",
      "AGV: transporte sem motorista por rota guiada.",
      "Manipulador: solda, pinta, monta. Drone: inspeção do alto.",
    ],
    perguntas: [
      ["Cobot dispensa proteção?", "Não. Trabalhar perto de um cobot depende de uma avaliação de riscos da aplicação inteira (o robô, a ferramenta, a peça e a tarefa). Ela define as proteções, como limites de força e velocidade."],
      ["Como o AGV sabe o caminho?", "Ele segue uma rota guiada, por exemplo por faixas no piso, ímãs ou marcadores, e usa sensores para parar diante de obstáculos."],
      ["Os robôs vão tirar empregos?", "Eles assumem tarefas repetitivas ou perigosas, e surgem funções de programação, manutenção e supervisão desses equipamentos, que exigem formação técnica."],
    ],
    dica: "Reforce a segurança no cobot: \"avaliação de riscos\" é a expressão-chave. No Brasil, a segurança em máquinas é tratada pela NR-12.",
  },
  13: {
    titulo: "Tecnologias trabalhando juntas (conclusão)",
    tempo: "1min30",
    naTela: [
      "Frase: \"Neste exemplo, a fábrica usa os dados de vibração do motor para decidir quando fazer a manutenção\".",
      "Cinco passos: 01 SENSOR MEDE (o sensor conectado mede a vibração do motor); 02 REDE ENVIA (a rede da fábrica transmite as leituras); 03 NUVEM GUARDA (o histórico fica disponível para consulta); 04 ANÁLISE ORIENTA (o sistema identifica uma tendência de alta); 05 EQUIPE AGE (a manutenção inspeciona o motor e planeja a intervenção).",
    ],
    fala: [
      "Para fechar, vamos juntar tudo no exemplo do motor que acompanhou a apresentação. As tecnologias não funcionam sozinhas, elas trabalham juntas.",
      "Primeiro, o sensor conectado mede a vibração do motor: isso é Internet das Coisas. A rede da fábrica envia as leituras, protegida pela segurança digital. A nuvem guarda o histórico para consulta. A análise dos dados, o Big Data, identifica uma tendência de alta. E, por fim, a equipe de manutenção inspeciona o motor e planeja a intervenção antes da falha.",
      "Ou seja: a Indústria 4.0 não substitui as pessoas; ela dá dados melhores para a equipe decidir na hora certa.",
    ],
    pontos: [
      "Mesmo exemplo do motor do começo ao fim.",
      "Sensor mede (IoT) → rede envia (segurança) → nuvem guarda → análise orienta (Big Data) → equipe age.",
      "Mensagem final: dados ajudam as pessoas a decidir na hora certa.",
    ],
    perguntas: [
      ["Onde entram as outras tecnologias nesse exemplo?", "A integração vertical leva o alerta até o planejamento (MES/ERP) para programar a parada; a manufatura digital permite simular a intervenção; uma peça impressa em 3D e validada pode servir de reposição; e um robô ou drone pode ajudar na inspeção."],
      ["Qual a principal vantagem disso para a empresa?", "Evitar paradas inesperadas: a manutenção é feita na hora planejada, com a peça disponível, reduzindo custo e tempo parado."],
    ],
    dica: "Ao citar cada passo, você pode olhar ou apontar para o colega que apresentou aquela tecnologia. Fecha bem a apresentação do grupo.",
    transicao: "Siga direto para o slide 14 (fontes), que também é seu.",
  },
  14: {
    titulo: "Fontes",
    tempo: "30s",
    naTela: [
      "Artigos científicos: LIMA e GOMES (2020), Revista Brasileira de Inovação, \"Conceitos e tecnologias da Indústria 4.0: uma análise bibliométrica\"; TESSARINI e SALTORATO (2018), Revista Produção Online, \"Impactos da indústria 4.0 na organização do trabalho\".",
      "CNI: Sondagem Especial nº 83, \"Indústria 4.0: cinco anos depois\" (abr. 2022).",
      "Entrevista de Rafael Lucchesi (SENAI) à Agência de Notícias da Indústria (2018) e a matéria \"69% das indústrias brasileiras fazem uso de tecnologia digital\" (2022).",
      "Referências no formato ABNT, com links. As fontes técnicas de cada tecnologia (NIST, CISA, ISA-95, Ministério do Trabalho, IFR, Departamento de Energia dos EUA) estão no rodapé de cada slide.",
    ],
    fala: [
      "Estas são as fontes que usamos: dois artigos científicos brasileiros sobre Indústria 4.0, a sondagem da CNI de onde vieram os dados de 48% e 69%, e uma entrevista e uma matéria da Agência de Notícias da Indústria.",
      "As referências técnicas de cada tecnologia estão no rodapé de cada slide, e quem quiser conferir o gráfico pode abrir a sondagem original da CNI.",
      "Agora vamos para a parte prática: a simulação. O Ícaro abre e opera o painel, e cada um de nós apresenta as rodadas das tecnologias que explicou.",
    ],
    pontos: [
      "Dois artigos científicos + CNI + entrevista e matéria da Agência de Notícias da Indústria.",
      "Fontes técnicas no rodapé de cada slide.",
      "Passar a palavra para o Ícaro abrir a simulação.",
    ],
    perguntas: [
      ["Por que usar fontes estrangeiras (NIST, CISA)?", "São órgãos de referência que publicam definições e boas práticas técnicas de acesso aberto. Os dados sobre o Brasil vêm da CNI e dos artigos brasileiros."],
    ],
    dica: "Não leia as referências inteiras: diga os tipos de fonte e passe para a simulação.",
    transicao: "\"Agora o Ícaro vai abrir a simulação com vocês.\" Depois da rodada 1, as rodadas 2 e 3 são suas.",
  },
};

/** Simulação dividida por rodada (cada rodada com quem apresentou as tecnologias dela); Ícaro opera o painel.
 *  Baseado em shared/content/scenarios.json e docs/ROTEIRO-DEMONSTRACAO.md. */
export const SIMULACAO = {
  tempo: "15 a 20 min",
  operador: "icaro",
  intro: "Depois das fontes, a turma, dividida em equipes, decide pelo celular o que fazer em 5 situações de uma fábrica virtual. Cada equipe tem a própria fábrica e os próprios pontos; o telão mostra a fábrica principal com a decisão mais votada. Cada rodada é apresentada por quem explicou as tecnologias dela, e o Ícaro opera o painel (os botões) em todas.",
  papeis: [
    "Ícaro (painel): clica nos botões em todas as rodadas (iniciar, abrir votação, revelar, consequências, explicação, placar e próxima) e faz a abertura da simulação.",
    "Responsável pela rodada: quando a fábrica pausa, explica o problema para a turma; depois da revelação, comenta as consequências e a opção recomendada, ligando com o slide que apresentou.",
    "Quem não está com a rodada: circula entre as equipes e ajuda quem não conseguiu entrar ou votar.",
    "Combinem um sinal com o Ícaro (por exemplo, um aceno) para ele avançar o painel quando quem fala terminar.",
  ],
  abertura: "Agora vocês vão aplicar o que vimos. Em cada rodada a fábrica vai funcionar até aparecer um problema. Ela pausa, vocês discutem em equipe e votam pelo celular. Depois mostramos as consequências de cada escolha e qual tecnologia ajudaria. Cada um de nós vai apresentar as rodadas das tecnologias que explicou. Ganha quem tomar as melhores decisões nas cinco rodadas.",
  passos: [
    "Antes da apresentação: sala criada no painel do apresentador (/sala), telão no projetor (Win + P → Estender, F11) e o slide 1 (QR Code) no telão enquanto as equipes entram.",
    "Clique em Iniciar simulação. A fábrica anima e o indicador do problema sobe; nas rodadas 2 a 5 dá para usar ⏩ Avançar ao crítico para ganhar tempo.",
    "No limite crítico a simulação pausa sozinha: o responsável pela rodada explica o problema.",
    "Clique em Abrir votação. As equipes escolhem e confirmam no celular; o telão mostra só quantas já votaram, sem as escolhas.",
    "Com todos os votos, clique em Revelar decisões e depois em Mostrar consequências. Cada celular mostra a consequência e os pontos da própria equipe.",
    "Clique em Exibir explicação: o responsável comenta a opção recomendada e as tecnologias envolvidas.",
    "Nas rodadas 1 a 4: Mostrar placar e Próxima simulação. Na 5ª: Finalizar e ranking.",
    "No ranking final, o Ícaro anuncia a equipe vencedora e o grupo agradece junto, com a lição geral: dados ajudam a decidir antes de o problema virar prejuízo.",
  ],
  rodadas: [
    {
      n: 1, dono: "icaro", titulo: "Superaquecimento da CNC-01",
      pausa: "A CNC-01, a máquina que faz as peças principais, está esquentando além do normal: a temperatura saiu de cerca de 58 °C e chegou perto de 98 °C, e a vibração subiu junto. Tem um lote urgente em produção. O que vocês fazem com a máquina?",
      pergunta: "Como agir na CNC-01 com um lote urgente em produção?",
      opcoes: "A) Reduzir o ritmo e acompanhar · B) Manter o ritmo e checar o sensor depois · C) Acionar a manutenção e terminar o lote · D) Pausar a usinagem e inspecionar",
      recomendada: "D) Pausar a usinagem e inspecionar a CNC-01",
      porque: "Temperatura e vibração subindo juntas são dois sinais independentes: apontam para uma causa física (no cenário, refrigeração com filtro entupido e pouco fluido). Uma parada curta e planejada, de cerca de 40 min, custa muito menos que uma quebra do eixo-árvore. Isso é manutenção preditiva.",
      ligar: "IoT (os sensores perceberam antes), nuvem (histórico da máquina) e Big Data (o padrão dos dois sinais). Slides 5, 6 e 7.",
      paraTurma: "O que aconteceria se ninguém estivesse olhando o painel? (A temperatura continuaria subindo até a máquina travar sem aviso, com reparo de vários dias.)",
    },
    {
      n: 2, dono: "victor", titulo: "Falta de materiais",
      pausa: "O almoxarifado está ficando sem barras de alumínio: o estoque caiu de cerca de 86% para menos de 10% e os pedidos pendentes passaram de 4 para mais de 35. Entrou um pedido grande e vendas não avisou o planejamento a tempo. E agora?",
      pergunta: "Como atender o pedido urgente com estoque abaixo do mínimo?",
      opcoes: "A) Comprar um lote extra para hoje · B) Priorizar o pedido e coordenar a reposição · C) Consumir a reserva e adiar a compra · D) Manter a sequência e aguardar a entrega",
      recomendada: "B) Priorizar o pedido e coordenar a reposição",
      porque: "O estoque cobre parte do pedido e a entrega regular pode chegar no prazo. Reorganizar a produção atende o cliente urgente com menor custo; a compra urgente sai cerca de 40% mais cara. A falta não foi de dinheiro, foi de informação.",
      ligar: "Integração vertical: com ERP e MES trocando dados, o pedido grande teria atualizado a previsão de compra na hora. Slide 11 (e nuvem, slide 5).",
      paraTurma: "Quem deveria ter sido avisado quando o pedido grande chegou? (Compras e o planejamento da produção.)",
    },
    {
      n: 3, dono: "victor", titulo: "Produtos defeituosos",
      pausa: "A câmera de inspeção começou a reprovar peças: a taxa de defeitos subiu de menos de 1% para cerca de 11%. As peças estão saindo com diâmetro maior que o especificado, e o lote está prestes a sair. Por onde vocês começam?",
      pergunta: "Com o lote prestes a sair, por onde começar a investigação?",
      opcoes: "A) Separar as reprovadas e manter a linha · B) Ampliar a inspeção e manter os parâmetros · C) Reter o lote e checar a ferramenta da CNC-01 · D) Recalibrar a câmera e manter a produção",
      recomendada: "C) Reter o lote e checar a ferramenta da CNC-01",
      porque: "Os defeitos vêm sempre da mesma máquina, e a mesma câmera aprova as peças da CNC-02: então o problema não é a câmera. O desvio cresce aos poucos, o que combina com desgaste da ferramenta. Descartar peças trata o sintoma; corrigir o processo trata a causa.",
      ligar: "Robótica e sensores (a inspeção automática por câmera), manufatura digital e Big Data (cruzar os dados para achar a máquina). Slides 12, 9 e 7.",
      paraTurma: "Produzir rápido adianta se as peças saem com defeito? (Não: produtividade de verdade é produzir rápido e certo.)",
    },
    {
      n: 4, dono: "francisco", titulo: "Peça de reposição indisponível",
      pausa: "A engrenagem do trocador de ferramentas da CNC-02 quebrou. Sem ela a máquina não troca ferramentas e fica parada. O modelo é antigo e o fabricante não produz mais essa peça. A oficina tem uma impressora 3D. O que fazer?",
      pergunta: "Como reduzir a parada da CNC-02 e manter a qualidade?",
      opcoes: "A) Produzir em 3D e validar a peça · B) Importar a peça original e aguardar · C) Usar a peça de outra máquina e testar · D) Imprimir em 3D e instalar sem testes",
      recomendada: "A) Produzir em 3D e validar a peça para o uso",
      porque: "Neste cenário, a peça impressa atende aos requisitos técnicos e reduz a parada sem tirar outra CNC de produção. A opção D é a armadilha: imprimir sem validar pode causar falha ou acidente. A peça original funciona, mas a espera é longa.",
      ligar: "Manufatura aditiva (a impressão 3D) e manufatura digital (o modelo da peça no computador). Slides 10 e 9.",
      paraTurma: "Em que condição a peça impressa pode ser liberada? (Só depois de a equipe técnica verificar que ela atende aos requisitos da aplicação.)",
    },
    {
      n: 5, dono: "francisco", titulo: "Incidente de segurança digital",
      pausa: "O servidor MES, que controla as ordens de produção, está recebendo mais de 140 tentativas de acesso por minuto e ficou lento. Um funcionário caiu num e-mail falso e digitou a senha num site falso. Qual é a primeira ação?",
      pergunta: "Qual ação inicial contém o incidente com menor impacto?",
      opcoes: "A) Trocar as senhas e manter os serviços · B) Interromper toda a comunicação da fábrica · C) Restaurar o servidor pelo backup · D) Isolar o segmento e acionar o plano de resposta",
      recomendada: "D) Isolar o segmento e acionar o plano de resposta",
      porque: "Os sinais se concentram em um trecho da rede: isolando só esse segmento, o ataque é contido sem parar a fábrica inteira. Trocar só as senhas não basta, porque o invasor pode já estar dentro da rede. Incidente pede plano, não improviso.",
      ligar: "Segurança digital: redes separadas, treinamento contra e-mails falsos e backup testado. Slide 8 (e integração, slide 11, porque o MES foi o alvo).",
      paraTurma: "Como uma senha vazada pode parar uma fábrica? (Com ela o invasor entra como funcionário e pode travar o MES: o ataque digital vira parada física.)",
    },
  ],
  problemas: [
    ["Celular de uma equipe perdeu a conexão", "Ele reconecta sozinho; se recarregar a página, a equipe continua a mesma."],
    ["Equipe trocou de celular", "Painel → Gerenciar equipes → Trocar celular → código de 6 dígitos no aparelho novo."],
    ["Uma equipe não votou", "Encerre a votação mesmo assim; a equipe fica com 0 ponto na rodada."],
    ["Precisa repetir a rodada", "↺ Reiniciar cenário (descarta votos e pontos da rodada)."],
    ["Telão fechou", "Abra de novo /telao/<código>: ele volta ao estado atual."],
    ["Sem internet", "Use o modo ensaio (/ensaio) com o telão espelhado."],
  ],
};

/** Resumo do básico de cada slide (para os colegas conseguirem cobrir). */
export const BASICO = {
  2: { ideia: "Capa: apresentar o grupo, a turma e o tema.", chaves: ["Tema: Tecnologias Habilitadoras da Indústria 4.0 (oito tecnologias).", "Equipe: Ícaro, Victor e Francisco; professor Anderson de Candido Vieira.", "Avisar que no final tem simulação pelo celular."] },
  14: { ideia: "Fontes usadas na apresentação.", chaves: ["Dois artigos científicos brasileiros (Lima e Gomes, 2020; Tessarini e Saltorato, 2018).", "Sondagem Especial 83 da CNI (dados de 48% e 69%) e matéria e entrevista da Agência de Notícias da Indústria.", "Fontes técnicas de cada tecnologia no rodapé dos slides."] },
  3: { ideia: "Indústria 4.0 é a fábrica conectada: máquinas, sistemas e pessoas trocam dados e a produção passa a ser guiada por dados (quarta revolução industrial).", chaves: ["CNI (Sondagem Especial 83): 48% das indústrias usavam ao menos uma tecnologia digital em 2016 e 69% em 2021.", "Diferença de 21 pontos percentuais.", "A pesquisa avaliou 10 tecnologias em 2016 e 18 em 2021."] },
  4: { ideia: "Tabela com as 8 tecnologias e para que serve cada uma.", chaves: ["Nuvem, IoT, Big Data (Ícaro).", "Segurança digital, manufatura digital, manufatura aditiva (Francisco).", "Integração vertical, robótica avançada (Victor).", "Exemplo-guia: sensor no motor enviando dados para a manutenção."] },
  5: { ideia: "Nuvem é armazenar e processar dados sob demanda pela rede.", chaves: ["Fluxo: fábrica (sensores) → nuvem → acesso pelo celular ou PC.", "Relatórios acessados de longe; capacidade que cresce quando precisa; histórico para comparar turnos e máquinas.", "Fonte: NIST."] },
  6: { ideia: "IoT é ligar máquinas e sensores na rede para enviar dados aos sistemas.", chaves: ["Motor → sensor de vibração → rede → sistema → alerta.", "Vibração subindo = investigar o rolamento antes da falha.", "Isso é manutenção preditiva (pela condição do equipamento)."] },
  7: { ideia: "Big Data é tratar e analisar grandes quantidades de dados para encontrar padrões.", chaves: ["Volume: milhares de medições por turno.", "Velocidade: leituras várias vezes por segundo.", "Variedade: leituras, fotos e registros de manutenção."] },
  8: { ideia: "Quanto mais coisa conectada, mais portas para um ataque; uma invasão pode parar a produção ou vazar projetos.", chaves: ["Firewall separando a rede externa da rede da fábrica (CLPs).", "Checklist: redes separadas, acesso mínimo com senha forte, backup com teste de restauração, sistemas atualizados, pessoas treinadas.", "Fonte: CISA."] },
  9: { ideia: "Manufatura digital usa software para planejar, simular e acompanhar a produção.", chaves: ["Gêmeo digital: modelo virtual que acompanha o equipamento real por dados.", "Comissionamento virtual: validar a máquina em simulação antes.", "Realidade aumentada: passo a passo da manutenção sobre o equipamento."] },
  10: { ideia: "Subtrativa tira material (torno, fresa); aditiva constrói camada por camada (impressão 3D).", chaves: ["Parte de um modelo no computador.", "Usos: protótipos, gabaritos e peças de reposição sob demanda, com validação.", "Materiais: plásticos, resinas e metais."] },
  11: { ideia: "Integração vertical liga o chão de fábrica aos sistemas de gestão.", chaves: ["ERP: pedidos e materiais. MES: ordens na linha. SCADA: leituras e alarmes. CLP e sensores: medem e controlam.", "Pedido no ERP vira ordem no MES; as ordens descem e os dados sobem.", "Referência: ISA-95."] },
  12: { ideia: "Robôs podem operar em células isoladas ou em aplicações colaborativas, com sensores percebendo peças e o ambiente.", chaves: ["Cobot: perto do operador só com avaliação de riscos.", "AGV: transporta material sem motorista por rota guiada.", "Manipulador: solda, pinta e monta. Drone: inspeciona do alto."] },
  13: { ideia: "Conclusão: as tecnologias trabalham juntas no exemplo do motor.", chaves: ["Sensor mede → rede envia → nuvem guarda → análise orienta → equipe age.", "A fábrica usa os dados de vibração para decidir quando fazer a manutenção.", "Os dados ajudam as pessoas a decidir; não as substituem."] },
};

export const PERGUNTAS_GERAIS = [
  ["Qual a diferença entre automação (3ª revolução) e Indústria 4.0?", "Na automação as máquinas são controladas por CLPs, muitas vezes isoladas. Na Indústria 4.0 elas também estão conectadas e compartilham dados com outros sistemas e pessoas, para decidir melhor."],
  ["Qual tecnologia é mais importante?", "Nenhuma sozinha: o exemplo do motor mostra que o valor vem de elas trabalharem juntas (sensor, rede, nuvem, análise e equipe)."],
  ["Como isso afeta o técnico em eletromecânica?", "Ele passa a lidar com sensores, redes, CLPs, dados de manutenção e robôs; precisa saber instalar, interpretar dados e manter esses equipamentos com segurança."],
  ["Uma pequena empresa consegue aplicar isso?", "Sim, aos poucos. Dá para começar com poucos sensores em equipamentos críticos e usar serviços em nuvem pagos conforme o uso."],
];

export const GLOSSARIO = [
  ["CLP", "Controlador Lógico Programável: comanda a máquina conforme um programa."],
  ["SCADA", "Sistema de supervisão: mostra leituras, alarmes e históricos ao operador."],
  ["MES", "Sistema que acompanha a execução das ordens de produção na linha."],
  ["ERP", "Sistema de gestão da empresa: pedidos, materiais, compras, finanças."],
  ["IoT", "Internet das Coisas: equipamentos e sensores conectados à rede."],
  ["Manutenção preditiva", "Intervir com base na condição real do equipamento, antes da falha."],
  ["Gêmeo digital", "Modelo virtual atualizado com dados do equipamento real."],
  ["Comissionamento virtual", "Testar máquina e programa em simulação antes da partida real."],
  ["Firewall", "Controla o tráfego entre redes, liberando só o permitido."],
  ["Cobot", "Robô colaborativo, que pode atuar perto de pessoas com avaliação de riscos."],
  ["AGV", "Veículo guiado automaticamente, sem motorista."],
  ["p.p.", "Pontos percentuais: diferença entre duas porcentagens."],
];

export const CHECKLIST = [
  "Ensaiar a sua parte em voz alta pelo menos duas vezes, cronometrando.",
  "Ler o resumo das partes dos colegas (seção 4) para conseguir cobrir se alguém faltar ou travar.",
  "Combinar quem passa o slide (controle remoto do simulador ou teclado) e as frases de transição.",
  "Antes de começar: sala criada, telão no projetor e QR Code testado com um celular (responsável: Ícaro).",
  "Saber explicar o exemplo do motor do começo ao fim: ele aparece na sua parte e na conclusão.",
  "Saber de onde vem cada informação (fonte no rodapé de cada slide e slide 14).",
  "Falar olhando para a turma, não para a tela; apontar para os diagramas.",
];

/** Exemplos de serviços e produtos de mercado, por slide (não aparecem nos slides). */
export const EXEMPLOS = {
  5: ["No dia a dia: Google Drive e OneDrive.", "Em empresas: AWS, Microsoft Azure e Google Cloud."],
  6: ["AWS IoT Core e Azure IoT Hub: serviços que recebem os dados enviados por sensores e equipamentos."],
  7: ["Google BigQuery: consulta grandes volumes de dados.", "Microsoft Power BI: transforma dados em painéis e gráficos."],
  8: ["Verificação em duas etapas nas contas.", "Firewall entre redes e backup em nuvem."],
  9: ["Siemens Tecnomatix: software de simulação de fábrica e de linhas de produção."],
  10: ["Impressoras 3D e programas fatiadores, como o UltiMaker Cura, que prepara o modelo para impressão."],
  11: ["ERP: SAP e TOTVS.", "SCADA: Siemens WinCC."],
  12: ["Cobots: Universal Robots.", "Drones usados em inspeção: DJI."],
};
