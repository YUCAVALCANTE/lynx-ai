// Lynx.ai: textos fixos da interface em português e inglês. tx() lê os textos {pt, en} do conteúdo.
// Idioma: ?lang= na URL, depois o escolhido em qualquer jogo da Code Fauna (chave code-fauna-idioma), depois o do navegador.
const CHAVE_IDIOMA = 'code-fauna-idioma';
let lang = 'pt';
export const getLang = () => lang;
export function setLang(l, guardar = false) {
  lang = l === 'en' ? 'en' : 'pt';
  document.documentElement.lang = lang === 'en' ? 'en' : 'pt-BR';
  if (guardar) { try { localStorage.setItem(CHAVE_IDIOMA, lang); } catch { /* sem armazenamento */ } }
}
export function idiomaInicial() {
  const q = new URLSearchParams(location.search).get('lang');
  if (q === 'en' || q === 'pt') return q;
  try { const g = localStorage.getItem(CHAVE_IDIOMA); if (g === 'en' || g === 'pt') return g; } catch { /* nada */ }
  return /^pt/i.test(navigator.language || 'pt') ? 'pt' : 'en';
}
export const tx = o => o == null ? '' : typeof o === 'string' ? o : (o[lang] ?? o.pt ?? '');
export const L = (pt, en) => (lang === 'en' && en != null ? en : pt);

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
    certo: 'Confere', quase: 'Quase', ainda: 'Ainda não', escolhaUma: 'Escolha uma opção antes de verificar.', escolhaAlgo: 'Marque pelo menos uma opção.', classifiqueTodos: 'Escolha um grupo para cada item.', digiteNumero: 'Escreva um número, como 12 ou 12,5.',
    certeza: 'Antes de verificar: quanta certeza você\u00a0tem?', certeza1: 'Chute', certeza2: 'Acho que sim', certeza3: 'Tenho certeza',
    calibrou: 'Você tinha certeza e acertou: confiança bem calibrada.', surpresa: 'Você tinha certeza e não era isso. Ótimo: é a surpresa que mais ensina.',
    casoNovo: 'Caso novo', casoNovoTx: 'Agora sem a lição: use o que a missão mostrou.', regraDiario: 'Para o caderno', ideia: 'A ideia', termos: 'Palavras do caso', casoReal: 'Caso real',
    fimTitulo: 'Missão concluída', fimXp: '+{n} XP', fimNivel: 'Marca da missão: {n}', nivel1: 'Com o raciocínio pronto', nivel2: 'Sem ajuda nas etapas', nivel3: 'Levou para um caso\u00a0novo',
    nivelExp1: 'Você usou o raciocínio pronto em alguma etapa. Volte depois e resolva sem ele para subir a marca (1 de 3).', nivelExp2: 'Resolveu as etapas sem ajuda. Jogue de novo errando no máximo uma pergunta e acerte o caso novo sem ajuda para chegar a “Levou para um caso\u00a0novo” (2 de 3).', nivelExp3: 'Marca 3 de 3: resolveu tudo e usou o que aprendeu num caso novo, sem ajuda.',
    proxima: 'Próxima missão', paraEstante: 'Voltar ao espelho', retomando: 'Você parou aqui da última vez.',
    ordemCima: 'Subir', ordemBaixo: 'Descer', posicao: 'posição {a} de {b}',
    textoMaior: 'Texto maior', contraste: 'Mais contraste', animacoes: 'Animações', sons: 'Sons', metricas: 'Métricas anônimas', metricasTx: 'Ajudam a descobrir onde as pessoas travam. Nada que você digita sai do aparelho.',
    apagar: 'Apagar meu progresso neste aparelho', apagarQ: 'Tem certeza? Clique de novo para apagar.', apagado: 'Progresso apagado.', sim: 'Ligado', nao: 'Desligado', auto: 'Seguir o sistema',
    quemLynx: 'Lynx, editora-chefe', quemCaio: 'Caio, aprendiz', quemMarta: 'Dra. Marta, diretora jurídica',
    rodape: 'Lynx.ai faz parte da Code Fauna. Gratuito e de código aberto.', privacidade: 'Privacidade', termosUso: 'Termos de uso', ementa: 'Ementa', codigo: 'Código no GitHub',
    erroCarregar: 'Não deu para abrir o jogo. Tente atualizar a página.', semArmazenamento: 'Este navegador não deixa guardar o progresso. Dá para jogar, mas ele some ao fechar.',
    nivelNome1: 'Estágio de revisão', nivelNome2: 'Plantão de revisão', nivelNome3: 'Revisão da noite', nivelNome4: 'Checagem', nivelNome5: 'Subedição', nivelNome6: 'Fechamento', nivelNome7: 'Editoria-chefe da Boreal', nivelNome8: 'Edição especial', nivelNome9: 'Conselho de redação', nivelNome10: 'Voz da Aurora',
  },
  en: {
    titulo: 'Free course on critical use of AI at work, as a game · Lynx.ai',
    voltarCf: 'Back to Code Fauna', ajustes: 'Settings', fechar: 'Close', idioma: 'Language', inicio: 'Home',
    lead: 'At the Boreal Newsroom, nothing goes to print without passing the proof. With Lynx the lynx, you learn to ask AI with a goal and criteria, give it the right context, check numbers and sources, protect data and build a workflow someone else can audit.',
    comecar: 'Start the journey', continuar: 'Continue', continuarMissao: 'Continue: {m}', proximaMissao: 'Next proof:', primeiraVez: 'The first mission takes a few minutes.',
    xp: 'XP', nivel: 'Level', sequencia: 'Day streak', meta: 'Weekly goal', metaDias: '{a} of {b} days', semMeta: 'Set a goal',
    estante: 'The edition board', estanteTx: 'Each proof pinned to the cork is a world with three missions. The aurora light links the twelve proofs in order; the ones that haven\'t arrived yet are held back.', leadCurto: 'Ask, check and sign: AI at work, with method.', estanteCurto: 'Each proof is a world with three missions. Follow the light.',
    ato: 'Act {n}', mundo: 'World {n}', missoesDe: '{a} of {b} missions', travado: 'Finish world {n} to open', emBreve: 'Coming soon', aberto: 'Open', completo: 'Complete',
    gavetas: 'Newsroom drawers', revisao: 'Review', revisaoTx: '{n} questions for today', revisaoNada: 'Nothing for today', diario: 'Rule notebook', diarioTx: '{n} rules written down',
    conquistas: 'Stamps', conquistasTx: '{a} of {b} stamps', certificado: 'Certificate', certificadoTx: '{a}/{b} missions', jaSei: 'I know a bit', jaSeiTx: 'Quick test per act',
    projeto: 'Final project', projetoTx: 'A workflow that defends itself',
    sumario: 'Missions in this world', vaiSaber: 'By the end of this world you can', desafioAto: 'Act challenge', laboratorio: 'Lab', nova: 'New', emAndamento: 'In progress', concluida: 'Completed', pulada: 'Unlocked by the test',
    jogar: 'Play', jogarDeNovo: 'Play again', retomar: 'Resume', voltarEstante: 'Back to the board',
    passo: 'Step {a} of {b}', verificar: 'Check', seguir: 'Continue', pedirDica: 'Get a hint', dicaN: 'Hint {a} of {b}', exemplo: 'See the reasoning', comecarMissao: 'Start the mission',
    certo: 'It checks out', quase: 'Almost', ainda: 'Not yet', escolhaUma: 'Pick an option before checking.', escolhaAlgo: 'Mark at least one option.', classifiqueTodos: 'Pick a group for each item.', digiteNumero: 'Type a number, such as 12 or 12.5.',
    certeza: 'Before checking: how sure are\u00a0you?', certeza1: 'Guess', certeza2: 'I think so', certeza3: 'I\'m sure',
    calibrou: 'You were sure and you were right: well-calibrated confidence.', surpresa: 'You were sure and it wasn\'t that. Great: this is the surprise that teaches most.',
    casoNovo: 'New case', casoNovoTx: 'Now without the lesson: use what the mission showed.', regraDiario: 'For the notebook', ideia: 'The idea', termos: 'Words in this case', casoReal: 'Real case',
    fimTitulo: 'Mission complete', fimXp: '+{n} XP', fimNivel: 'Mission mark: {n}', nivel1: 'With the ready-made reasoning', nivel2: 'No help on the steps', nivel3: 'Took it to a new\u00a0case',
    nivelExp1: 'You used the ready-made reasoning in some step. Come back later and solve it without it to raise the mark (1 of 3).', nivelExp2: 'You solved the steps on your own. Play again with one wrong answer at most, and get the new case right without help to reach “Took it to a new\u00a0case” (2 of 3).', nivelExp3: 'Mark 3 of 3: you solved everything and used what you learned in a new case, without help.',
    proxima: 'Next mission', paraEstante: 'Back to the board', retomando: 'You stopped here last time.',
    ordemCima: 'Move up', ordemBaixo: 'Move down', posicao: 'position {a} of {b}',
    textoMaior: 'Larger text', contraste: 'More contrast', animacoes: 'Animations', sons: 'Sounds', metricas: 'Anonymous metrics', metricasTx: 'They help find where people get stuck. Nothing you type leaves your device.',
    apagar: 'Delete my progress on this device', apagarQ: 'Are you sure? Click again to delete.', apagado: 'Progress deleted.', sim: 'On', nao: 'Off', auto: 'Follow the system',
    quemLynx: 'Lynx, editor-in-chief', quemCaio: 'Caio, apprentice', quemMarta: 'Dr. Marta, head of legal',
    rodape: 'Lynx.ai is part of Code Fauna. Free and open source.', privacidade: 'Privacy', termosUso: 'Terms of use', ementa: 'Syllabus', codigo: 'Code on GitHub',
    erroCarregar: 'Could not open the game. Try reloading the page.', semArmazenamento: 'This browser won\'t let us save progress. You can play, but it is lost when you close it.',
    nivelNome1: 'Proofreading intern', nivelNome2: 'Proofreading shift', nivelNome3: 'Night proofreading', nivelNome4: 'Fact-checking', nivelNome5: 'Sub-editing', nivelNome6: 'Closing the edition', nivelNome7: 'Boreal editor-in-chief', nivelNome8: 'Special edition', nivelNome9: 'Editorial board', nivelNome10: 'Voice of the Aurora',
  },
};

export function t(chave, vars) {
  let s = T[lang][chave] ?? T.pt[chave] ?? chave;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, v);
  return s;
}

// os mundos levam o nome do GDD (em inglês, como nas provas do espelho) e um nome em português
export const NOME_MUNDO = ['Literacy', 'Brief', 'Prompt', 'Context', 'Research', 'Documents', 'Data', 'Verify', 'Privacy', 'Tools', 'Agents', 'Workflow'];
const NOME_PT = ['Letramento', 'Briefing', 'Prompt', 'Contexto', 'Pesquisa', 'Documentos', 'Dados', 'Checagem', 'Privacidade', 'Ferramentas', 'Agentes', 'Fluxo'];
export const nomeMundo = n => L(NOME_PT[n - 1], NOME_MUNDO[n - 1]);
export const nomeIngles = n => L(NOME_MUNDO[n - 1], ''); // pequeno, ao lado do nome em português
