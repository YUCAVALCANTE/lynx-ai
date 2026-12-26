// Lynx.ai: uma missão inteira em tela focada.
// Abertura (o caso e a ideia) → etapas → caso novo (transferência) → regra para o diário → resultado.
import { t, tx, L, nomeMundo } from './i18n.js';
import { h, rico, ricoBlocos, fala, anunciar, limpar } from './ui.js';
import * as E from './estado.js';
import { abrirFoco } from './foco.js';
import { montarExercicio, contexto } from './exercicios.js';
import { bichoVivo } from './mascote.js';
import { som } from './sons.js';
import { ev } from './metricas.js';
import { dominio, liberada } from './progresso.js';
import { idsGanhas, novasDesde, avisoNovas } from './conquistas.js';
import { provaEl } from './provas.js';

const XP_ETAPA = 10, XP_LAB = 20, XP_TRANSF = 20, XP_MISSAO = 25;

export function telaMissao(C, raiz, id) {
  const mi = C.missoes[id];
  if (!mi || !liberada(C, id)) { location.hash = '#/'; return; }
  const mundo = C.mundos[mi.mundo - 1];
  const posNoMundo = mundo.missoes.indexOf(id) + 1;
  const reg = E.missao(id);
  const passos = ['abertura', ...mi.etapas.map((_, i) => i), 'transf', 'regra'];
  const total = passos.length;
  let passo = Math.min(reg.passo || 0, total - 1);
  const retomou = passo > 0;
  const ganhasAntes = idsGanhas(C, E.estado());
  let xpGanho = 0;
  const F = abrirFoco(raiz, {});
  const vivo = bichoVivo({ quem: 'lynx', classe: 'no-palco' });
  const reagir = tipo => vivo.reagir(tipo);
  const balao = h('div', { class: 'balao', role: 'status' });
  // ao lado: as palavras do caso (fichas creme presas com fita) e, embaixo delas, a Lynx com o balão.
  // Caio e Dra. Marta falam dentro da prova, com o retrato ao lado da fala, quando o caso é deles.
  const etiquetas = h('div', { class: 'etiquetas', role: 'region', tabindex: '0', 'aria-label': L('Palavras do caso', 'Words in this case') });
  // só as palavras da etapa atual (as que aparecem no enunciado, nas opções ou na ficha); duas à vista e o resto num "+N".
  // No celular a lista vira uma barra recolhida "Palavras do caso · N", que abre ao toque.
  const textoDe = ex => { try { return JSON.stringify(ex).toLowerCase(); } catch { return ''; } };
  // raízes de 5 letras das palavras de um termo; palavras genéricas (teste, código, baseado) não ligam um termo a uma etapa
  const GENERICAS = new Set(['respo', 'pergu', 'texto', 'fonte']);
  const raiz4 = w => w.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(p => p.length > 3).map(p => p.slice(0, 5)).filter(p => !GENERICAS.has(p));
  const notaTermos = (mostrar, ex) => {
    limpar(etiquetas);
    const todos = mi.termos || [];
    if (!mostrar || !todos.length) return;
    let lista = todos;
    if (ex) {
      const alvo = textoDe(ex).normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      lista = todos.filter(tm => { const r = raiz4(tx(tm.t)); return r.length && r.every(p => alvo.includes(p)); });
      // nenhum termo inteiro na etapa: vale o que tem ao menos uma palavra dela ("valor-limite" numa pergunta sobre fronteiras e valores)
      if (!lista.length) lista = todos.filter(tm => raiz4(tx(tm.t)).some(p => alvo.includes(p)));
      if (!lista.length && ['pedido', 'revisar', 'rubrica', 'incidente', 'contrafactual'].includes(ex.tipo)) lista = todos; // no laboratório as palavras do caso servem à prova inteira
      if (!lista.length) return;
    }
    const ficha = tm => h('div', { class: 'etiqueta' }, h('dt', {}, tx(tm.t)), h('dd', {}, rico(tm.d, 'span')));
    const vistas = lista.slice(0, 2), resto = lista.slice(2);
    const corpo = h('div', { class: 'nota-corpo' }, h('dl', { class: 'nota-termos' }, vistas.map(ficha)),
      resto.length ? h('details', { class: 'nota-mais' }, h('summary', {}, `+${resto.length} ${L(resto.length > 1 ? 'palavras' : 'palavra', resto.length > 1 ? 'words' : 'word')}`), h('dl', { class: 'nota-termos' }, resto.map(ficha))) : null);
    const caixa = h('details', { class: 'nota-pal' }, h('summary', { class: 'nota-tit aba-papel' }, L('Palavras do caso', 'Words in this case'), h('span', { class: 'nota-n' }, ` · ${lista.length}`)), corpo);
    if (!matchMedia('(max-width: 1020px)').matches) { caixa.open = true; etiquetas.append(caixa); return; }
    // no celular a barra recolhida fica no pé da folha, como na arte aprovada (a folha é montada logo depois desta chamada)
    caixa.classList.add('no-pe');
    queueMicrotask(() => { if (F.corpo.isConnected) F.corpo.append(caixa); });
  };
  const base = h('div', { class: 'lado-base' }, balao, vivo.el);
  F.lado.append(etiquetas, base);
  let conferirAtual = null;
  // o laboratório avisa quando a pessoa roda o pedido ou os incidentes: a Lynx aponta para o resultado
  F.corpo.addEventListener('lab-rodou', () => { reagir('aponta'); dizer(L('Leia o resultado com calma. Dá para mudar e rodar de novo quantas vezes quiser.', 'Read the result calmly. You can change things and run it again as often as you like.')); });
  ev('licao_inicio', { licao: id });

  // a mesma trilha em todas as telas da missão: mundo, missão e, nos desafios, a marca de desafio
  // fora da abertura (onde o título da missão já é o h1), a trilha leva o nome da missão: é o mesmo das aulas e da tela do mundo
  // linha de contexto em pedaços que não quebram por dentro: no celular o nome da missão desce para uma linha só dele
  const nb = x => x.replace(/ /g, '\u00a0');
  const kicker = (comTitulo = true) => h('p', { class: 'kicker kicker-missao' },
    h('span', { class: 'kk' }, nb(t('mundo', { n: String(mundo.numero).padStart(2, '0') })), h('span', { class: 'kk-nome' }, nb(` · ${nomeMundo(mundo.numero)}`))), ' ',
    h('span', { class: 'kk-sep', 'aria-hidden': 'true' }, '· '), h('span', { class: 'kk' }, nb(`${L('missão', 'mission')} ${posNoMundo}${mi.desafio ? ` · ${t('desafioAto')}` : mi.laboratorio ? ` · ${t('laboratorio')}` : ''}`)),
    comTitulo ? h('span', { class: 'kk-tit' }, h('span', { class: 'kk-sep', 'aria-hidden': 'true' }, ' · '), tx(mi.titulo)) : null);
  const dizer = (txt) => { base.classList.remove('sem-fala'); limpar(balao).append(typeof txt === 'string' ? h('p', {}, txt) : rico(txt)); mostrarBalao(); };
  const calar = () => { limpar(balao); base.classList.add('sem-fala'); };
  // no celular a Lynx fica preso embaixo; ao rolar a página o balão recolhe para não cobrir o texto,
  // e volta quando ele tem algo novo a dizer (ou quando você toca nele)
  let rolagem = scrollY, rolandoSozinho = 0;
  // no celular o balão fica por cima da página: fala o tempo de ler e recolhe sozinho (tocar na Lynx mostra de novo)
  const celular = matchMedia('(max-width: 760px)');
  let recolher = null;
  function mostrarBalao() {
    base.classList.remove('recolhido'); rolagem = scrollY;
    clearTimeout(recolher);
    if (!celular.matches) return;
    const letras = balao.textContent.length;
    recolher = setTimeout(() => base.classList.add('recolhido'), Math.min(14000, Math.max(4500, 1500 + letras * 55)));
  }
  balao.addEventListener('pointerdown', () => clearTimeout(recolher));
  const aoRolar = () => {
    if (!base.isConnected) { removeEventListener('scroll', aoRolar); return; }
    if (Date.now() < rolandoSozinho) { rolagem = scrollY; return; }   // a rolagem foi do próprio jogo, não sua
    if (Math.abs(scrollY - rolagem) > 60) base.classList.add('recolhido');
  };
  addEventListener('scroll', aoRolar, { passive: true });
  vivo.el.addEventListener('click', mostrarBalao);
  const botao = (rot, cls, fn, attrs = {}) => h('button', { type: 'button', class: `btn ${cls || ''}`, onclick: fn, ...attrs }, rot);

  function ir(n) {
    passo = n;
    E.salvarPasso(id, Math.min(passo, total - 1));
    F.progresso(passo / total, { atual: passo + 1, total });
    som.pagina();
    const p = passos[passo];
    F.pedirConfirmacao(p !== 'abertura');
    if (p === 'abertura') return abertura();
    if (p === 'transf') return exercicio(mi.transf, true);
    if (p === 'regra') return regra();
    return exercicio(mi.etapas[p], false, p);
  }
  function focarTitulo() { const t1 = F.corpo.querySelector('h1'); if (t1) { t1.focus({ preventScroll: true }); scrollTo({ top: 0 }); } }

  function abertura() {
    limpar(F.corpo).append(
      kicker(false),
      h('h1', { tabindex: '-1' }, tx(mi.titulo)),
      fala(mi.quem || 'lynx', rico(mi.abertura)),
      mi.caso ? h('aside', { class: 'caso-real' }, h('p', { class: 'cr-rot' }, `${t('casoReal')} · ${mi.caso.data}`), rico(mi.caso.texto)) : null,
      mi.desafio && mi.quem !== 'marta' ? fala('marta', L('Uma pergunta minha antes de você começar: quem assina isso? Daqui eu só observo, e as dicas são poucas.', 'One question from me before you start: who signs this? From here I only watch, and hints are few.')) : null,
      mi.aparte ? fala(mi.aparte.quem, rico(mi.aparte.texto)) : null,
      h('section', { class: 'ideia' }, h('h2', {}, t('ideia')), ricoBlocos(mi.ideia)),
      // no celular a coluna do lado fica embaixo: lá as palavras do caso também aparecem dentro da folha
      mi.termos?.length ? h('section', { class: 'termos so-cel' }, h('h2', {}, t('termos')),
        h('dl', {}, mi.termos.map(x => h('div', { class: 'termo' }, h('dt', {}, tx(x.t)), h('dd', {}, rico(x.d, 'span')))))) : null);
    // no computador as palavras do caso ficam na coluna do lado, como nas perguntas, e a Lynx aponta para elas
    const largo = !matchMedia('(max-width: 1020px)').matches;
    notaTermos(largo);
    dizer(retomou && passo === 0 ? t('retomando') : largo && mi.termos?.length ? L('As palavras novas do caso estão aqui em cima. Quando terminar de ler, comece.', 'The case\'s new words are up here. When you finish reading, start.') : L('Quando terminar de ler, comece.', 'When you finish reading, start.'));
    limpar(F.botoes).append(botao(t('comecarMissao'), 'ouro', () => ir(1)));
    focarTitulo();
  }

  function exercicio(ex, transf, indice) {
    notaTermos(true, ex);
    reagir(null);
    const x = montarExercicio(ex);
    const retorno = h('div', { class: 'retorno', hidden: true });
    let pista = 0, demo = false, resolvido = false, certeza = null;
    const npistas = (ex.pistas || []).length;
    // no pedido e no incidente a pessoa roda quantas vezes quiser: a pergunta de certeza perderia o sentido
    const certezaEl = !x.semCerteza ? h('fieldset', { class: 'certeza' }, h('legend', {}, t('certeza')),
      ...[1, 2, 3].map(n => { const idc = `cz-${n}`; const r = h('input', { type: 'radio', name: 'certeza', id: idc, value: String(n), class: 'visualmente-oculto', onchange: () => { certeza = n; } }); return h('label', { for: idc, class: `cz cz-${n}` }, r, h('span', {}, t(`certeza${n}`))); })) : null;
    const lab = ['pedido', 'revisar', 'rubrica', 'incidente', 'contrafactual'].includes(ex.tipo);
    limpar(F.corpo).append(
      transf ? h('p', { class: 'kicker' }, t('casoNovo')) : kicker(),
      rico(ex.enunciado, 'h1', { tabindex: '-1', class: lab ? 'h1-lab' : null }),
      transf ? h('p', { class: 'sub' }, t('casoNovoTx')) : null,
      ex.apoio ? rico(ex.apoio, 'p', { class: 'apoio' }) : null,
      (ex.contexto || []).map(contexto),
      x.el, certezaEl, retorno,
      h('p', { class: 'legenda-prova', 'aria-hidden': 'true' }, h('span', {}, L('Marcas de revisão', 'Review marks')), h('span', { class: 'lp-circ' }, L('afirmação a conferir', 'claim to check')), h('span', { class: 'lp-visto' }, L('sua escolha', 'your choice'))));
    const FALAS = {
      pedido: L('Escolha as peças, rode e leia a resposta inteira antes de avaliar. A mesa tem orçamento: mais peças não quer dizer pedido melhor.', 'Pick the pieces, run it and read the whole answer before grading. The desk has a budget: more pieces doesn\'t mean a better request.'),
      revisar: L('Abra as fontes que mais pagam: o orçamento é curto. Marque cada trecho; marcar erro onde não há também custa.', 'Open the sources that pay off most: the budget is tight. Mark every passage; flagging an error where there is none costs too.'),
      rubrica: L('Avalie cada saída critério por critério, sem olhar para o tom: olhe para a fonte.', 'Grade each output criterion by criterion, ignoring the tone: look at the source.'),
      incidente: L('Ligue as regras, rode a semana e veja o que passa. Regra demais trava o dia: olhe a fricção.', 'Turn the rules on, run the week and see what gets through. Too many rules jam the day: watch the friction.'),
      contrafactual: L('Em cada par, só uma coisa mudou na entrada. Ela deveria mudar a conclusão?', 'In each pair, only one thing changed in the input. Should it change the conclusion?'),
      numero: L('Faça a conta no papel antes de digitar.', 'Do the sum on paper before typing.'), ordenar: L('Pense na ordem em que as coisas acontecem de verdade.', 'Think about the order in which things really happen.'),
      classificar: L('Um item de cada vez: em que gaveta ele cabe?', 'One item at a time: which drawer does it fit in?'),
    };
    dizer(ex.fala || (transf ? L('Caso novo. Mesma ideia, outra mesa.', 'New case. Same idea, another desk.') : FALAS[ex.tipo] || L('Escolha com calma; dá para tentar de novo.', 'Choose calmly; you can try again.')));
    if (lab) reagir('aponta');

    const bDica = botao([h('span', { class: 'ico-dica', 'aria-hidden': 'true' }), h('span', {}, t('pedirDica'))], 'segundo b-dica', () => {
      if (pista < npistas) {
        pista++;
        dizer(ex.pistas[pista - 1]);
        bDica.lastChild.textContent = pista < npistas ? `${t('pedirDica')} (${pista + 1}/${npistas + 1})` : t('exemplo');
        reagir('pensa');
      } else {
        demo = true;
        limpar(balao).append(h('p', { class: 'balao-tit' }, t('exemplo')), rico(ex.explica)); mostrarBalao();
        bDica.disabled = true;
      }
      anunciar(balao.textContent);
    });
    const bVer = botao(t('verificar'), 'ouro b-verificar', conferir);
    limpar(F.botoes).append(bDica, bVer);
    focarTitulo();

    function conferir() {
      if (resolvido) return;
      const r = x.conferir();
      retorno.hidden = false;
      if (r.vazio) { limpar(retorno).append(h('p', { class: 'retorno-tit' }, r.vazio)); retorno.className = `retorno aviso${r.fase2 ? ' fase2' : ''}`; retorno.setAttribute('role', 'status'); anunciar(r.vazio); if (r.fase2) { reagir('aponta'); dizer(r.vazio); } return; }
      const chave = `${id}.${transf ? 'T' : indice + 1}`;
      ev('resposta', { licao: id, exercicio: chave, acertou: !!r.ok, detalhe: r.detalhe });
      if (certeza) E.registrarPrevisao(id, transf ? 'transf' : indice, { certeza, acertou: !!r.ok });
      if (r.ok) {
        resolvido = true;
        x.travar();
        // depois de acertar, a certeza fica marcada e travada; se a pessoa não escolheu, o bloco sai
        if (certezaEl) { if (certeza) certezaEl.querySelectorAll('input').forEach(i => { i.disabled = true; }); else certezaEl.hidden = true; }
        const primeira = transf ? !reg.transf : !reg.etapas[indice];
        E.registrarEtapa(id, indice, { pista, demo, transf });
        if (primeira) { const g = (transf ? XP_TRANSF : lab ? XP_LAB : XP_ETAPA) / (demo ? 2 : 1); xpGanho += g; E.ganharXp(g); }
        if (lab) ev('desafio_ok', { licao: id });
        retorno.className = 'retorno ok'; retorno.setAttribute('role', 'status');
        limpar(retorno).append(
          h('p', { class: 'retorno-tit' }, h('span', { class: 'carimbo-ok', 'aria-hidden': 'true' }, '✓ OK'), ' ', lab ? L('Prova aprovada', 'Proof approved') : t('certo')),
          certeza === 3 ? h('p', { class: 'calibra' }, t('calibrou')) : null,
          r.porque ? rico(r.porque) : null, r.extra || null, ricoBlocos(ex.explica, { class: 'explica' }));
        dizer(ex.falaOk || (lab ? L('Aprovada. Leia o comentário da banca e siga.', 'Approved. Read the panel\'s comment and move on.') : L('Isso! Mais uma afirmação conferida.', 'That\'s it! One more claim checked.')));
        reagir('feliz'); som.certo();
        limpar(F.botoes).append(botao(t('seguir'), 'ouro', () => ir(passo + 1)));
        F.botoes.querySelector('button').focus();
        mostrarRetorno(retorno);
        anunciar(`${t('certo')} ${retorno.textContent}`);
      } else {
        if (r.porque || r.msg) E.registrarErro(id, r.detalhe || '');
        retorno.className = 'retorno nao'; retorno.setAttribute('role', 'alert');
        limpar(retorno).append(h('p', { class: 'retorno-tit' }, h('span', { class: 'carimbo-nao', 'aria-hidden': 'true' }, '✗'), ' ', r.quase ? t('quase') : t('ainda')),
          certeza === 3 ? h('p', { class: 'calibra' }, t('surpresa')) : null,
          r.porque ? rico(r.porque) : null, r.msg ? h('p', {}, r.msg) : null,
          h('p', { class: 'small' }, L('Ajuste e verifique de novo, ou peça uma dica.', 'Adjust and check again, or get a hint.')));
        reagir('murcha'); som.erro();
        mostrarRetorno(retorno);
        if (!(pista === 0 && npistas)) dizer(L('Hmm. Releia o retorno com calma e tente de novo.', 'Hmm. Reread the feedback calmly and try again.'));
        if (pista === 0 && npistas) { dizer(ex.pistas[0]); pista = 1; bDica.lastChild.textContent = pista < npistas ? `${t('pedirDica')} (${pista + 1}/${npistas + 1})` : t('exemplo'); }
      }
    }
  }

  // no celular, o retorno e a Lynx ficam abaixo da pergunta: rola até eles, acima do piso de botões
  function mostrarRetorno(el) {
    rolandoSozinho = Date.now() + 900;
    el.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }

  function regra() {
    limpar(F.corpo).append(kicker(), h('h1', { tabindex: '-1' }, t('regraDiario')),
      h('div', { class: 'lamina-regra' }, h('p', { class: 'lr-tit' }, tx(mi.titulo)), rico(mi.regra, 'p', { class: 'lr-regra' })));
    dizer(L('Essa vai para o caderno de regras. Você vai precisar dela.', 'This one goes into the rule notebook. You will need it.'));
    reagir('feliz');
    limpar(F.botoes).append(botao(L('Anotar e concluir', 'Write it down and finish'), 'ouro', concluir));
    focarTitulo();
  }

  function concluir() {
    const primeira = !E.estado().missoes[id]?.concluida;
    E.concluirMissao(id);
    F.pedirConfirmacao(false);
    if (primeira) { xpGanho += XP_MISSAO; E.ganharXp(XP_MISSAO); }
    ev('licao_fim', { licao: id });
    F.progresso(1, { atual: total, total, fim: true });
    som.fim();
    const d = dominio(C, id);
    const novas = novasDesde(C, E.estado(), ganhasAntes);
    const idx = C.ordem.indexOf(id);
    const prox = C.ordem[idx + 1];
    const projetoAberto = !prox && C.projeto;
    // a prova do mundo no espelho: carimbada OK quando as três missões estão feitas, com o Caio comemorando; senão, "em revisão" com "2/3"
    const feitasMundo = mundo.missoes.filter(m => E.estado().missoes[m]?.concluida).length;
    const mundoFeito = feitasMundo === mundo.missoes.length;
    const nn = String(mundo.numero).padStart(2, '0');
    const fichaDoMundo = () => h('div', { class: `vitoria${mundoFeito ? '' : ' meio'}` },
      provaEl(mundo, mundoFeito ? 'concluida' : 'disponivel', C, { conta: `${feitasMundo}/${mundo.missoes.length}`, classe: 'prova-grande' }),
      mundoFeito ? h('figure', { class: 'vitoria-caio-fig' }, h('img', { class: 'vitoria-caio', src: 'img/caio-feliz.webp', alt: '', width: 260, height: 540 }), h('figcaption', {}, h('b', {}, 'Caio: '), L('“Essa prova vai para a página!”', '“This proof is going to print!”'))) : null,
      h('p', { class: 'vitoria-tx' }, mundoFeito ? L(`Prova ${nn} carimbada no espelho da edição.`, `Proof ${nn} stamped on the edition board.`) : L(`Prova ${nn}: ${feitasMundo} de ${mundo.missoes.length} missões. Faltam ${mundo.missoes.length - feitasMundo} para o carimbo.`, `Proof ${nn}: ${feitasMundo} of ${mundo.missoes.length} missions. ${mundo.missoes.length - feitasMundo} to go for the stamp.`)));
    limpar(etiquetas); // no fim da missão as palavras do caso já não servem: sobra a Lynx comemorando
    limpar(F.corpo).append(h('div', { class: 'fim' },
      h('p', { class: 'kicker' }, tx(mi.titulo)),
      h('h1', { tabindex: '-1' }, t('fimTitulo')),
      fichaDoMundo(),
      h('p', { class: 'fim-xp' }, xpGanho ? t('fimXp', { n: xpGanho }) : L('Sem XP novo: esta você já tinha feito.', 'No new XP: you had done this one before.')),
      h('p', { class: 'fim-nivel' }, h('span', { class: 'fim-estrelas', 'aria-hidden': 'true' }, '★'.repeat(d) + '☆'.repeat(3 - d)), ' ', t('fimNivel', { n: t(`nivel${d}`) })),
      h('p', { class: 'small' }, t(`nivelExp${d}`)),
      avisoNovas(novas)));
    const faltamM = mundo.missoes.length - feitasMundo;
    const falaFim = mundoFeito ? (prox ? (() => { const mp = C.mundos.find(w => w.missoes.includes(prox)); const np = String(mp.numero).padStart(2, '0'); return L(`Mundo ${nn} fechado. A próxima prova é a do Mundo ${np}, ${nomeMundo(mp.numero)}: “${tx(C.missoes[prox].titulo)}”.`, `World ${nn} closed. The next proof is World ${np}, ${nomeMundo(mp.numero)}: “${tx(C.missoes[prox].titulo)}”.`); })()
      : (C.mundos.some(w => w.emBreve) ? L(`Mundo ${nn} fechado. As próximas provas ainda estão na gráfica: os outros mundos chegam em breve.`, `World ${nn} closed. The next proofs are still at the printer: the other worlds are coming soon.`)
        : L('As 12 provas estão carimbadas. O projeto final está aberto.', 'All 12 proofs are stamped. The final project is open.')))
      : L(`Falta${faltamM > 1 ? 'm' : ''} ${faltamM} ${faltamM > 1 ? 'missões' : 'missão'} deste mundo para a prova ganhar o carimbo.`, `${faltamM} more mission${faltamM > 1 ? 's' : ''} in this world before the proof gets its stamp.`);
    dizer(falaFim);
    // no celular a Lynx não aparece no fim (a tela cabe inteira): a fala dela vira uma linha da própria folha
    F.corpo.querySelector('.fim').append(h('p', { class: 'fim-prox' }, h('b', {}, 'Lynx: '), falaFim));
    reagir('feliz');
    limpar(F.botoes).append(
      botao(t('paraEstante'), 'segundo', () => { location.hash = '#/'; }),
      prox ? botao(t('proxima'), 'ouro', () => { location.hash = `#/missao/${prox}`; }) : projetoAberto ? botao(t('projeto'), 'ouro', () => { location.hash = '#/projeto'; }) : null);
    focarTitulo();
    anunciar(`${t('fimTitulo')}. ${xpGanho ? t('fimXp', { n: xpGanho }) : ''}`);
  }

  ir(passo);
}
