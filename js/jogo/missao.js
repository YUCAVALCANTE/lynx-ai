// Lynx.ai: uma missão inteira em tela focada, um passo por vez.
// Abertura em duas folhas (o caso; a ideia) → etapas → caso novo (transferência) → regra para o caderno → fim.
// No fim de um mundo, a cerimônia: a prova voa para a cortiça e leva o carimbo OK em folha prata, a luz acende a próxima.
import { aindaFechada } from './cuidados.js';
import { t, tx, L, nomeMundo } from './i18n.js';
import { h, rico, ricoBlocos, fala, anunciar, limpar } from './ui.js';
import * as E from './estado.js';
import { abrirFoco } from './foco.js';
import { montarExercicio, contexto } from './exercicios.js';
import { enunciadoLab, restoLab } from './laboratorio.js';
import { som, vozDoBicho } from './sons.js';
import { ev } from './metricas.js';
import { dominio, liberada } from './progresso.js';
import { idsGanhas, novasDesde, avisoNovas } from './conquistas.js';
import { provaEl, marcarCarimbo } from './provas.js';

const XP_ETAPA = 10, XP_LAB = 20, XP_TRANSF = 20, XP_MISSAO = 25;
export const TIPOS_LAB = ['pedido', 'revisar', 'rubrica', 'incidente', 'contrafactual'];

// o retorno como bilhete da editora: papel menor colado com fita, com o carimbo de borracha inclinado
export function bilhete(tipo, carimbo, titulo, ...resto) {
  return [h('span', { class: `carimbo-ret ${tipo}`, 'aria-hidden': 'true' }, carimbo), h('p', { class: 'retorno-tit' }, titulo), ...resto];
}

// palavras do caso: na coluna do lado (computador) ou como a gaveta "Palavras do caso · N ›" no pé da folha
export function gavetaPalavras(lista, { aberta = false, noPe = false } = {}) {
  if (!lista?.length) return null;
  const ficha = tm => h('div', { class: 'etiqueta' }, h('dt', {}, tx(tm.t)), h('dd', {}, rico(tm.d, 'span')));
  // na coluna do lado, cada palavra é uma etiqueta inteira: a primeira aberta, as outras dobradas (só o nome, como uma
  // tira de papel presa); abrir uma dobra as outras. Nada fica cortado nem sob degradê.
  const dobra = (tm, k) => {
    const d = h('details', { class: 'etiqueta etiqueta-dobra' }, h('summary', { class: 'et-t' }, tx(tm.t)), h('div', { class: 'et-d' }, rico(tm.d, 'span')));
    d.open = k === 0;
    d.addEventListener('toggle', () => { if (d.open) d.parentElement?.querySelectorAll('details.etiqueta-dobra').forEach(o => { if (o !== d) o.open = false; }); });
    return d;
  };
  const corpo = h('div', { class: 'nota-corpo' }, noPe ? h('dl', { class: 'nota-termos' }, lista.map(ficha)) : h('div', { class: 'nota-termos' }, lista.map(dobra)));
  const caixa = h('details', { class: `nota-pal${noPe ? ' no-pe' : ''}` }, h('summary', { class: 'nota-tit aba-papel' }, L('Palavras do caso', 'Words in this case'), h('span', { class: 'nota-n' }, `\u00a0·\u00a0${lista.length}`)), corpo);
  caixa.open = aberta;
  return caixa;
}

// Nas perguntas de resposta pronta, chutar até acertar não dá a marca máxima. Onde se monta, roda ou escreve, tentar faz parte e não conta.
const RESPOSTA = ['escolha', 'multipla', 'classificar', 'ordenar', 'numero'];

