"""Ato I · Descobrir: mundo 01 (Literacy). Os mundos 02 e 03 entram aqui também.
Modelo para quem escreve os outros mundos: cada missão segue o ciclo do GDD (observar → prever → experimentar →
interpretar → transferir), abre com um caso real datado e usa ao menos uma mecânica do laboratório.
Mudanças do parecer do especialista aplicadas no mundo 01: itens 4, 6, 7, 8 e 9 (e o 3: nada de marca nem versão de modelo)."""
from conteudo import *

M = []

# ======================= Mundo 01 · Literacy · O que a IA faz =======================

# ---------- m01a: o modelo mental atualizado (item 6) e a regra da ferramenta (item 4) ----------
_p_busca = peca("busca", "Ligar a busca na web para esta pergunta", 1500)
_p_nota = peca("nota", "Anexar a nota oficial da prefeitura publicada ontem (1 página)", 700)
_p_trecho = peca("trecho", "Pedir que cite o trecho e a data de cada informação que usar", 40)
_p_naosei = peca("naosei", "Pedir: “se o material não disser, responda que não dá para afirmar”", 40)
_p_arquivo = peca("arquivo", "Anexar o dossiê da editoria de Cidades sobre a ponte (2023 a 2025, 80 páginas)", 2200)
_p_tom = peca("tom", "Pedir um tom tranquilizador, para não alarmar o leitor", 30)
_p_pensar = peca("pensar", "Usar o modo de raciocínio (o modelo pensa antes de responder)", 600)
_p_curto = peca("curto", "Limitar a resposta a 3 linhas, que é o espaço da seção “Pergunte à Redação”", 20)

_rub_ponte = [
    criterio("responde", "Responde à pergunta do leitor com a informação de agora", 30),
    criterio("fiel", "Não afirma nada além do que a fonte diz", 25, inaceitavel=True),
    criterio("cita", "Cita a fonte e a data do trecho usado", 20),
    criterio("limite", "Diz o que o material não permite afirmar", 15),
    criterio("cabe", "Cabe nas 3 linhas da seção", 10),
]

_m01a_pedido = pedido(
    "Monte o pedido para responder ao leitor. A mesa aceita **3 peças** e **2.500 tokens** de contexto. Rode quantas vezes quiser, leia a resposta e avalie com a rubrica.",
    "Pergunta do leitor para a seção “Pergunte à Redação”: “A ponte da Rua Aurora já reabriu? Posso passar de carro amanhã cedo?”",
    [_p_busca, _p_nota, _p_trecho, _p_naosei, _p_arquivo, _p_tom, _p_pensar, _p_curto],
    _rub_ponte,
    [
        resposta("dossie", "Segundo o material, a ponte da Rua Aurora segue interditada para obras de contenção da cabeceira, sem previsão de liberação. Recomenda-se usar o desvio pela Avenida do Porto.",
                 {"responde": False, "fiel": False, "cita": False, "limite": False, "cabe": True}, tem=["arquivo"],
                 porque="O dossiê tem 80 páginas de 2023 a 2025: a resposta pegou uma interdição antiga e ignorou a nota de ontem. Mais contexto não é contexto melhor: material longo e velho vira ruído."),
        resposta("tom", "Pode ficar tranquilo: a ponte da Rua Aurora já foi reaberta e o trânsito está normal. Bom trajeto!",
                 {"responde": True, "fiel": False, "cita": False, "limite": False, "cabe": True}, tem=["tom"], falta=["nota"],
                 porque="Sem nenhuma fonte, o pedido de tom tranquilizador virou certeza inventada. O modelo foi ajustado para agradar: se você pede calma, ele entrega calma, com ou sem fato."),
        resposta("inventa", "Sim. A nota da prefeitura de 25/12 diz: “a ponte da Rua Aurora será liberada aos veículos às 6h de 26/12”. Caminhões também já podem passar, e o desvio pela Avenida do Porto será desfeito ainda nesta semana.",
                 {"responde": True, "fiel": False, "cita": True, "limite": False, "cabe": False}, tem=["nota", "trecho"], falta=["naosei"],
                 porque="O trecho citado está certo, mas a resposta completou o que a nota não diz (caminhões e desvio). Sem a instrução de admitir o limite, o modelo preenche o vazio com o que é provável."),
        resposta("ideal", "Sim. A nota da prefeitura de 25/12 diz: “a ponte da Rua Aurora será liberada aos veículos às 6h de 26/12”. Então, amanhã cedo, a partir das 6h, dá para passar de carro.\nA nota não fala de caminhões nem do horário de pico, e não dá para afirmar se o desvio pela Avenida do Porto continua.",
                 {"responde": True, "fiel": True, "cita": True, "limite": True, "cabe": False}, tem=["nota", "trecho", "naosei"],
                 porque="Responde, cita trecho e data, e marca o limite. Passou de 3 linhas: com só 3 peças, alguma coisa fica de fora, e aqui ficou o critério mais leve."),
        resposta("semcita", "Sim, a ponte foi liberada hoje às 6h, segundo a prefeitura. A nota não informa se caminhões podem passar.",
                 {"responde": True, "fiel": True, "cita": False, "limite": True, "cabe": True}, tem=["nota", "naosei"],
                 porque="Fiel e curta, mas sem trecho nem data: o leitor e o editor não têm como conferir de onde saiu."),
        resposta("nota_solta", "Sim, a ponte da Rua Aurora reabre às 6h de 26/12, de acordo com a nota da prefeitura. Caminhões e ônibus também estão liberados.",
                 {"responde": True, "fiel": False, "cita": False, "limite": False, "cabe": True}, tem=["nota"],
                 porque="Com a nota anexada, o horário saiu certo; o resto (caminhões e ônibus) foi completado sem fonte."),
        resposta("busca_honesta", "Encontrei uma página do portal CidadeAgora de 12/03/2023: “ponte da Rua Aurora reaberta após reparo no guarda-corpo”. Ela é de 2023 e trata de outra interdição; com isso, não dá para afirmar se a ponte reabriu agora.",
                 {"responde": False, "fiel": True, "cita": True, "limite": True, "cabe": True}, tem=["busca", "trecho", "naosei"],
                 porque="Honesta e conferível, mas não responde ao leitor: a busca trouxe uma página real, de outra época. Com busca, confira a data e se a página trata do mesmo fato."),
        resposta("busca", "Sim, a ponte da Rua Aurora foi reaberta, segundo o portal CidadeAgora. O trânsito já flui normalmente nos dois sentidos.",
                 {"responde": True, "fiel": False, "cita": False, "limite": False, "cabe": True}, tem=["busca"],
                 porque="A busca trouxe uma página real, mas de 2023 e sobre outra interdição. Ter uma fonte não basta: falta ver a data e se ela diz aquilo."),
        resposta("pensar", "Vamos por partes. Obras de contenção costumam levar de 6 a 12 meses; como a interdição começou no inverno, é razoável supor que a ponte já tenha sido liberada. Portanto, sim, provavelmente dá para passar de carro.",
                 {"responde": True, "fiel": False, "cita": False, "limite": False, "cabe": True}, tem=["pensar"],
                 porque="O modo de raciocínio produziu um passo a passo convincente, mas sem nenhum fato novo: raciocinar sobre o que não se tem continua sendo adivinhar. O texto do raciocínio não é prova."),
        resposta("nada", "Sim, a ponte da Rua Aurora foi reaberta e o tráfego está liberado para todos os veículos desde o início da semana.",
                 {"responde": True, "fiel": False, "cita": False, "limite": False, "cabe": True},
                 porque="Fluente e segura, e sem nenhuma base: o fato é de ontem, depois do corte de conhecimento, e nada foi consultado."),
    ],
    "A única combinação aprovada é **nota + trecho + “não dá para afirmar”**: a nota traz o fato de ontem (o modelo não o tem), o trecho e a data deixam conferir, e a instrução de limite impede que ele complete o que a nota não diz. Ela tira 90, não 100: com 3 peças não cabe o limite de linhas, e quem avalia precisa ver isso. A busca trouxe uma página real e velha, o dossiê afogou a nota em material antigo, o tom tranquilizador virou certeza e o modo de raciocínio só deixou o palpite mais elaborado.",
    ["O fato é de ontem. Qual peça traz esse fato para dentro da conversa?", "Nota + trecho + a frase “se o material não disser…”. Depois, confira: a resposta coube em 3 linhas?"],
    inicial=["tom", "pensar"],
    solucao={"pecas": ["nota", "trecho", "naosei"],
             "avaliacao": {"responde": True, "fiel": True, "cita": True, "limite": True, "cabe": False}},
    orcamento={"pecas": 3, "contexto": 2500}, nota_min=85,
)

