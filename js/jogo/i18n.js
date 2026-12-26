// Lynx.ai: textos fixos da interface. O jogo é só em português (decisão do projeto); a estrutura de idioma fica
// pronta para uma tradução futura: L(pt, en) devolve o português, tx() lê textos do conteúdo (string ou {pt, en}).
let lang = 'pt';
export const getLang = () => lang;
export function setLang() {
  lang = 'pt';
  document.documentElement.lang = 'pt-BR';
}
export const idiomaInicial = () => 'pt';
export const tx = o => o == null ? '' : typeof o === 'string' ? o : (o[lang] ?? o.pt ?? '');
export const L = (pt) => pt;

const T = {
  pt: {
    titulo: 'Curso grátis de uso crítico de IA no trabalho, jogando · Lynx.ai',
    voltarCf: 'Voltar para a Code Fauna', ajustes: 'Ajustes', fechar: 'Fechar', idioma: 'Idioma', inicio: 'Início',
    lead: 'Na Redação Boreal, nada vai para a página sem passar pela prova. Com a lince Lynx, você aprende a pedir à IA com objetivo e critérios, a dar o contexto certo, a conferir números e fontes, a proteger dados e a montar um fluxo de trabalho que outra pessoa consegue auditar.',
    comecar: 'Começar a jornada', continuar: 'Continuar', continuarMissao: 'Continuar: {m}', proximaMissao: 'Próxima prova:', primeiraVez: 'A primeira missão leva poucos minutos.',
    xp: 'XP', nivel: 'Nível', sequencia: 'Dias seguidos', meta: 'Meta da semana', metaDias: '{a} de {b} dias', semMeta: 'Definir meta',
    estante: 'O espelho da edição', estanteTx: 'Cada prova presa na cortiça é um mundo com três missões. A luz da aurora liga as doze provas na ordem; as que ainda não chegaram estão retidas.', leadCurto: 'Peça, confira e assine: IA no trabalho, com método.', estanteCurto: 'Cada prova é um mundo com três missões. Siga a luz.',
    ato: 'Ato {n}', mundo: 'Mundo {n}', missoesDe: '{a} de {b} missões', travado: 'Conclua o mundo {n} para abrir', emBreve: 'Em breve', aberto: 'Aberto', completo: 'Completo',
    gavetas: 'Gaveteiro da redação', revisao: 'Revisão', revisaoTx: '{n} perguntas para hoje', revisaoNada: 'Nada para hoje', diario: 'Caderno de regras', diarioTx: '{n} regras anotadas',
    conquistas: 'Selos', conquistasTx: '{a} de {b} selos', certificado: 'Certificado', certificadoTx: '{a}/{b} missões', jaSei: 'Já sei um pouco', jaSeiTx: 'Teste rápido por ato',
    projeto: 'Projeto final', projetoTx: 'Um fluxo que se defende',
    sumario: 'Missões do mundo', vaiSaber: 'Ao fim deste mundo você sabe', desafioAto: 'Desafio do ato', laboratorio: 'Laboratório', nova: 'Nova', emAndamento: 'Em andamento', concluida: 'Concluída', pulada: 'Liberada pelo teste',
    jogar: 'Jogar', jogarDeNovo: 'Jogar de novo', retomar: 'Retomar', voltarEstante: 'Voltar ao espelho',
    passo: 'Passo {a} de {b}', verificar: 'Verificar', seguir: 'Seguir', pedirDica: 'Pedir dica', dicaN: 'Dica {a} de {b}', exemplo: 'Ver o raciocínio', comecarMissao: 'Começar a missão',
    certo: 'Isso!', quase: 'Quase', ainda: 'Ainda não', escolhaUma: 'Escolha uma opção antes de verificar.', escolhaAlgo: 'Marque pelo menos uma opção.', classifiqueTodos: 'Escolha um grupo para cada item.', digiteNumero: 'Escreva um número, como 12 ou 12,5.',
    certeza: 'Antes de verificar: quanta certeza você tem?', certeza1: 'Chute', certeza2: 'Acho que sim', certeza3: 'Tenho certeza',
    calibrou: 'Você tinha certeza e acertou: confiança bem calibrada.', surpresa: 'Você tinha certeza e não era isso. Ótimo: é a surpresa que mais ensina.',
    casoNovo: 'Caso novo', casoNovoTx: 'Agora sem a lição: use o que a missão mostrou.', regraDiario: 'Para o caderno', ideia: 'A ideia', termos: 'Palavras do caso', casoReal: 'Caso real',
    fimTitulo: 'Missão concluída', fimXp: '+{n} XP', fimNivel: 'Marca da missão: {n}', nivel1: 'Com o raciocínio pronto', nivel2: 'Sem ajuda nas etapas', nivel3: 'Levou para um caso novo',
    nivelExp1: 'Você usou o raciocínio pronto em alguma etapa. Volte depois e resolva sem ele para subir a marca (1 de 3).', nivelExp2: 'Resolveu as etapas sem ajuda. Acerte o caso novo sem ajuda para chegar a “Levou para um caso novo” (2 de 3).', nivelExp3: 'Marca 3 de 3: resolveu tudo e usou o que aprendeu num caso novo, sem ajuda.',
    proxima: 'Próxima missão', paraEstante: 'Voltar ao espelho', retomando: 'Você parou aqui da última vez.',
    ordemCima: 'Subir', ordemBaixo: 'Descer', posicao: 'posição {a} de {b}',
    textoMaior: 'Texto maior', contraste: 'Mais contraste', animacoes: 'Animações', sons: 'Sons', metricas: 'Métricas anônimas', metricasTx: 'Ajudam a descobrir onde as pessoas travam. Nada que você digita sai do aparelho.',
    apagar: 'Apagar meu progresso neste aparelho', apagarQ: 'Tem certeza? Clique de novo para apagar.', apagado: 'Progresso apagado.', sim: 'Ligado', nao: 'Desligado', auto: 'Seguir o sistema',
    quemLynx: 'Lynx, editora-chefe', quemCaio: 'Caio, aprendiz', quemMarta: 'Dra. Marta, diretora jurídica',
    rodape: 'Lynx.ai faz parte da Code Fauna. Gratuito e de código aberto.', privacidade: 'Privacidade', termosUso: 'Termos de uso', ementa: 'Ementa', codigo: 'Código no GitHub',
    erroCarregar: 'Não deu para abrir o jogo. Tente atualizar a página.', semArmazenamento: 'Este navegador não deixa guardar o progresso. Dá para jogar, mas ele some ao fechar.',
    nivelNome1: 'Estágio de revisão', nivelNome2: 'Plantão de revisão', nivelNome3: 'Revisão da noite', nivelNome4: 'Checagem', nivelNome5: 'Subedição', nivelNome6: 'Fechamento', nivelNome7: 'Editoria-chefe da Boreal',
  },
};

export function t(chave, vars) {
  let s = T.pt[chave] ?? chave;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, v);
  return s;
}

// os mundos levam o nome do GDD (em inglês, como nas provas do espelho) e um nome em português
export const NOME_MUNDO = ['Literacy', 'Brief', 'Prompt', 'Context', 'Research', 'Documents', 'Data', 'Verify', 'Privacy', 'Tools', 'Agents', 'Workflow'];
export const nomeMundo = n => NOME_MUNDO[n - 1];