export function telaMissao(C, raiz, id) {
  const mi = C.missoes[id];
  if (!mi || !liberada(C, id)) { if (mi) aindaFechada(); location.replace('#/'); return; }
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
  const M = F.mascote({ quem: 'lynx' });
  const reagir = tipo => M.reagir(tipo);
  const dizer = txt => M.dizer(txt);
  const etiquetas = h('div', { class: 'etiquetas', role: 'region', tabindex: '0', 'aria-label': L('Palavras do caso', 'Words in this case') });
  F.lado.prepend(etiquetas);
  const largo = () => !matchMedia('(max-width: 1020px)').matches;
  // só as palavras da etapa atual (as que aparecem no enunciado, nas opções ou na ficha)
  const textoDe = ex => { try { return JSON.stringify(ex).toLowerCase(); } catch { return ''; } };
  const GENERICAS = new Set(['respo', 'pergu', 'texto', 'fonte']);
  const raiz4 = w => w.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(p => p.length > 3).map(p => p.slice(0, 5)).filter(p => !GENERICAS.has(p));
  const termosDe = ex => {
    const todos = mi.termos || [];
    if (!ex) return todos;
    const alvo = textoDe(ex).normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    let lista = todos.filter(tm => { const r = raiz4(tx(tm.t)); return r.length && r.every(p => alvo.includes(p)); });
    if (!lista.length) lista = todos.filter(tm => raiz4(tx(tm.t)).some(p => alvo.includes(p)));
    if (!lista.length && TIPOS_LAB.includes(ex.tipo)) lista = todos;
    return lista;
  };
  // computador: na coluna do lado; celular e tablet: a gaveta no pé da folha (a folha é montada antes desta chamada)
  const notaTermos = (lista) => {
    limpar(etiquetas);
    if (!lista?.length) return;
    if (largo()) { etiquetas.append(gavetaPalavras(lista, { aberta: true })); return; }
    F.corpo.append(gavetaPalavras(lista, { noPe: true }));
  };
  F.corpo.addEventListener('lab-rodou', e => { reagir(e.detail?.humor || 'aponta'); dizer(L('Leia o resultado com calma. Dá para mudar e rodar de novo quantas vezes quiser.', 'Read the result calmly. You can change things and run it again as often as you like.')); });
  ev('licao_inicio', { licao: id });

  const nb = x => x.replace(/ /g, '\u00a0');
  const kicker = (comTitulo = true) => h('p', { class: 'kicker kicker-missao' },
    h('span', { class: 'kk' }, nb(t('mundo', { n: String(mundo.numero).padStart(2, '0') })), h('span', { class: 'kk-nome' }, nb(` · ${nomeMundo(mundo.numero)}`))), ' ',
    h('span', { class: 'kk-sep', 'aria-hidden': 'true' }, '· '), h('span', { class: 'kk' }, nb(`${L('missão', 'mission')} ${posNoMundo}${mi.desafio ? ` · ${t('desafioAto')}` : mi.laboratorio ? ` · ${t('laboratorio')}` : ''}`)),
    comTitulo ? h('span', { class: 'kk-tit' }, h('span', { class: 'kk-sep', 'aria-hidden': 'true' }, ' · '), tx(mi.titulo)) : null);
  const botao = (rot, cls, fn, attrs = {}) => h('button', { type: 'button', class: `btn ${cls || ''}`, onclick: fn, ...attrs }, rot);

  function ir(n) {
    passo = n;
    F.corpo.classList.remove('resolvida');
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

  // o caso real como recorte de jornal colado na prova (borda serrilhada e fita)
  const recorte = c => h('aside', { class: 'caso-real recorte' }, h('p', { class: 'cr-rot' }, `${t('casoReal')} · ${c.data}`), rico(c.texto));

  // abertura em duas folhas: o caso (a fala, o recorte e os apartes) e a ideia (com as palavras do caso)
  function abertura(folha = 1) {
    if (folha === 1) {
      limpar(F.corpo).append(
        kicker(false),
        h('h1', { tabindex: '-1' }, tx(mi.titulo)),
        fala(mi.quem || 'lynx', rico(mi.abertura)),
        mi.caso ? recorte(mi.caso) : null,
        mi.desafio && mi.quem !== 'marta' ? fala('marta', L('Uma pergunta minha antes de você começar: quem assina isso? Daqui eu só observo, e as dicas são poucas.', 'One question from me before you start: who signs this? From here I only watch, and hints are few.')) : null,
        mi.aparte ? fala(mi.aparte.quem, rico(mi.aparte.texto)) : null,
        h('p', { class: 'folha-n', 'aria-hidden': 'true' }, L('Folha 1 de 2 · o caso', 'Sheet 1 of 2 · the case')));
      notaTermos(null);
      reagir(null);
      dizer(retomou && passo === 0 ? t('retomando') : L('Leia o caso. Na próxima folha, a ideia que resolve.', 'Read the case. On the next sheet, the idea that solves it.'));
      limpar(F.botoes).append(botao(L('Ler a ideia', 'Read the idea'), 'ouro b-folha', () => abertura(2)));
      return focarTitulo();
    }
    limpar(F.corpo).append(
      kicker(true),
      h('h1', { tabindex: '-1' }, t('ideia')),
      h('section', { class: 'ideia' }, ricoBlocos(mi.ideia)),
      h('p', { class: 'folha-n', 'aria-hidden': 'true' }, L('Folha 2 de 2 · a ideia', 'Sheet 2 of 2 · the idea')));
    notaTermos(mi.termos);
    reagir('aponta');
    dizer(largo() && mi.termos?.length ? L('As palavras novas do caso estão aqui em cima. Quando terminar de ler, comece.', 'The case\'s new words are up here. When you finish reading, start.') : L('Quando terminar de ler, comece.', 'When you finish reading, start.'));
    limpar(F.botoes).append(botao(L('Voltar', 'Back'), 'couro b-voltar', () => abertura(1)), botao(t('comecarMissao'), 'ouro', () => ir(1)));
    focarTitulo();
  }

  function exercicio(ex, transf, indice) {
    reagir(null);
    F.corpo.classList.remove('resolvida');
    const x = montarExercicio(ex);
    const retorno = h('div', { class: 'retorno bilhete', hidden: true });
    let chutes = 0, pista = 0, demo = false, resolvido = false, certeza = null;
    const npistas = (ex.pistas || []).length;
    const lab = TIPOS_LAB.includes(ex.tipo);
    // três batidas de carimbo de borracha; a escolhida fica batida (forte, inclinada) também depois de verificar
    const certezaEl = !x.semCerteza ? h('fieldset', { class: 'certeza' }, h('legend', {}, t('certeza')),
      ...[1, 2, 3].map(n => { const idc = `cz-${n}`; const r = h('input', { type: 'radio', name: 'certeza', id: idc, value: String(n), class: 'visualmente-oculto', onchange: () => { certeza = n; } }); return h('label', { for: idc, class: `cz cz-${n}` }, r, h('span', {}, t(`certeza${n}`))); })) : null;
    // depois de verificar, no celular, as opções não escolhidas e os outros carimbos de certeza se recolhem (a folha
    // não rola à toa); "Trocar a resposta" (no erro) ou "Outras opções" (no acerto) abre tudo de novo
    const fichasEl = lab ? null : x.el.classList?.contains('fichas') ? x.el : x.el.querySelector?.('.fichas');
    const outras = fichasEl ? h('button', { type: 'button', class: 'ver-outras', hidden: true, onclick: () => abrirOpcoes() }, '') : null;
    function recolher(ok) {
      if (!fichasEl) return;
      fichasEl.classList.add('recolhida'); certezaEl?.classList.add('recolhida');
      outras.textContent = ok ? L('Outras opções', 'Other options') : L('Trocar a resposta', 'Change the answer');
      outras.hidden = false;
    }
    function abrirOpcoes() {
      fichasEl.classList.remove('recolhida'); certezaEl?.classList.remove('recolhida'); outras.hidden = true;
      (fichasEl.querySelector('input:checked:not(:disabled)') || fichasEl.querySelector('input:not(:disabled)'))?.focus({ preventScroll: true });
    }
    fichasEl?.addEventListener('change', () => { if (outras && !outras.hidden && !resolvido) { fichasEl.classList.remove('recolhida'); } });
    limpar(F.corpo).append(
      transf ? h('p', { class: 'kicker' }, t('casoNovo')) : kicker(),
      ...(lab ? (() => { const e = enunciadoLab(ex.enunciado); return [rico(e.titulo, 'h1', { tabindex: '-1', class: 'h1-lab' }), ...restoLab(e.resto)]; })()
        : [rico(ex.enunciado, 'h1', { tabindex: '-1' })]),
      transf ? h('p', { class: 'sub' }, t('casoNovoTx')) : null,
      ex.apoio ? rico(ex.apoio, 'p', { class: 'apoio' }) : null,
      lab && ex.tipo === 'rubrica' ? null : (ex.contexto || []).map(contexto),
      x.el, outras, certezaEl, retorno,
      lab ? null : h('p', { class: 'legenda-prova', 'aria-hidden': 'true' }, h('span', {}, L('Marcas de revisão', 'Review marks')), h('span', { class: 'lp-circ' }, L('afirmação a conferir', 'claim to check')), h('span', { class: 'lp-visto' }, L('sua escolha', 'your choice'))));
    notaTermos(termosDe(ex));
    const FALAS = {
      pedido: L('Ponha as peças no componedor, rode e leia a resposta inteira antes de avaliar. Mais peças não quer dizer pedido melhor.', 'Set the pieces in the composing stick, run it and read the whole answer before grading. More pieces doesn\'t mean a better request.'),
      revisar: L('Abra as fontes que mais pagam: o orçamento é curto. Escolha uma caneta e marque cada trecho na galé.', 'Open the sources that pay off most: the budget is tight. Pick a pen and mark every passage on the galley.'),
      rubrica: L('Uma resposta por vez: carimbe cada critério na margem, olhando para a fonte, não para o tom.', 'One answer at a time: stamp each criterion in the margin, looking at the source, not the tone.'),
      incidente: L('Pregue os cartazes no quadro do turno e rode a semana. Tachinha demais trava o dia.', 'Pin the notices on the shift board and run the week. Too many pins jam the day.'),
      contrafactual: L('Duas provas na mesa de luz: só uma coisa mudou na entrada. Ela deveria mudar a conclusão?', 'Two proofs on the light table: only one thing changed in the input. Should it change the conclusion?'),
      numero: L('Faça a conta no papel antes de digitar.', 'Do the sum on paper before typing.'), ordenar: L('Pense na ordem em que as coisas acontecem de verdade.', 'Think about the order in which things really happen.'),
      classificar: L('Um item de cada vez: em que gaveta ele cabe?', 'One item at a time: which drawer does it fit in?'),
    };
    dizer(ex.fala || (transf ? L('Caso novo. Mesma ideia, outra mesa.', 'New case. Same idea, another desk.') : FALAS[ex.tipo] || L('Escolha com calma; dá para tentar de novo.', 'Choose calmly; you can try again.')));
    if (lab) reagir('aponta');

    const bDica = botao([h('span', { class: 'ico-dica', 'aria-hidden': 'true' }), h('span', {}, t('pedirDica'))], 'segundo b-dica', () => {
      if (pista < npistas) {
        pista++;
        dizer(ex.pistas[pista - 1]);
        rotularDica();
        reagir('pensa');
      } else {
        demo = true;
        M.dizer(h('p', { class: 'balao-tit' }, t('exemplo')), rico(ex.explica));
        bDica.disabled = true;
      }
      anunciar(M.balao.textContent);
    });
    // o contador da dica vai num selo pequeno: o rótulo cabe numa linha
    // no celular o verbo sai ("Dica", "Hint"): o nome inteiro continua no texto do botão
    const rotDica = () => { const tx0 = t('pedirDica'), k = tx0.lastIndexOf(' '); return k < 0 ? [tx0] : [h('span', { class: 'dica-pre' }, tx0.slice(0, k + 1)), h('span', { class: 'dica-n' }, tx0.slice(k + 1))]; };
    function rotularDica() { bDica.lastChild.replaceChildren(...(pista < npistas ? [...rotDica(), ...(pista ? [' ', h('small', { class: 'b-selo' }, `${pista + 1}/${npistas + 1}`)] : [])] : [t('exemplo')])); }
    const bVer = botao(t('verificar'), 'ouro b-verificar', conferir);
    rotularDica();
    // no laboratório o piso segue as etapas da bancada (rodar, próximo par, avaliar...); na última, Verificar
    const montarPiso = () => {
      if (resolvido) return;
      const pr = x.principal?.();
      // a certeza só aparece na folha do Verificar (nas etapas do meio ela só ocuparia espaço)
      if (certezaEl) certezaEl.hidden = !!pr;
      limpar(F.botoes).append(bDica, pr ? botao(pr.rotulo, `ouro b-lab ${pr.classe || ''}`, pr.acao) : bVer);
    };
    x.aoMudar?.(montarPiso);
    montarPiso();
    focarTitulo();

    function conferir() {
      if (resolvido) return;
      const r = x.conferir();
      retorno.hidden = false;
      if (r.vazio) {
        limpar(retorno).append(bilhete('aviso', L('Falta', 'Missing'), r.vazio));
        retorno.className = `retorno bilhete aviso${r.fase2 ? ' fase2' : ''}`; retorno.setAttribute('role', 'status'); anunciar(r.vazio);
        if (r.fase2) { reagir('aponta'); dizer(r.vazio); montarPiso(); }
        mostrarRetorno(retorno);
        return;
      }
      const chave = `${id}.${transf ? 'T' : indice + 1}`;
      ev('resposta', { licao: id, exercicio: chave, acertou: !!r.ok, detalhe: r.detalhe });
      if (certeza) E.registrarPrevisao(id, transf ? 'transf' : indice, { certeza, acertou: !!r.ok });
      if (r.ok) {
        resolvido = true;
        x.travar();
        x.el.classList?.add('travado');
        F.corpo.classList.add('resolvida');
        if (certezaEl) { if (certeza) { certezaEl.classList.add('batida'); certezaEl.querySelectorAll('input').forEach(i => { i.disabled = true; }); } else certezaEl.hidden = true; }
        const primeira = transf ? !reg.transf : !reg.etapas[indice];
        E.registrarEtapa(id, indice, { pista, demo, transf, erro: chutes });
        if (primeira) { const g = (transf ? XP_TRANSF : lab ? XP_LAB : XP_ETAPA) / (demo ? 2 : 1); xpGanho += g; E.ganharXp(g); }
        if (lab) ev('desafio_ok', { licao: id });
        retorno.className = 'retorno bilhete ok'; retorno.setAttribute('role', 'status');
        // no laboratório, o resumo fica à vista e o porquê de cada item vem recolhido
        const porQue = lab ? h('details', { class: 'porque-dobra' }, h('summary', {}, L('Ver o porquê, item por item', 'See why, item by item')), r.extra || null, ricoBlocos(ex.explica, { class: 'explica' })) : null;
        limpar(retorno).append(bilhete('ok', 'OK', lab ? L('Prova aprovada', 'Proof approved') : t('certo'),
          certeza === 3 ? h('p', { class: 'calibra' }, t('calibrou')) : null,
          r.porque ? rico(r.porque) : null,
          lab ? porQue : [r.extra || null, ricoBlocos(ex.explica, { class: 'explica' })]));
        dizer(ex.falaOk || (lab ? L('Aprovada. O porquê de cada item está dobrado no bilhete.', 'Approved. The reason for each item is folded in the note.') : L('Mais uma afirmação conferida.', 'One more claim checked.')));
        reagir('feliz'); som.certo();
        recolher(true);
        limpar(F.botoes).append(botao(t('seguir'), 'ouro', () => ir(passo + 1)));
        F.botoes.querySelector('button').focus();
        mostrarRetorno(retorno);
        anunciar(`${lab ? L('Prova aprovada', 'Proof approved') : t('certo')}. ${retorno.textContent}`);
      } else {
        if (RESPOSTA.includes(ex.tipo)) chutes++;
        if (r.porque || r.msg) E.registrarErro(id, r.detalhe || '');
        retorno.className = 'retorno bilhete nao'; retorno.setAttribute('role', 'alert');
        limpar(retorno).append(bilhete('nao', L('Volta', 'Back'), r.quase ? t('quase') : t('ainda'),
          certeza === 3 ? h('p', { class: 'calibra' }, t('surpresa')) : null,
          r.porque ? rico(r.porque) : null, r.msg ? h('p', {}, r.msg) : null,
          h('p', { class: 'small' }, L('Ajuste e verifique de novo, ou peça uma dica.', 'Adjust and check again, or get a hint.'))));
        reagir('murcha'); som.erro();
        recolher(false);
        mostrarRetorno(retorno);
        if (!(pista === 0 && npistas)) dizer(L('Hmm. Releia o bilhete com calma e tente de novo.', 'Hmm. Reread the note calmly and try again.'));
        if (pista === 0 && npistas) { dizer(ex.pistas[0]); pista = 1; rotularDica(); }
        reagir('murcha');
      }
    }
  }

  function mostrarRetorno(el) {
    el.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }

  function regra() {
    limpar(F.corpo).append(kicker(), h('h1', { tabindex: '-1' }, t('regraDiario')),
      h('div', { class: 'lamina-regra' }, h('p', { class: 'lr-tit' }, tx(mi.titulo)), rico(mi.regra, 'p', { class: 'lr-regra' })));
    notaTermos(null);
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
    som.fim();
    setTimeout(() => { if (F.corpo.isConnected && F.corpo.querySelector('.fim')) vozDoBicho(); }, 2100); // depois da música, o bicho comemora
    const d = dominio(C, id);
    const novas = novasDesde(C, E.estado(), ganhasAntes);
    const idx = C.ordem.indexOf(id);
    const prox = C.ordem[idx + 1];
    const projetoAberto = !prox && C.projeto;
    const feitasMundo = mundo.missoes.filter(m => E.estado().missoes[m]?.concluida).length;
    const mundoFeito = feitasMundo === mundo.missoes.length;
    const nn = String(mundo.numero).padStart(2, '0');
    if (mundoFeito && primeira) marcarCarimbo(mundo.numero);
    F.progresso(1, { atual: total, total, fim: true, palavra: mundoFeito ? L(`Mundo ${nn}`, `World ${nn}`) : undefined });
    const proxMundo = C.mundos[mundo.numero];
    // a cerimônia no espelho: a prova do mundo voa para a cortiça e leva o carimbo; a luz da aurora acende até a próxima
    // (com movimento reduzido, a cena já aparece no estado final: selo batido, faíscas paradas, luz acesa até a próxima)
    const cerimonia = mundoFeito ? h('div', { class: 'cerimonia', 'aria-hidden': 'true' },
      h('div', { class: 'cer-cortica' },
        h('span', { class: 'cer-rot' }, L('Espelho da edição', 'Edition board')),
        h('span', { class: 'cer-aurora' }),
        h('div', { class: 'cer-prova voa' }, provaEl(mundo, 'concluida', C, { classe: 'prova-grande' }),
          h('span', { class: 'cer-carimbador' }, h('span', { class: 'cc-cabo' }), h('span', { class: 'cc-base' })),
          h('span', { class: 'cer-selo' }, h('b', {}, 'OK'), h('small', {}, L(`Mundo ${nn}`, `World ${nn}`))),
          h('span', { class: 'cer-faiscas' }, Array.from({ length: 9 }, (_, k) => h('i', { class: `f${k}` })))),
        proxMundo ? h('span', { class: 'cer-luz' }) : null,
        proxMundo ? h('div', { class: 'cer-prova prox' }, provaEl(proxMundo, 'disponivel', C, { classe: 'prova-grande' }),
          h('span', { class: 'cer-prox-tag' }, L(`Acende: ${String(proxMundo.numero).padStart(2, '0')}`, `Lit: ${String(proxMundo.numero).padStart(2, '0')}`), h('span', { class: 'cpt-nome' }, ` · ${nomeMundo(proxMundo.numero)}`))) : null,
        h('span', { class: 'cer-montante' }, h('img', { class: 'cer-caio', src: 'img/cena-caio-feliz.webp', alt: '', width: 128, height: 214 }))))
      : h('div', { class: 'vitoria meio' }, provaEl(mundo, 'disponivel', C, { conta: `${feitasMundo}/${mundo.missoes.length}`, classe: 'prova-grande' }));
    const txtProva = mundoFeito ? L(`Prova ${nn} carimbada no espelho da edição.`, `Proof ${nn} stamped on the edition board.`)
      : L(`Prova ${nn}: ${feitasMundo} de ${mundo.missoes.length} missões. Faltam ${mundo.missoes.length - feitasMundo} para o carimbo.`, `Proof ${nn}: ${feitasMundo} of ${mundo.missoes.length} missions. ${mundo.missoes.length - feitasMundo} to go for the stamp.`);
    limpar(etiquetas);
    limpar(F.corpo).append(h('div', { class: `fim${mundoFeito ? ' fim-mundo' : ''}` },
      h('p', { class: 'kicker' }, mundoFeito ? `${t('fimTitulo')} · ${tx(mi.titulo)}` : tx(mi.titulo)),
      h('h1', { tabindex: '-1' }, mundoFeito ? L(`Mundo ${nn} fechado`, `World ${nn} closed`) : t('fimTitulo')),
      cerimonia,
      h('p', { class: 'vitoria-tx' }, txtProva),
      h('div', { class: 'fim-placar' },
        h('p', { class: 'fim-xp' }, xpGanho ? t('fimXp', { n: xpGanho }) : L('Sem XP novo: esta você já tinha feito.', 'No new XP: you had done this one before.')),
        h('p', { class: 'fim-nivel' }, h('span', { class: 'fim-estrelas', 'aria-hidden': 'true' }, '★'.repeat(d) + '☆'.repeat(3 - d)), ' ', t('fimNivel', { n: t(`nivel${d}`) }))),
      h('p', { class: 'small' }, t(`nivelExp${d}`)),
      avisoNovas(novas)));
    const faltamM = mundo.missoes.length - feitasMundo;
    const falaFim = mundoFeito ? (prox ? (() => { const mp = C.mundos.find(w => w.missoes.includes(prox)); const np = String(mp.numero).padStart(2, '0'); return L(`Mundo ${nn} fechado. A próxima prova é a do Mundo ${np}, ${nomeMundo(mp.numero)}: “${tx(C.missoes[prox].titulo)}”.`, `World ${nn} closed. The next proof is World ${np}, ${nomeMundo(mp.numero)}: “${tx(C.missoes[prox].titulo)}”.`); })()
      : L('As 12 provas estão carimbadas. O projeto final está aberto.', 'All 12 proofs are stamped. The final project is open.'))
      : L(`Falta${faltamM > 1 ? 'm' : ''} ${faltamM} ${faltamM > 1 ? 'missões' : 'missão'} deste mundo para a prova ganhar o carimbo.`, `${faltamM} more mission${faltamM > 1 ? 's' : ''} in this world before the proof gets its stamp.`);
    dizer(falaFim);
    reagir('feliz');
    limpar(F.botoes).append(
      botao(L('‹ Espelho', '‹ Board'), 'segundo', () => { location.hash = '#/'; }, { 'aria-label': t('paraEstante') }),
      prox ? botao(mundoFeito ? (() => { const np = String(C.mundos.find(w => w.missoes.includes(prox)).numero).padStart(2, '0'); return L(`Prova ${np} ›`, `Proof ${np} ›`); })() : t('proxima'), 'ouro', () => { location.hash = `#/missao/${prox}`; }) : projetoAberto ? botao(t('projeto'), 'ouro', () => { location.hash = '#/projeto'; }) : null);
    focarTitulo();
    anunciar(`${F.corpo.querySelector('h1').textContent}. ${xpGanho ? t('fimXp', { n: xpGanho }) : ''}`);
  }

  ir(passo);
}