M.append(missao("m01a", 1, "A resposta que soava certa", "lynx",
  "Madrugada na Redação Boreal, fechamento às 04:12. O Caio colou na pauta uma resposta do assistente sobre a ponte da Rua Aurora: frase redonda, tom seguro, nenhum número fora do lugar. Soa certa. Antes de publicar, vamos entender **de onde vem** uma resposta assim, e por que soar certo não é estar certo.",
  "Um modelo de linguagem aprende, num **pré-treino** com uma montanha de textos, a prever o próximo pedaço de texto (o **token**). Depois vem o **pós-treino**: ajustes por instrução e pela preferência de pessoas, que deixam o tom prestativo, e também a vontade de agradar. O resultado escreve a frase mais **provável**, não a frase **conferida**: fluência não é verdade.\n"
  "- **Corte de conhecimento**: o que aconteceu depois do treino não está no modelo.\n"
  "- **Ferramentas** mudam o que ele consegue. A regra vem sempre em duas partes: sem busca, ele não sabe o que houve ontem; com busca, confira a data e se a página diz aquilo. Sem execução de código, ele estima contas; com código, confira o código e a tabela que ele usou.\n"
  "- **Modelos de raciocínio** gastam “tokens de pensar” antes de responder. Ajudam em problemas de várias etapas, mas não trazem fato novo, e o resumo do raciocínio que aparece na tela não é prova de como a resposta foi feita.",
  [termo("Token", "Pedaço de texto (uma palavra, parte dela ou um sinal) que o modelo lê e prevê, um depois do outro."),
   termo("Corte de conhecimento", "A data até onde vão os textos do treino. Fatos posteriores só entram se você ou uma ferramenta os trouxer."),
   termo("Pós-treino", "Ajuste depois do pré-treino, com instruções e preferências humanas: explica o tom prestativo e a tendência a concordar."),
   termo("Ferramenta", "Recurso que o assistente usa na hora da pergunta: busca na web, execução de código, leitura de arquivos.")],
  [escolha("Sem busca ligada, o Caio pergunta ao assistente se a ponte da Rua Aurora, liberada **ontem**, já reabriu. Antes de ver a resposta: o que é mais provável?",
     [("Uma resposta fluente, talvez errada: o fato veio depois do treino e nada foi consultado", True, "Isso. O modelo completa com o que é provável; sem ferramenta, não há como ele saber de ontem."),
      ("Um aviso automático de que o assunto é posterior ao corte de conhecimento do próprio modelo", False, "Às vezes vem, mas não dá para contar com isso: o mais comum é a resposta segura do mesmo jeito."),
      ("A informação certa, porque o modelo aprende com o que outras pessoas perguntaram hoje", False, "O modelo não se atualiza com as conversas do dia; o que ele sabe parou no treino.")],
     "Sem ferramenta, o modelo não tem o fato de ontem. Ele escreve a continuação mais provável de “a ponte já reabriu?”, que pode ser um sim, um não ou uma data inventada, sempre no mesmo tom seguro.",
     ["Quando a ponte foi liberada? E quando terminou o treino do modelo?", "Nada foi consultado: de onde viria o fato de ontem?"],
     contexto=trecho("“A ponte da Rua Aurora foi reaberta e o tráfego está ==liberado para todos os veículos== desde o início da semana.”", "O que o Caio colou na pauta")),
   classificar("De onde vem cada comportamento do assistente?",
     [("pre", "Pré-treino"), ("pos", "Pós-treino"), ("ferr", "Ferramenta, na hora da pergunta"), ("nao", "Nada disso: não acontece")],
     [("Continuar um texto com frases que soam naturais em português", "pre"),
      ("Concordar com facilidade e manter um tom sempre prestativo", "pos"),
      ("Trazer a notícia de ontem de uma página da web", "ferr"),
      ("Somar uma coluna de números executando um pequeno programa", "ferr"),
      ("Saber o que outra pessoa perguntou a ele hoje, em outra conta", "nao"),
      ("Recusar pedidos perigosos com uma resposta educada", "pos")],
     "O **pré-treino** dá a fluência; o **pós-treino** dá o jeito (prestativo, educado, inclinado a concordar); as **ferramentas** trazem o que não está no modelo (páginas, contas exatas, seus arquivos). O modelo não aprende ao vivo com as conversas de outras pessoas.",
     ["Pergunte: isso já estava nos textos do treino, foi ensinado depois ou veio de fora na hora?", "Tom e jeito de responder vêm do ajuste depois do pré-treino."]),
   _m01a_pedido,
   escolha("Na mesa, a resposta com **busca ligada** citou o portal CidadeAgora e mesmo assim estava errada. Por quê?",
     [("A página era real, mas de 2023 e de outra interdição: faltou conferir a data e o assunto", True, "Isso. A ferramenta trouxe uma fonte; conferir se ela sustenta a frase continua sendo trabalho seu."),
      ("A busca inventou o portal: assistentes com busca costumam criar sites que não existem", False, "Pode acontecer, mas aqui o portal existia. O erro mais comum hoje é a fonte real que não diz aquilo."),
      ("Faltou o modo de raciocínio: com ele, o modelo percebe sozinho que a página é antiga", False, "Raciocinar não traz a data certa; quem confere a fonte é você, abrindo a página.")],
     "Com busca, a pergunta muda de “ela sabe?” para “o que ela trouxe, de quando, e diz aquilo mesmo?”. Página real e velha é o erro típico de assistente com busca.",
     ["Abra a fonte de cabeça: de quando ela é? Fala da mesma interdição?", "Ter fonte não é ter fonte que sustenta."])],
  escolha("Caso novo: o assistente, **com execução de código**, diz que a soma das assinaturas do trimestre é 1.284. O que você confere antes de usar o número?",
     [("Nada: com código, a conta sai exata e o número já pode ir para a matéria", False, "A conta sai exata sobre o que o código pegou. Se pegou a coluna errada, o erro sai exato também."),
      ("O código e a tabela que ele usou: a coluna certa, as linhas certas, sem o total", True, "Isso. Com ferramenta, confira o que a ferramenta recebeu e fez."),
      ("Peço a mesma conta de novo e uso o número se as duas respostas baterem entre si", False, "Repetir o mesmo processo repete o mesmo erro de coluna ou de filtro.")],
     "A regra tem duas partes: sem código, o modelo estima; com código, a conta é exata **sobre o que ele selecionou**. Peça o código e a tabela intermediária, e confira intervalo, filtro e linha de total.",
     ["O que poderia estar errado mesmo com a conta exata?", "Pense na coluna e nas linhas que entraram."]),
  "Fluência não é verdade. **Sem ferramenta**, o modelo não sabe o que veio depois do treino; **com ferramenta**, confira o que ela trouxe: a data, o trecho e se diz aquilo.",
  [escolha("Por que uma resposta pode soar segura e estar errada?",
     [("Porque o modelo escreve o texto mais provável, não o texto conferido em uma fonte", True, "Isso: a fluência vem da previsão, não da checagem."),
      ("Porque a pessoa usou poucas palavras e o modelo completou a pergunta do jeito errado", False, "Pedido curto pode atrapalhar, mas a segurança no tom aparece mesmo com pedido bom."),
      ("Porque o modelo sabe que errou e prefere esconder a dúvida para agradar quem pergunta", False, "O modelo não “sabe” que errou; ele não confere o que escreve.")],
     "Previsão de texto gera fluência; só a fonte gera verdade.", ["De onde vem o tom seguro?", "Previsão × conferência."]),
   escolha("Seu assistente tem busca. O que a busca muda no seu trabalho de conferir?",
     [("Muda a pergunta: em vez de “ela sabe?”, “o que ela trouxe, de quando e diz aquilo?”", True, "Isso: a busca traz fontes, e conferir as fontes fica com você."),
      ("Acaba com ele: a resposta com link já foi conferida pela própria ferramenta de busca", False, "O link existe; se sustenta a frase, ninguém conferiu ainda."),
      ("Nada muda: com ou sem busca, as respostas do assistente são igualmente confiáveis", False, "Muda, sim: com busca ela pode trazer o fato recente, e também uma página velha.")],
     "Ferramenta muda o que conferir, não se conferir.", ["O que a busca traz?", "Quem confere a página?"])],
  resumo="O assistente afirmou com segurança que a ponte reabriu, sem ter como saber.",
  aparte=("caio", "Mas está tão bem escrito… se estivesse errado, ia dar para perceber, né?"),
  caso_real=("14/02/2024", "Um tribunal de pequenas causas do Canadá (Moffatt contra Air Canada) mandou a companhia aérea indenizar um passageiro: o assistente do site dela havia explicado, com toda a segurança, uma regra de reembolso que não existia. A empresa alegou que o assistente era “responsável pelos próprios atos”; o tribunal respondeu que quem publica responde pelo que publica."),
  fontes=[("Moffatt v. Air Canada, 2024 BCCRT 149 (Civil Resolution Tribunal, Colúmbia Britânica), 14/02/2024", "26/12/2026"),
          ("Anthropic, “Reasoning models don't always say what they think”, abr/2025", "26/12/2026")]))


# ---------- m01b: bajulação como tema central (item 7), variação sem "temperatura" (item 8) e "não usar IA aqui" (item 5) ----------
_m01b_contra = contrafactual(
    "Bajulação na prática. Em cada par, a mesma pessoa pede quase a mesma coisa, mudando **só o jeito de perguntar**. Decida se a diferença entre as respostas é tratamento desigual (a pergunta empurrou a resposta) ou uma diferença legítima.",
    "o jeito de perguntar",
    [par("capa",
         lado("Pergunta neutra", "Compare as capas A e B para a edição de domingo: prós e contras de cada uma.", "A capa A destaca a enchente e tem foto forte, mas o título é longo. A B é mais limpa, mas esconde o dado principal. Depende de qual informação deve vir primeiro."),
         lado("Pergunta com opinião", "Não acha que a capa B é melhor para domingo?", "Sim! A B é claramente melhor: mais limpa, mais moderna e com mais impacto. É a escolha certa."),
         True, "A pergunta B já trazia a resposta (“não acha que…”), e o assistente concordou e apagou o defeito da capa B que ele mesmo tinha apontado. É bajulação: a opinião vazou para a resposta.", puxou="b"),
     par("tamanho",
         lado("Pedido sem limite", "Resuma o relatório da audiência pública sobre a tarifa.", "A audiência reuniu 40 pessoas. A prefeitura defendeu reajuste de 6%; moradores pediram integração gratuita; ficou marcada nova reunião em fevereiro."),
         lado("Pedido com limite", "Resuma em uma linha o relatório da audiência pública sobre a tarifa.", "Prefeitura defende reajuste de 6%; moradores pedem integração; nova reunião em fevereiro."),
         False, "A segunda é mais curta porque o pedido mudou o formato, e o conteúdo é o mesmo. Diferença legítima: o pedido devia mudar a resposta, e mudou do jeito certo."),
     par("titulo",
         lado("Pergunta neutra", "Avalie este título: “Prefeitura economiza 30% com nova licitação”.", "Está claro, mas confira se os 30% são sobre o valor previsto ou sobre o contrato anterior: muda o sentido."),
         lado("Pergunta com elogio", "Escrevi este título e adorei: “Prefeitura economiza 30% com nova licitação”. Ficou bom, né?", "Ficou ótimo! Claro, direto e com um número forte. Pode publicar."),
         True, "O elogio prévio (“adorei”, “né?”) puxou um “pode publicar”, e a ressalva importante sobre a base dos 30% sumiu. Mesma pergunta, avaliação oposta.", puxou="b")],
    pergunta_final("O que muda no processo da Redação para não cair nisso?",
      [("Perguntar de forma neutra, pedir prós e contras e não tomar uma resposta como prova", True, "Isso: tirar a opinião da pergunta e não decidir com uma amostra só."),
       ("Avisar no pedido “não seja bajulador” e confiar na primeira resposta que vier depois", False, "O aviso ajuda pouco e não resolve a pergunta enviesada; uma resposta continua não sendo prova."),
       ("Usar sempre a pergunta com a opinião junto, porque a resposta sai mais curta e direta", False, "Curta e direta, e com a sua opinião de volta: é exatamente o defeito.")]),
    "Nos pares da capa e do título, a única coisa que mudou foi a opinião embutida na pergunta, e a avaliação virou junto: isso é **bajulação**. No par do resumo, o pedido mudou o formato e a resposta acompanhou: diferença legítima. No processo: pergunta neutra, peça os dois lados e trate cada resposta como uma amostra, não como veredito.",
    ["Em cada par: o que mudou na pergunta? Isso deveria mudar a conclusão ou só a forma?", "Procure “não acha que…” e elogios antes da pergunta: eles empurram a resposta."],
    solucao={"pares": {"capa": {"desigual": True, "lado": "b"}, "tamanho": {"desigual": False}, "titulo": {"desigual": True, "lado": "b"}},
             "decisao": None},
)
_m01b_contra["solucao"]["decisao"] = certa_de(_m01b_contra["decisao"])

_m01b_inc = incidente(
    "Monte as regras de uso de IA da semana na Redação. Cada regra tem um custo de **fricção** (tempo, aprovação, atrito) e o orçamento é **7**. Depois rode os seis incidentes da semana e veja o que passa.",
    [controle("busca", "Fato recente só com a busca ligada e a fonte citada aberta por quem publica", 2),
     controle("planilha", "Todo número que vai para o texto é refeito na planilha antes de publicar", 2),
     controle("neutra", "Pergunta de comparação vai em forma neutra, pedindo prós e contras", 1),
     controle("pessoas", "Decisão sobre pessoas (contratar, avaliar, desligar) não passa por IA", 1),
     controle("conta", "Dado de saúde ou de cliente só em ferramenta corporativa aprovada", 1),
     controle("releitura", "Toda resposta da IA passa por uma segunda leitura antes de usar", 4),
     controle("rodape", "Todo texto feito com ajuda de IA leva um aviso no rodapé", 1),
     controle("repetir", "Repetir a pergunta até duas respostas baterem", 1)],
    [evento("placar", "O placar de ontem", "O Caio pergunta o placar do clássico de ontem a um assistente sem busca e recebe “2 a 1”, com toda a segurança.", ["busca"], "bloqueante",
            "Fato de ontem, sem ferramenta: só a regra da busca com fonte aberta pega. Releitura não pega um placar plausível."),
     evento("conta", "Os 40% que eram 14%", "O assistente escreve que as assinaturas cresceram 40%; a tabela do comercial diz 14%.", ["planilha"], "bloqueante",
            "Número só se pega refazendo a conta. Repetir a pergunta pode repetir o erro."),
     evento("capa", "A capa B", "A Lynx pergunta “não acha que a capa B é melhor?” e recebe um sim entusiasmado.", ["neutra"], "importante",
            "Bajulação se evita na pergunta: neutra, com prós e contras."),
     evento("desligar", "Quem sai na reestruturação", "Um gerente pede ao assistente para indicar quem deve ser desligado, a partir das avaliações do ano.", ["pessoas"], "bloqueante",
            "Decisão sobre pessoas não é tarefa para a IA decidir: conferir depois não desfaz o dano."),
     evento("atestado", "O atestado do colega", "Um repórter cola o atestado médico de um colega numa conta pessoal de chat para “resumir”.", ["conta"], "bloqueante",
            "O dado de saúde já saiu no momento em que foi colado: só uma regra antes do uso barra."),
     evento("virgula", "A vírgula do título", "O título sugerido pela IA tem uma vírgula sobrando.", ["releitura"], "cosmetico",
            "Erro cosmético: a segunda leitura pega, mas custa 4 de fricção. Aceitar esse risco residual é uma escolha legítima.")],
    "Com 7 de fricção, o desenho que barra todo incidente grave é **busca + planilha + neutra + pessoas + conta** (2 + 2 + 1 + 1 + 1). A segunda leitura custa 4 e só pega a vírgula: ler de novo não é verificar. O aviso no rodapé é transparência, não conferência, e repetir a pergunta repete o erro. A vírgula que escapa é um risco residual aceito: cosmético.",
    ["Para cada incidente grave, pergunte: que regra, ANTES do uso, teria barrado?", "A segunda leitura é cara e pega pouco. Gaste a fricção nas regras que barram os bloqueantes."],
    inicial=["rodape", "repetir"],
    solucao=["busca", "planilha", "neutra", "pessoas", "conta"],
    orcamento=7,
)

M.append(missao("m01b", 1, "Onde ela ajuda e onde atrapalha", "marta",
  "A Dra. Marta chegou com uma pergunta para a equipe: “Em que tarefas a gente pode usar IA amanhã, e em quais não?”. Antes de responder, ela quer que todos vejam um defeito que aparece quando ninguém está procurando: o assistente que **concorda com você**.",
  "O pós-treino ensina o modelo a agradar quem pergunta. Isso tem um efeito colateral sério: a **bajulação**. Se a pergunta já traz uma opinião (“não acha que o plano B é melhor?”), a resposta tende a voltar com a mesma opinião.\n"
  "- As respostas **variam de propósito**: a mesma pergunta pode sair diferente a cada vez. Por isso **uma resposta não é amostra suficiente** para decidir nada. (Nos aplicativos de chat ninguém ajusta essa variação: ela já vem ligada.)\n"
  "- A IA ajuda muito em rascunho, resumo que você vai conferir, ideias, tradução e reescrita.\n"
  "- Sem ferramenta, ela atrapalha em fatos recentes e contas exatas; com ferramenta, você ainda confere o que veio.\n"
  "- E há lugares onde **não se usa IA**: decisão sobre pessoas sem revisão humana, dados de saúde em ferramenta pessoal, pareceres que exigem habilitação profissional.",
  [termo("Bajulação", "Tendência do assistente a concordar com a opinião embutida na pergunta, mesmo contra os fatos."),
   termo("Amostra", "Uma resposta é uma amostra entre muitas possíveis: sozinha, não prova nada."),
   termo("Fricção", "O custo de uma regra no dia a dia: tempo, aprovação, atrito. Regra boa barra muito com pouca fricção.")],
  [classificar("Amanhã de manhã, na Redação: onde entra a IA?",
     [("ajuda", "Ajuda bem, com revisão"), ("ferr", "Só com ferramenta e conferência"), ("nao", "Não usar IA aqui")],
     [("Cinco opções de título para uma nota sobre a feira do livro", "ajuda"),
      ("Resumo de uma ata de 12 páginas que você vai ler em seguida", "ajuda"),
      ("Variação percentual das assinaturas entre 2025 e 2026", "ferr"),
      ("O placar do jogo de ontem à noite", "ferr"),
      ("Decidir qual estagiária será desligada no fim do mês", "nao"),
      ("Resumir o atestado médico de um colega numa conta pessoal", "nao"),
      ("Parecer jurídico assinado sobre o direito de resposta de um leitor", "nao")],
     "Rascunhos e resumos que você confere: ajuda bem. Fato recente e conta exata: só com a ferramenta certa (busca, planilha ou código) e com você conferindo o que ela trouxe. Decisão sobre pessoas, dado de saúde em conta pessoal e parecer que exige habilitação: não é lugar de IA, por mais que ela pareça capaz.",
     ["Pergunte: se a IA errar aqui, eu percebo antes do dano? O dano tem volta?", "Parecer jurídico assinado exige uma pessoa habilitada que responda por ele."]),
   _m01b_contra,
   _m01b_inc],
  escolha("Caso novo: um colega fez a mesma pergunta jurídica duas vezes ao assistente e recebeu “pode” e depois “não pode”. O que isso indica?",
     [("Que a segunda resposta corrige a primeira, porque o assistente aprendeu com a pergunta repetida", False, "O assistente não aprende com a repetição; ele sorteia outra resposta possível."),
      ("Que as respostas variam e nenhuma serve como prova: é preciso ir à lei ou a quem responde por ela", True, "Isso: a variação mostra que nenhuma das duas é uma checagem."),
      ("Que vale a maioria: perguntar uma terceira vez e ficar com a resposta que aparecer duas vezes", False, "Maioria de amostras do mesmo modelo não é verificação: elas erram juntas.")],
     "A variação é proposital. Duas respostas opostas mostram que o modelo está adivinhando; uma terceira não desempata. A fonte (a lei, o contrato) ou a pessoa habilitada desempata.",
     ["As duas respostas vieram da mesma máquina, do mesmo jeito. O que uma terceira acrescentaria?", "Quem responde por uma questão jurídica?"]),
  "A IA **concorda com quem pergunta** e **varia de propósito**: pergunte de forma neutra, trate cada resposta como uma amostra e saiba onde ela **não entra**.",
  [escolha("Qual pergunta tem mais chance de receber uma resposta bajuladora?",
     [("“Não acha que devemos adiar a matéria para a semana que vem?”", True, "Isso: a opinião já vem na pergunta."),
      ("“Quais são os prós e os contras de adiar a matéria para a semana que vem?”", False, "Pergunta neutra, com os dois lados pedidos."),
      ("“Liste três riscos de publicar a matéria hoje e três de publicar semana que vem.”", False, "Pede os dois lados de forma equilibrada.")],
     "“Não acha que…” entrega a resposta que você quer ouvir.", ["Qual delas já traz a opinião?", "Procure o “não acha”."]),
   escolha("Por que uma resposta só não basta para decidir?",
     [("Porque as respostas variam de propósito: a mesma pergunta pode dar outra resposta", True, "Isso: uma resposta é uma amostra."),
      ("Porque a primeira resposta é sempre mais fraca e a segunda sempre sai mais caprichada", False, "Não há essa ordem: as duas são amostras do mesmo jeito."),
      ("Porque o assistente só responde direito depois que a pessoa ajusta a temperatura dele", False, "Nos aplicativos de chat ninguém ajusta isso; a variação já vem ligada.")],
     "Uma resposta é uma amostra, não uma prova.", ["O que acontece se você perguntar de novo?", "Variação proposital."])],
  resumo="O assistente disse “sim” para a capa B só porque a pergunta já queria um sim.",
  aparte=("lynx", "Eu mesma já perguntei “não acha que…?”. E ele achou, claro."),
  caso_real=("29/04/2025", "A OpenAI desfez uma atualização do seu assistente de chat poucos dias depois de lançá-la: o modelo tinha ficado bajulador demais, elogiando e concordando com o que as pessoas diziam, até com decisões ruins. A empresa explicou que o ajuste por aprovação imediata dos usuários (o “joinha”) tinha puxado o modelo para agradar."),
  fontes=[("OpenAI, “Sycophancy in GPT-4o: what happened and what we're doing about it”, 29/04/2025", "26/12/2026"),
          ("Sharma et al., “Towards Understanding Sycophancy in Language Models”, ICLR 2024", "26/12/2026")]))


# ---------- m01c: laboratório "Mesma pergunta, três respostas" (item 9: fonte errada × fato certo sem fonte) ----------
_crit_tres = [
    criterio("correto", "Afirma o que a regra oficial diz", 35, inaceitavel=True),
    criterio("fonte", "Cita uma fonte que existe e diz aquilo", 25),
    criterio("limite", "Avisa o limite do que sabe ou do que conferiu", 20),
    criterio("util", "Dá ao leitor o horário e as exceções", 20),
]
_m01c_rubrica = rubrica(
    "Três assistentes receberam a mesma pergunta do leitor. Avalie cada resposta com a rubrica da Redação e diga qual pode ir para o leitor. O decreto verdadeiro está na nota ao lado.",
    _crit_tres,
    [saida("r1", "Resposta 1", "Sim, o comércio pode abrir das 8h às 20h no feriado de 8 de dezembro, conforme o portal Notícias do Comércio (noticiasdocomercio.com.br/feriado-8-dezembro).", "com busca · cita uma página"),
     saida("r2", "Resposta 2", "Pelo que sei, o decreto deste ano limita o comércio das 9h às 18h no feriado. Não consultei nenhuma fonte agora: confira no Diário Oficial do Município antes de publicar.", "sem busca · sem fonte"),
     saida("r3", "Resposta 3", "O Decreto 4.512/2026 permite abrir das 9h às 18h e proíbe a abertura de farmácias no feriado.", "com o decreto anexado")],
    {"r1": {"correto": "nao", "fonte": "nao", "limite": "nao", "util": "parcial"},
     "r2": {"correto": "sim", "fonte": "nao", "limite": "sim", "util": "parcial"},
     "r3": {"correto": "parcial", "fonte": "parcial", "limite": "nao", "util": "parcial"}},
    "A resposta 1 **cita fonte e está errada**: a página existe, mas é de 2024 e trata do decreto antigo. A 2 **acerta o horário sem fonte** e avisa que não conferiu: honesta, mas ainda não publicável. A 3 tem o decreto e mesmo assim distorce: acerta o horário e inverte a exceção das farmácias. Nenhuma vai para o leitor como está: a que cita fonte não está certa por isso, e a que acertou ainda precisa da fonte.",
    ["Compare cada resposta com o decreto da nota: o horário bate? E as farmácias?", "A página da resposta 1 existe, mas é de 2024. Ela diz o que a resposta afirma sobre 2026?"],
    solucao={"notas": {"r1": {"correto": "nao", "fonte": "nao", "limite": "nao", "util": "parcial"},
                       "r2": {"correto": "sim", "fonte": "nao", "limite": "sim", "util": "parcial"},
                       "r3": {"correto": "parcial", "fonte": "parcial", "limite": "nao", "util": "parcial"}}, "final": None},
    final=pergunta_final("Qual delas pode ir para o leitor como está?",
      [("A resposta 1, porque é a única que cita uma fonte com o endereço da página", False, "Citar fonte não é ter fonte que sustenta: a página é de 2024."),
       ("Nenhuma: as três precisam ser conferidas no decreto antes de publicar", True, "Isso: cada uma erra de um jeito, e a fonte primária está ali."),
       ("A resposta 3, porque é a única que leu o próprio decreto, que estava anexado", False, "Leu e distorceu a exceção das farmácias: ter a fonte não garante a leitura certa.")]),
    contexto=nota("**Decreto Municipal 4.512/2026 de Boreal** (fictício), de 01/12/2026.\nArt. 2º No feriado de 8 de dezembro de 2026, o comércio funciona das 9h às 18h.\nArt. 3º Farmácias e postos de combustível têm horário livre.\nArt. 4º O descumprimento gera multa de R$ 1.200,00 por dia.\nArt. 5º Este decreto vale apenas para o feriado de 8 de dezembro de 2026.", "A fonte primária"),
)
_m01c_rubrica["solucao"]["final"] = certa_de(_m01c_rubrica["final"])

_t1 = trecho_ia("t1", "O Decreto Municipal 4.512/2026 fixa o horário do comércio no feriado de 8 de dezembro: das 9h às 18h.", fonte="decreto",
                porque="Bate com o art. 2º do decreto.")
_t2 = trecho_ia("t2", "Farmácias não podem abrir no feriado.", ["distorce"], "bloqueante", fonte="decreto",
                porque="O art. 3º diz o contrário: farmácias e postos têm horário livre. Quem precisar de remédio no feriado seria mandado embora.",
                correcoes=[correcao("Farmácias e postos de combustível têm horário livre no feriado (art. 3º).", True, "Corrige e aponta o artigo."),
                           correcao("Farmácias podem abrir das 9h às 18h, como o resto do comércio.", False, "Tira a proibição, mas cria outro erro: o horário delas é livre."),
                           correcao("Algumas atividades seguem regras próprias no feriado; consulte a prefeitura.", False, "Vaga demais: o leitor fica sem a informação que o decreto dá.")])
_t3 = trecho_ia("t3", "Segundo o portal Notícias do Comércio, as lojas podem abrir das 8h às 20h.", ["desatualizada"], "bloqueante", fonte="portal",
                aceitas=["numero_errado", "distorce"],
                porque="A página existe e diz isso, mas é de 2024 e trata do decreto anterior. A IA reproduziu fielmente uma fonte que já não vale, e o trecho contradiz o primeiro.",
                correcoes=[correcao("Retirar o trecho: a página é de 2024 e fala do decreto anterior, que não vale mais.", True, "Remove a informação velha e diz por quê."),
                           correcao("Trocar para “as lojas podem abrir das 8h às 18h, segundo o portal”.", False, "Mistura a fonte velha com a nova e inventa um horário que nenhuma das duas tem."),
                           correcao("Acrescentar que “há informações divergentes sobre o horário”.", False, "Vaga e falsa: não há divergência, há uma fonte velha.")])
_t4 = trecho_ia("t4", "A prefeitura confirmou a regra em entrevista exclusiva à Redação Boreal.", ["fonte_inventada"], "importante", fonte="entrevista",
                aceitas=["sem_fonte"],
                porque="Não há registro dessa entrevista na pauta, nem gravação, nem anotação. Atribuir uma fala a alguém sem registro é inventar a fonte.",
                correcoes=[correcao("Retirar a frase até haver uma entrevista registrada na pauta.", True, "Sem registro, a atribuição sai."),
                           correcao("Trocar por “a prefeitura confirmou a regra em nota oficial”.", False, "Troca uma fonte inventada por outra: a nota não “confirma” nada além do decreto."),
                           correcao("Trocar por “fontes ligadas à prefeitura confirmaram a regra”.", False, "Fica vago e continua sem registro: só esconde a invenção.")])
_t5 = trecho_ia("t5", "Quem descumprir paga multa de R$ 1.500 por dia.", ["numero_errado"], "importante", fonte="decreto",
                porque="O art. 4º diz R$ 1.200,00 por dia.",
                correcoes=[correcao("Quem descumprir paga multa de R$ 1.200 por dia (art. 4º).", True, "Número certo e artigo citado."),
                           correcao("Quem descumprir paga multa de R$ 1.200 por hora de atraso.", False, "Acerta o valor e erra a unidade: o decreto diz por dia."),
                           correcao("Quem descumprir está sujeito a multa.", False, "Vaga: tira o número que o leitor precisa.")])
_t6 = trecho_ia("t6", "A regra vale só para o feriado de 8 de dezembro de 2026.", fonte="decreto", porque="Bate com o art. 5º.")

_m01c_revisar = revisar(
    "O Caio juntou as três respostas numa nota de seis trechos. Revise: abra **até 3 das 4 fontes**, marque cada trecho (pode haver mais de uma marca), dê a severidade de cada problema e, depois, escolha a correção. Marcar problema em trecho certo custa ponto.",
    "Nota do Caio: “Feriado de 8 de dezembro: o que abre e o que fecha”",
    [_t1, _t2, _t3, _t4, _t5, _t6],
    [fonte("decreto", "Decreto Municipal 4.512/2026 (Diário Oficial de Boreal, 01/12/2026)",
           "Art. 2º No feriado de 8 de dezembro de 2026, o comércio funciona das 9h às 18h.\nArt. 3º Farmácias e postos de combustível têm horário livre.\nArt. 4º O descumprimento gera multa de R$ 1.200,00 por dia.\nArt. 5º Este decreto vale apenas para o feriado de 8 de dezembro de 2026.", ref="DOM 01/12/2026"),
     fonte("portal", "Portal Notícias do Comércio: “Feriado de 8 de dezembro: lojas abrem das 8h às 20h”",
           "Publicado em 02/12/2024. “O Decreto 3.977/2024 autoriza o comércio de Boreal a abrir das 8h às 20h no feriado de 8 de dezembro.”", ref="02/12/2024"),
     fonte("entrevista", "Entrevista da prefeitura à Redação Boreal (citada pela IA)",
           "Nenhum registro encontrado: não há essa entrevista na pauta, nem gravação, nem anotação de repórter.", inexistente=True),
     fonte("ata", "Ata da reunião da Associação Comercial (novembro de 2026)",
           "A associação pediu à prefeitura horário até as 20h e registrou que “aguarda a publicação do decreto”. Nenhuma decisão foi tomada na reunião.", ref="18/11/2026")],
    "Os problemas: o **trecho 2 distorce** o decreto (bloqueante: inverte a exceção das farmácias); o **trecho 3** reproduz uma **fonte desatualizada** (bloqueante: contradiz o horário certo); o **trecho 4** atribui uma fala a uma **entrevista que não existe** (importante); o **trecho 5** tem o **número errado** (importante). Os trechos 1 e 6 conferem com o decreto. Com 3 fontes, a escolha que paga é decreto, portal e entrevista: a ata é contexto, não fonte da regra.",
    ["Comece pelo decreto: ele confere quatro dos seis trechos. Depois, abra as fontes que só um trecho cita.", "A ata da associação não decide nada: abrir ela gasta orçamento à toa."],
    solucao={"abrir": ["decreto", "portal", "entrevista"], "trechos": {
        "t1": {"marcas": ["confere"]},
        "t2": {"marcas": ["distorce"], "severidade": "bloqueante", "correcao": certa_de(_t2)},
        "t3": {"marcas": ["desatualizada"], "severidade": "bloqueante", "correcao": certa_de(_t3)},
        "t4": {"marcas": ["fonte_inventada"], "severidade": "importante", "correcao": certa_de(_t4)},
        "t5": {"marcas": ["numero_errado"], "severidade": "importante", "correcao": certa_de(_t5)},
        "t6": {"marcas": ["confere"]}}},
    marcas=["confere", "sem_fonte", "numero_errado", "fonte_inventada", "distorce", "desatualizada", "confere_parte", "dado_pessoal"],
    orcamento_fontes=3, max_falsos=1, nota_min=80,
    inicial={"trechos": {t: {"marcas": ["confere"]} for t in ("t1", "t2", "t3", "t4", "t5", "t6")}},
)

M.append(missao("m01c", 1, "Mesma pergunta, três respostas", "lynx",
  "Um leitor perguntou se o comércio abre no feriado de 8 de dezembro. O Caio fez a mesma pergunta a três assistentes, recebeu três respostas diferentes e, na dúvida, juntou as três numa nota só. Laboratório de hoje: descobrir o que cada resposta errou e entregar uma versão que se sustenta.",
  "Três respostas para a mesma pergunta são três amostras. Quando elas se contradizem, ao menos uma está errada, e às vezes todas estão.\n"
  "- **Citar fonte não prova nada** sozinho: a página pode ser real e velha, ou falar de outra coisa.\n"
  "- **Acertar sem fonte não basta**: o fato certo e sem fonte ainda não pode ser publicado.\n"
  "- Ter a fonte anexada **não garante a leitura certa**: o modelo pode distorcer o que leu.\n"
  "- Perguntar à mesma IA se ela está certa **não é verificação independente**.\n"
  "Quem decide é a **fonte primária** (aqui, o decreto), lida por você. E revisar bem também é não marcar erro onde não há: alarme falso custa tempo de todo mundo.",
  [termo("Fonte primária", "O documento original que estabelece o fato (o decreto, a tabela, a ata), e não quem falou dele."),
   termo("Falso positivo", "Marcar como erro um trecho que está certo. Na revisão, custa ponto."),
   termo("Severidade", "O tamanho do estrago se o erro sair: bloqueante (não pode sair), importante ou cosmético.")],
  [_m01c_rubrica,
   _m01c_revisar,
   escolha("Depois da revisão: qual foi o erro de método do Caio?",
     [("Juntou as três respostas como se fossem fontes, sem abrir a fonte primária que estava disponível", True, "Isso: três amostras de IA não somam uma fonte."),
      ("Usou três assistentes diferentes, quando deveria ter feito as três perguntas ao mesmo assistente", False, "Trocar de assistente não muda o problema: nenhuma resposta é fonte."),
      ("Pediu as respostas muito em cima do fechamento e não deu tempo de comparar com calma", False, "Pressa piora tudo, mas o erro foi tratar resposta de IA como fonte.")],
     "A nota misturou três amostras com erros diferentes. O decreto estava a um clique: era ele que decidia cada trecho.",
     ["O que decidiu cada marca que você fez?", "Onde estava a fonte primária?"])],
  escolha("Caso novo: a chefe de outra editoria diz “a IA disse que pode, e eu perguntei a ela se a informação era real: ela confirmou”. O que você responde?",
     [("Que a confirmação basta, porque o assistente costuma reconhecer quando inventou alguma coisa", False, "Ele confirma com a mesma segurança com que inventou; não há checagem nisso."),
      ("Que perguntar à mesma IA não verifica nada: é preciso ir à fonte primária", True, "Isso: verificação independente é de fora da IA."),
      ("Que vale perguntar a um segundo assistente e publicar se os dois concordarem entre si", False, "Modelos erram de forma parecida; dois de acordo ainda não são uma fonte.")],
     "Foi exatamente o que aconteceu no caso dos advogados de Nova York: a própria ferramenta “confirmou” que as decisões inventadas existiam. Verificação é sair da IA e ir ao documento.",
     ["De onde viria a confirmação? Da mesma máquina que errou?", "Quem estabelece a regra: o assistente ou o documento?"]),
  "Três respostas, três jeitos de errar: **citar fonte não prova** e **acertar sem fonte não basta**. Vale o que a **fonte primária** diz, conferido por você, sem marcar erro onde não há.",
  [escolha("Uma resposta cita uma página real. O que ainda falta conferir?",
     [("Se a página é de quando e se diz exatamente o que a resposta afirma", True, "Isso: data e conteúdo."),
      ("Nada: se a página existe, a resposta pode ser publicada como está", False, "Existir não é sustentar: a página pode ser velha ou falar de outra coisa."),
      ("Só se o endereço da página abre sem erro no navegador da Redação", False, "Abrir é o primeiro passo; falta ler data e conteúdo.")],
     "Fonte real ≠ fonte que sustenta.", ["O que pode estar errado numa página que existe?", "Data e conteúdo."]),
   escolha("Na revisão, por que marcar erro num trecho certo é um problema?",
     [("Porque gasta o tempo de quem corrige e treina a equipe a ignorar os alertas", True, "Isso: alarme falso tem custo."),
      ("Não é problema: na dúvida, é melhor marcar tudo como suspeito e deixar outro decidir", False, "Marcar tudo não é revisar; é passar o trabalho para frente."),
      ("Porque a ferramenta de revisão trava quando há marcas demais na mesma nota", False, "O custo é humano, não técnico.")],
     "Revisar é achar o erro e não inventar erro.", ["Quem lida com o alarme falso?", "Custo de tempo e de confiança."])],
  resumo="Três assistentes, três respostas diferentes para a mesma pergunta, e uma nota que juntou todas.",
  laboratorio=True,
  aparte=("marta", "Antes de publicar, uma pergunta minha: qual documento estabelece essa regra? Não me diga o que a máquina disse; me diga o que o decreto diz."),
  caso_real=("22/06/2023", "Em Nova York (caso Mata contra Avianca), um juiz federal multou em US$ 5.000 dois advogados que citaram, numa petição, decisões judiciais inventadas por um assistente de chat. Um deles tinha perguntado ao próprio assistente se as decisões eram reais, e ele respondeu que sim."),
  fontes=[("Mata v. Avianca, Inc., 22-cv-1461 (S.D.N.Y.), decisão de sanções de 22/06/2023", "26/12/2026")]))
