// Lynx.ai: as bancadas do laboratório (as regras ficam em lab-regras.js, que o CI também usa). Cada uma é um LUGAR da
// redação, um passo por vez, com a ação principal no piso de botões (rodar, próxima resposta, próximo par...) e, no
// último passo, Verificar. Por baixo, controles nativos (caixas de marcar e rádios) com rótulo de texto: nada depende
// só de cor nem de arrastar.
//   pedido         a mesa de pedido: tipos da gaveta vão para o componedor; régua de paicas como orçamento; a prova
//                  impressa sai da prensa; a ficha de revisão leva carimbos na margem
//   revisar        a galé com as marcas de revisor na margem: escolha o trecho, marque com as canetas, severidade e
//                  correção só no trecho marcado; as fontes ficam numa pasta fixa no alto
//   rubrica        uma resposta por vez, com a fonte primária presa ao lado e a ficha de avaliação carimbada
//   incidente      o quadro do turno: cartazes pregados com tachinhas (fricção); a semana chega em fichas
//   contrafactual  duas provas lado a lado na mesa de luz, com a diferença circulada e o veredito em carimbo
import { L, tx } from './i18n.js';
import { h, s, rico, ricoBlocos, colarFim } from './ui.js';
import { contexto } from './exercicios.js';
import { bichoVivo } from './mascote.js';
import {
  MARCAS, SEVERIDADES, ESCALA, custoDoPedido, respostaDoPedido, rodarCasos, conferirPedido, notaDaRubrica,
  conferirRevisao, conferirRubrica, notaDaSaida, custoDosControles, rodarIncidentes, conferirIncidente, conferirContrafactual,
} from './lab-regras.js';

let serie = 0;
const novoId = p => `${p}-${++serie}`;
const milhar = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, L('.', ','));
const plural = (n, um, varios) => `${n} ${n === 1 ? tx(um) : tx(varios)}`;

// o símbolo de cada marca de revisor; a ampulheta é um traço (nada de emoji colorido)
export function simbolo(m) {
  if (m === 'desatualizada') {
    return s('svg', { class: 'mk-svg', viewBox: '0 0 16 16', 'aria-hidden': 'true', focusable: 'false' },
      s('path', { d: 'M4 2h8M4 14h8M5 2c0 4 6 4 6 6s-6 2-6 6M11 2c0 4-6 4-6 6s6 2 6 6', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.6', 'stroke-linecap': 'round' }));
  }
  return MARCAS[m].s;
}

// tiras de papel com rádio (o mesmo visual das alternativas de escolha)
function tiras(opcoes, legenda, aoMudar) {
  const nome = novoId('tira');
  const inputs = [];
  const fs = h('fieldset', { class: 'lab-tiras' }, h('legend', {}, rico(legenda, 'span')),
    h('div', { class: 'fichas' }, opcoes.map((o, i) => {
      const id = novoId('op');
      const inp = h('input', { type: 'radio', id, name: nome, value: String(i), class: 'visualmente-oculto', onchange: () => aoMudar && aoMudar(i) });
      inputs.push(inp);
      return h('label', { class: 'ficha ficha-radio', for: id, 'data-op': String(i) }, inp, h('span', { class: 'l', 'aria-hidden': 'true' }, 'ABCDEFG'[i]), rico(o.texto, 'span', { class: 'ft' }), h('span', { class: 'marc', 'aria-hidden': 'true', 'data-escolhida': L('escolhida', 'chosen') }));
    })));
  return { el: fs, valor: () => { const i = inputs.findIndex(x => x.checked); return i < 0 ? null : i; }, inputs };
}

// carimbos de borracha (rádios em linha): [{valor, rotulo}]
function carimbos(legenda, itens, aoMudar, classe = '') {
  const nome = novoId('cb');
  const inputs = [];
  const fs = h('fieldset', { class: `lab-carimbos ${classe}` }, h('legend', {}, legenda),
    h('div', { class: 'cb-linha' }, itens.map(it => {
      const id = novoId('cbi');
      const inp = h('input', { type: 'radio', id, name: nome, value: it.valor, class: 'visualmente-oculto', onchange: () => aoMudar && aoMudar(it.valor) });
      inputs.push(inp);
      return h('label', { class: `carimbo-op v-${it.valor}`, for: id, 'data-v': it.valor }, inp, h('span', {}, it.rotulo));
    })));
  return { el: fs, inputs, valor: () => inputs.find(i => i.checked)?.value ?? null, limpar: () => inputs.forEach(i => { i.checked = false; }) };
}

// a ficha pautada e a carimbeira: um carimbo de borracha fica "na mão" (rádio) e cada critério tem a sua casa na margem
// da ficha (botão): tocar a casa bate o carimbo que está na mão. Nada de fileira de botões por critério.
//   criterios: [{ id, rotulo: Node, nota: texto }]; tipos: [{ valor, rotulo }]; aoBater(id, valor)
function fichaCarimbada({ titulo, criterios, tipos, aoBater, classe = '' }) {
  const nome = novoId('mao');
  let naMao = tipos[0].valor, travada = false;
  const valores = {};
  const radios = tipos.map((tp, k) => {
    const id = novoId('cbm');
    const inp = h('input', { type: 'radio', id, name: nome, value: tp.valor, class: 'visualmente-oculto', onchange: () => { naMao = tp.valor; } });
    if (k === 0) inp.checked = true;
    return h('label', { class: `carimbo-borracha v-${tp.valor}`, for: id, 'data-v': tp.valor, 'data-mao': L('na mão', 'in hand') }, inp,
      h('span', { class: 'cbb-cabo', 'aria-hidden': 'true' }), h('span', { class: 'cbb-base' }, tp.rotulo));
  });
  const entradas = () => radios.map(r => r.querySelector('input'));
  const bandeja = h('fieldset', { class: 'carimbeira' }, h('legend', {}, L('Carimbo na mão', 'Stamp in hand')), h('div', { class: 'cbb-lista' }, radios));
  const linhas = criterios.map((c, k) => {
    const idTx = novoId('crt');
    const marca = h('span', { class: 'fl-marca', 'aria-hidden': 'true' });
    const estado = h('span', { class: 'fl-estado visualmente-oculto' }, L(': sem carimbo', ': no stamp'));
    const btn = h('button', { type: 'button', class: 'fl-margem', 'aria-describedby': idTx, 'data-crit': c.id, 'data-vazio': L('bata aqui', 'stamp here') },
      h('span', { class: 'visualmente-oculto' }, L(`Bater o carimbo na mão em C${k + 1}`, `Stamp C${k + 1} with the stamp in hand`)), estado, marca);
    const li = h('li', { class: 'ficha-linha', 'data-crit': c.id }, btn,
      h('p', { class: 'fl-tx', id: idTx }, h('span', { class: 'crit-n', 'aria-hidden': 'true' }, `C${k + 1}`), ' ', c.rotulo, c.nota ? h('small', { class: 'peso' }, ` · ${c.nota}`) : null));
    li.style.setProperty('--gira', `${[-7, 4, -3, 6, -5, 2][k % 6]}deg`);
    btn.addEventListener('click', () => {
      if (travada) return;
      valores[c.id] = naMao;
      pintar(c.id);
      aoBater(c.id, naMao);
    });
    return { c, li, btn, marca, estado };
  });
  function pintar(id) {
    const x = linhas.find(l => l.c.id === id);
    const v = valores[id];
    const tp = tipos.find(t => t.valor === v);
    x.li.className = `ficha-linha${v ? ` batido v-${v}` : ''}`;
    x.marca.textContent = tp ? tp.rotulo : '';
    x.estado.textContent = tp ? `: ${L('carimbado', 'stamped')} ${tp.rotulo}` : L(': sem carimbo', ': no stamp');
  }
  const el = h('div', { class: `ficha-rev ficha-pautada ${classe}` }, titulo ? h('p', { class: 'nota-tit' }, titulo) : null, bandeja,
    h('ol', { class: 'ficha-linhas' }, linhas.map(l => l.li)));
  return {
    el, valores,
    primeira: () => linhas[0].btn,
    limpar() { for (const k of Object.keys(valores)) delete valores[k]; linhas.forEach(l => pintar(l.c.id)); },
    travar() { travada = true; linhas.forEach(l => { l.btn.disabled = true; }); entradas().forEach(i => { i.disabled = true; }); },
  };
}

// o enunciado longo do laboratório: a primeira frase é o título; o resto, um parágrafo em corpo de leitura
export function enunciadoLab(o) {
  const tudo = String(tx(o));
  const m = tudo.match(/^(.+?[.!?:])\s+(?=[A-ZÀ-Ý“"])/s);
  if (!m || m[1].length < 12 || tudo.length - m[1].length < 30) return { titulo: tudo, resto: null };
  return { titulo: m[1], resto: tudo.slice(m[0].length) };
}

// o resto do enunciado: no celular vem em duas linhas, com "Ler tudo" (só aparece se o texto passa disso); o leitor de
// tela lê o parágrafo inteiro de qualquer jeito
export function restoLab(resto) {
  if (!resto) return [];
  const p = rico(resto, 'p', { class: 'h1-resto' });
  const b = h('button', { type: 'button', class: 'ler-caso ler-resto', 'aria-hidden': 'true', tabindex: '-1', hidden: true, onclick: () => {
    const ab = p.classList.toggle('aberto'); b.textContent = ab ? L('Recolher', 'Fold') : L('Ler tudo', 'Read all');
  } }, L('Ler tudo', 'Read all'));
  requestAnimationFrame(() => { if (p.isConnected && p.scrollHeight > p.clientHeight + 2) b.hidden = false; });
  return [p, b];
}

// o leque: uma fileira que desliza para o lado (gaveta de tipos, pilha de cartazes, fichas da semana), com setas
// para quem usa mouse ou teclado; tocar e arrastar também desliza
function setasLeque(lista, rot) {
  const passo = dir => {
    const w = (lista.firstElementChild?.getBoundingClientRect().width || 220) + 12;
    lista.scrollBy({ left: dir * w, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };
  return [h('span', { class: 'leque-dica', 'aria-hidden': 'true' }, L('deslize ›', 'swipe ›')), h('span', { class: 'leque-setas' },
    h('button', { type: 'button', class: 'leque-seta', 'aria-label': L(`${rot}: voltar`, `${rot}: back`), onclick: () => passo(-1) }, h('span', { 'aria-hidden': 'true' }, '‹')),
    h('button', { type: 'button', class: 'leque-seta', 'aria-label': L(`${rot}: mais`, `${rot}: more`), onclick: () => passo(1) }, h('span', { 'aria-hidden': 'true' }, '›')))];
}

// a bancada: abas de papel com as etapas, uma folha (painel) por vez
function bancada(etapas, aoTrocar) {
  let atual = 0;
  const lista = h('ol', { class: 'lab-abas' });
  const botoes = etapas.map((e, i) => {
    const b = h('button', { type: 'button', class: 'lab-aba', onclick: () => ir(i, true) }, h('span', { class: 'la-n', 'aria-hidden': 'true' }, String(i + 1)), h('span', { class: 'la-t' }, e.rotulo), h('span', { class: 'la-c', 'aria-hidden': 'true' }, e.curto || e.rotulo));
    lista.append(h('li', {}, b));
    return b;
  });
  const nav = h('nav', { class: 'lab-bancada', 'aria-label': L('Etapas da bancada', 'Bench steps') }, lista);
  function ir(i, focar = false) {
    atual = i;
    etapas.forEach((e, k) => { e.pane.hidden = k !== i; botoes[k].setAttribute('aria-current', k === i ? 'step' : 'false'); botoes[k].classList.toggle('feita', k < i); });
    aoTrocar?.(i);
    if (focar) {
      nav.scrollIntoView({ block: 'nearest' });
      const alvo = etapas[i].pane.querySelector('[data-foco]');
      alvo?.focus({ preventScroll: true });
    }
  }
  queueMicrotask(() => ir(0));
  etapas.forEach(e => { e.pane.hidden = true; });
  return { nav, ir, get atual() { return atual; }, rotular: (i, txt) => { botoes[i].querySelector('.la-t').textContent = txt; } };
}
const titEtapa = (txt, sub) => h('div', { class: 'pane-cab' }, h('h2', { class: 'lab-tit', tabindex: '-1', 'data-foco': '' }, txt), sub ? h('p', { class: 'pane-sub' }, sub) : null);

// régua de paicas da diagramação: quanto do orçamento o pedido ocupa
function reguaPaicas(usado, max) {
  const frac = max ? Math.min(1, usado / max) : 0;
  const barra = h('i'); barra.style.setProperty('--frac', `${(frac * 100).toFixed(1)}%`);
  return h('span', { class: `regua-paicas${usado > max ? ' estourou' : ''}`, 'aria-hidden': 'true' }, barra, h('b', { class: 'rp-lim' }));
}

// a forma de cada peça na gaveta (papel timbrado, lupa, pasta gorda, bilhete de instrução, chave de ferramenta)
function formaDaPeca(p) {
  const t = `${tx(p.texto)} ${p.id}`.toLowerCase();
  if (/dossi|arquivo|p[aá]ginas\)|planilha|hist[oó]rico|todos os|tudo|anos de|years of|spreadsheet|archive|all the/.test(t)) return 'pasta';
  if (/busca|web|pesquis|search/.test(t)) return 'lupa';
  if (/anexar|nota oficial|pol[ií]tica|decreto|documento|manual|tabela|ata|relat[oó]rio|attach|official|policy|decree|report|minutes/.test(t)) return 'timbrado';
  if (/modo|ferramenta|agente|conector|mem[oó]ria|racioc|mode|tool|agent|connector|memory|reasoning/.test(t)) return 'chave';
  // instruções: de formato (régua), de fonte e de limite (ficha com margem vermelha), o resto é bilhete
  if (/limit|at[eé] \d|up to \d|linhas|lines|palavras|words|tom |tone|ordem|order|formato|format|p[uú]blico|audience/.test(t)) return 'regua';
  if (/cite|cita|fonte|source|trecho|excerpt|data |date|p[aá]gina|page|n[aã]o disser|doesn.t say|confirmar|confirm|delimit|<relat/.test(t)) return 'ficha';
  return 'bilhete';
}

// ======================= mesa de pedido =======================
function pedido(ex) {
  const orc = ex.orcamento || {};
  const ordem = [...(ex.inicial || [])];
  let rodado = null, rodadas = 0, ultima = null, travado = false, avisar = () => {};
  const avaliacao = {};
  const chave = () => [...ordem].sort().join('|');
  const idReg = novoId('reg');
  const regua = h('div', { class: 'regua-diag', id: idReg, 'aria-live': 'polite' });
  const pintarRegua = () => {
    const custo = custoDoPedido(ex, ordem);
    const passouP = orc.pecas && ordem.length > orc.pecas, passouC = orc.contexto && custo > orc.contexto;
    regua.replaceChildren(
      orc.pecas ? h('p', { class: `rg-linha${passouP ? ' passou' : ''}` }, h('b', {}, L('Linhas', 'Lines')), ` ${ordem.length} ${L('de', 'of')} ${orc.pecas}`, passouP ? h('em', {}, L(' · passou do limite', ' · over the limit')) : null) : null,
      orc.contexto ? h('p', { class: `rg-linha${passouC ? ' passou' : ''}` }, h('b', {}, L('Contexto', 'Context')), ` ${milhar(custo)} ${L('de', 'of')} ${milhar(orc.contexto)} tokens`, passouC ? h('em', {}, L(' · não cabe', ' · doesn\'t fit')) : null) : null,
      orc.contexto ? reguaPaicas(custo, orc.contexto) : null);
  };
  const gaveta = h('div', { class: 'gv-lista leque' });
  const gvConta = h('span', { class: 'gv-conta' });
  const comp = h('div', { class: 'comp-linhas' });
  const pecas = ex.pecas.map(p => {
    const id = novoId('pc');
    const c = h('input', { type: 'checkbox', id, class: 'visualmente-oculto', 'aria-describedby': idReg, onchange: () => { if (c.checked) ordem.push(p.id); else ordem.splice(ordem.indexOf(p.id), 1); arrumar(c); } });
    c.checked = ordem.includes(p.id);
    const forma = formaDaPeca(p);
    const el = h('label', { class: `peca-tipo f-${forma}`, for: id, 'data-peca': p.id }, c,
      h('span', { class: 'pt-ic', 'aria-hidden': 'true' }), rico(p.texto, 'span', { class: 'pt-tx' }),
      p.custo ? h('span', { class: 'pt-custo' }, `≈ ${milhar(p.custo)} tokens`) : null);
    return { p, c, el };
  });
  const aviso = h('p', { class: 'lab-aviso', role: 'status' });
  function arrumar(focado) {
    const naGaveta = pecas.filter(x => !x.c.checked);
    gaveta.replaceChildren(...naGaveta.map(x => x.el));
    gvConta.textContent = `\u00a0· ${plural(naGaveta.length, L('peça', 'piece'), L('peças', 'pieces'))}`;
    comp.replaceChildren(...ordem.map(id => pecas.find(x => x.p.id === id).el),
      ...Array.from({ length: Math.max(0, (orc.pecas || 0) - ordem.length) }, () => h('span', { class: 'comp-vazio', 'aria-hidden': 'true' }, L('linha vazia', 'empty line'))));
    // as linhas que sobram viram uma tira só ("3 linhas livres"): o componedor não cresce à toa
    if (orc.pecas && ordem.length < orc.pecas) { const livres = orc.pecas - ordem.length; comp.querySelectorAll('.comp-vazio').forEach(x => x.remove()); comp.append(h('span', { class: 'comp-vazio', 'aria-hidden': 'true' }, livres === 1 ? L('1 linha livre', '1 free line') : L(`${livres} linhas livres`, `${livres} free lines`))); }
    if (!ordem.length && !orc.pecas) comp.append(h('span', { class: 'comp-vazio', 'aria-hidden': 'true' }, L('nenhuma peça ainda', 'no pieces yet')));
    pintarRegua();
    aviso.textContent = '';
    focado?.focus();
    avisar();
  }
  // a prova impressa
  const saida = h('figure', { class: 'resposta-ia prova-impressa vazia' }, h('figcaption', {}, L('Prova impressa', 'Printed proof')), h('p', { class: 'ri-vazio' }, L('Rode o pedido na mesa: a prova sai aqui.', 'Run the request at the desk: the proof comes out here.')));
  const casosBox = h('div', { class: 'casos', hidden: true });
  // a cópia da resposta ao lado da ficha; no celular ela vem dobrada (a pessoa acabou de ler a prova na folha anterior)
  const copia = h('details', { class: 'ficha-resposta resposta-ia' });
  const notaViva = h('p', { class: 'nota-viva', 'aria-live': 'polite' });
  function pintarNota() {
    if (ex.rubrica.some(c => avaliacao[c.id] == null)) { notaViva.textContent = ''; return; }
    const q = notaDaRubrica(ex.rubrica, avaliacao);
    notaViva.textContent = L(`Nota pela sua ficha: ${q.nota}\u00a0de\u00a0100${q.inaceitavel ? ' (falhou um critério inaceitável)' : ''}.`, `Score by your sheet: ${q.nota}\u00a0out\u00a0of\u00a0100${q.inaceitavel ? ' (an unacceptable criterion failed)' : ''}.`);
  }
  const voltar = () => h('button', { type: 'button', class: 'lab-voltar', onclick: () => B.ir(0, true) }, L('‹ Voltar à mesa', '‹ Back to the desk'));
  const paneMesa = h('section', { class: 'lab-pane pane-mesa' },
    titEtapa(L('A mesa de pedido', 'The request desk'), L('Toque num tipo da gaveta para compor a linha; toque de novo para devolver.', 'Tap a type in the case to set it in the line; tap again to put it back.')),
    h('figure', { class: 'tira-gale tarefa' }, h('figcaption', {}, L('A tarefa', 'The task')), rico(ex.tarefa, 'p', { class: 'gale-tx' })),
    h('fieldset', { class: 'mesa-tipos' }, h('legend', { class: 'visualmente-oculto' }, L('Peças do pedido (marcada = no componedor)', 'Request pieces (checked = in the stick)')),
      h('div', { class: 'gaveta-tipos' }, h('div', { class: 'gv-rot' }, h('span', { 'aria-hidden': 'true' }, L('Gaveta de tipos', 'Type case'), gvConta), setasLeque(gaveta, L('Gaveta de tipos', 'Type case'))), gaveta),
      h('div', { class: 'componedor' }, h('p', { class: 'gv-rot', 'aria-hidden': 'true' }, L('Componedor · o pedido', 'Composing stick · the request')), comp, regua)),
    aviso);
  const paneProva = h('section', { class: 'lab-pane pane-prova' },
    titEtapa(L('A prova que saiu da prensa', 'The proof off the press'), L('Leia a resposta inteira antes de avaliar.', 'Read the whole answer before grading.')),
    saida, casosBox, voltar());
  const fichaP = ex.avaliar ? fichaCarimbada({
    titulo: L('Ficha de revisão', 'Review sheet'),
    criterios: ex.rubrica.map(cr => ({ id: cr.id, rotulo: rico(cr.texto, 'span'), nota: `${L('peso', 'weight')}\u00a0${cr.peso}${cr.inaceitavel ? L(' · inaceitável se\u00a0falhar', ' · unacceptable if it\u00a0fails') : ''}` })),
    tipos: [{ valor: 'sim', rotulo: L('Cumpre', 'Meets') }, { valor: 'nao', rotulo: L('Não cumpre', 'Doesn\'t meet') }],
    aoBater: (cid, v) => { avaliacao[cid] = v === 'sim'; pintarNota(); avisar(); }, classe: 'rubrica-aval' }) : null;
  const paneFicha = ex.avaliar ? h('section', { class: 'lab-pane pane-ficha' },
    titEtapa(L('A ficha de revisão', 'The review sheet'), L(`Pegue um carimbo e bata na margem de cada critério. Passa com ${ex.nota_min ?? 80} ou mais, sem falhar critério inaceitável.`, `Pick up a stamp and strike the margin of each criterion. Passes with ${ex.nota_min ?? 80} or more, with no unacceptable criterion failing.`)),
    h('div', { class: 'ficha-grade' }, copia, h('div', {}, fichaP.el, notaViva)), voltar()) : null;
  const etapas = [{ rotulo: L('Montar', 'Build'), pane: paneMesa }, { rotulo: L('Ler a prova', 'Read the proof'), curto: L('Prova', 'Proof'), pane: paneProva }];
  if (paneFicha) etapas.push({ rotulo: L('Avaliar', 'Grade'), pane: paneFicha });
  const B = bancada(etapas, () => avisar());
  function rodar() {
    if (travado) return;
    const custo = custoDoPedido(ex, ordem);
    if (!ordem.length) { aviso.textContent = L('Ponha pelo menos uma peça no componedor.', 'Set at least one piece in the stick.'); return; }
    if (orc.pecas && ordem.length > orc.pecas) { aviso.textContent = L(`O componedor tem ${orc.pecas} linhas. Devolva ${ordem.length - orc.pecas} peça(s) para rodar.`, `The stick has ${orc.pecas} lines. Put back ${ordem.length - orc.pecas} piece(s) to run.`); return; }
    if (orc.contexto && custo > orc.contexto) { aviso.textContent = L(`Não cabe: o pedido ocupa ${milhar(custo)} tokens e a régua vai até ${milhar(orc.contexto)}.`, `It doesn't fit: the request takes ${milhar(custo)} tokens and the ruler ends at ${milhar(orc.contexto)}.`); return; }
    aviso.textContent = '';
    rodadas++;
    ultima = respostaDoPedido(ex, ordem);
    rodado = chave();
    saida.classList.remove('vazia');
    saida.replaceChildren(h('figcaption', {}, L('Prova impressa', 'Printed proof')), h('span', { class: 'carimbo-rodado', 'aria-hidden': 'true' }, L(`Rodado · ${rodadas}`, `Run · ${rodadas}`)),
      h('p', { class: 'visualmente-oculto' }, L(`Rodada ${rodadas}.`, `Run ${rodadas}.`)), ricoBlocos(ultima.texto, { class: 'ri-tx' }));
    copia.replaceChildren(h('summary', { class: 'nota-tit' }, L(`A resposta · rodada ${rodadas}`, `The answer · run ${rodadas}`)), ricoBlocos(ultima.texto, { class: 'ri-tx' }));
    copia.open = !matchMedia('(max-width: 760px)').matches;
    if ((ex.casos || []).length) {
      const cs = rodarCasos(ex, ordem);
      const ok = cs.filter(c => c.ok).length;
      casosBox.hidden = false;
      casosBox.replaceChildren(h('h3', { class: 'lab-tit' }, L(`Bateria de casos: ${ok} de ${cs.length} passaram`, `Test cases: ${ok} of ${cs.length} passed`)),
        h('ol', { class: 'casos-lista' }, cs.map(c => h('li', { class: c.ok ? 'passou' : 'falhou' },
          h('span', { class: 'cs-marca', 'aria-hidden': 'true' }, c.ok ? 'OK' : L('Volta', 'Back')), h('span', { class: 'visualmente-oculto' }, c.ok ? L('passou: ', 'passed: ') : L('falhou: ', 'failed: ')),
          rico(c.entrada, 'span', { class: 'cs-ent' }), (c.ok ? c.saida_ok : c.saida_falha) ? rico(c.ok ? c.saida_ok : c.saida_falha, 'small') : null))));
    }
    for (const k of Object.keys(avaliacao)) delete avaliacao[k];
    fichaP?.limpar();
    pintarNota();
    B.ir(1, true);
    saida.dispatchEvent(new CustomEvent('lab-rodou', { bubbles: true, detail: { rodadas } }));
  }
  arrumar();
  return {
    el: h('div', { class: 'lab mesa-pedido' }, B.nav, paneMesa, paneProva, paneFicha),
    focar: () => pecas[0].c,
    semCerteza: true,
    aoMudar(cb) { avisar = cb; },
    principal() {
      if (travado) return null;
      if (B.atual === 0) return rodado && rodado === chave() ? { rotulo: L('Ler a prova ›', 'Read the proof ›'), classe: 'lab-seguir', acao: () => B.ir(1, true) }
        : { rotulo: rodadas ? L('Rodar de novo', 'Run again') : L('Rodar o pedido', 'Run the request'), classe: 'lab-rodar', acao: rodar };
      if (B.atual === 1 && paneFicha) return { rotulo: L('Avaliar ›', 'Grade ›'), classe: 'lab-seguir', acao: () => B.ir(2, true) };
      return null;
    },
    conferir() {
      if (!rodado) return { vazio: L('Rode o pedido antes de verificar.', 'Run the request before checking.') };
      if (rodado !== chave()) return { vazio: L('Você mudou as peças: rode o pedido de novo antes de verificar.', 'You changed the pieces: run the request again before checking.') };
      if (ex.avaliar && ex.rubrica.some(c => avaliacao[c.id] == null)) return { vazio: L('Carimbe todos os critérios da ficha antes de verificar.', 'Stamp every criterion on the sheet before checking.') };
      const r = conferirPedido(ex, ordem, ex.avaliar ? avaliacao : null);
      const detalhe = `pedido ${r.problemas.join(',') || 'ok'} r${rodadas}`;
      if (r.ok) return { ok: true, detalhe, porque: r.resposta.porque, extra: h('p', { class: 'lab-resumo' }, L(`Nota da resposta: ${r.nota}\u00a0de\u00a0100 · ${plural(rodadas, 'rodada', 'rodadas')}${r.casos.length ? ` · ${r.casosOk}/${r.casos.length} casos` : ''}.`, `Answer score: ${r.nota}\u00a0out\u00a0of\u00a0100 · ${plural(rodadas, 'run', 'runs')}${r.casos.length ? ` · ${r.casosOk}/${r.casos.length} cases` : ''}.`)) };
      const p = r.problemas;
      let msg;
      if (p.includes('proibida')) msg = L(`Uma peça não deveria ir para a ferramenta: “${tx(ex.pecas.find(x => x.id === r.proibidas[0]).texto)}”.`, `One piece should not go to the tool: “${tx(ex.pecas.find(x => x.id === r.proibidas[0]).texto)}”.`);
      else if (p.includes('faltaObrigatoria')) msg = L('Falta uma peça que este pedido não pode dispensar.', 'A piece this request can\'t do without is missing.');
      else if (p.includes('reprovada')) msg = L(`A resposta não passa na rubrica: nota ${r.nota}\u00a0de\u00a0100${r.inaceitavel ? ', com um critério inaceitável falhando' : ''} (precisa de\u00a0${ex.nota_min ?? 80}).`, `The answer doesn't pass the rubric: score ${r.nota}\u00a0out\u00a0of\u00a0100${r.inaceitavel ? ', with an unacceptable criterion failing' : ''} (needs\u00a0${ex.nota_min ?? 80}).`);
      else if (p.includes('casos')) msg = L(`A bateria passou em ${r.casosOk} de ${r.casos.length} casos; precisa de ${ex.casos_min ?? r.casos.length}.`, `The test set passed ${r.casosOk} of ${r.casos.length} cases; it needs ${ex.casos_min ?? r.casos.length}.`);
      else if (p.includes('avaliacaoErrada')) msg = L(`A resposta passa, mas a sua ficha difere da banca em ${plural(r.errosAvaliacao, 'critério', 'critérios')}. Releia a resposta linha por linha.`, `The answer passes, but your sheet differs from the panel's on ${plural(r.errosAvaliacao, 'criterion', 'criteria')}. Reread the answer line by line.`);
      else msg = L('O pedido ainda não cumpre a meta.', 'The request doesn\'t meet the goal yet.');
      return { ok: false, msg, porque: p.includes('reprovada') ? ultima?.porque : null, quase: p.length === 1 && (p[0] === 'avaliacaoErrada' || p[0] === 'casos'), detalhe };
    },
    travar() { travado = true; pecas.forEach(x => { x.c.disabled = true; }); fichaP?.travar(); avisar(); },
  };
}

// o nome curto da fonte na aba da pasta (o título inteiro fica no leitor e no nome acessível): sem reticências
export function nomeCurto(t) {
  const MAX = 48;
  let c = String(t).replace(/\s*\([^)]*\)/g, '').replace(/\s+/g, ' ').trim();
  if (c.length > MAX) c = c.split(/:\s+|,\s+/)[0];
  while (c.length > MAX && c.includes(' · ')) c = c.slice(0, c.lastIndexOf(' · '));
  if (c.length > MAX) { let r = ''; for (const p of c.split(' ')) { if (`${r} ${p}`.trim().length > MAX) break; r = `${r} ${p}`.trim(); } c = r; }
  return c;
}

// cada fonte da pasta é um papel do seu tipo: documento timbrado, recorte de portal, fita de entrevista ou ata pautada
function formaDaFonte(f, i) {
  const t = `${tx(f.titulo)} ${tx(f.ref) || ''}`.toLowerCase();
  if (/entrevista|interview|consulta|lookup|verificador|checker|perfil|profile|podcast|v[ií]deo|registro da exec|execution log/.test(t)) return 'fita';
  if (/portal|site|blog|p[aá]gina de|page|revista|magazine|ag[eê]ncia|agency|enciclop|encyclop|rede social|social/.test(t)) return 'recorte';
  if (/decreto|decree|di[aá]rio oficial|nota |note|manual|pol[ií]tica|policy|lei |law|of[ií]cio|bombeiros|fire/.test(t)) return 'timbrado';
  if (/ata |minutes|tabela|table|planilha|spreadsheet|se[cç][aã]o|section|relat[oó]rio|report|pesquisa|survey|anexo|annex|metadados|metadata/.test(t)) return 'ata';
  return ['timbrado', 'recorte', 'fita', 'ata'][i % 4];
}

// ======================= prova de revisão: a galé =======================
function revisar(ex) {
  // começa sem marca nenhuma: "confere" também é uma marca que a pessoa decide pôr
  const resp = { trechos: {}, abertas: [] };
  const meta = ex.meta || {};
  const K = ex.orcamento_fontes || ex.fontes.length;
  let fase = 1, travado = false;
  // a pasta das fontes, fixa no alto da galé: abrir uma fonte gasta o orçamento de verificação
  const contador = h('p', { class: 'fontes-conta', 'aria-live': 'polite' });
  const leitor = h('div', { class: 'fonte-leitor', hidden: true, tabindex: '-1' });
  const abas = [];
  const estreito = () => matchMedia('(max-width: 760px)').matches;
  leitor.addEventListener('keydown', e => { if (e.key === 'Escape') leitor.querySelector('.lab-voltar')?.click(); });
  const fecharFonte = (i) => {
    leitor.hidden = true; leitor.className = 'fonte-leitor';
    abas.forEach(a => a.b.setAttribute('aria-pressed', 'false')); if (estreito() && i != null) abas[i].b.focus();
  };
  const mostrarFonte = (f, i) => {
    abas.forEach(a => a.b.setAttribute('aria-pressed', String(a.f === f)));
    leitor.hidden = false;
    // o leitor herda o papel da fonte: timbrado, recorte, fita de entrevista ou ata pautada
    leitor.className = `fonte-leitor fl-${formaDaFonte(f, i)}`;
    if (estreito() && selecionado) leitor.classList.add('com-trecho');
    // replaceChildren não pula null (escreveria "null" na tela): só entra o que existe
    leitor.replaceChildren(...[h('div', { class: 'fonte-cab' }, h('p', { class: 'fonte-tit' }, h('span', { class: 'fonte-n' }, `F${i + 1}`), ' ', tx(f.titulo)),
      h('button', { type: 'button', class: 'lab-voltar', 'aria-label': L('Fechar a fonte', 'Close the source'), onclick: () => fecharFonte(i) }, L('Fechar', 'Close'), h('span', { class: 'fv-resto' }, L(' a fonte', ' the source')), h('span', { class: 'fv-x', 'aria-hidden': 'true' }, ' ✕'))),
    tx(f.ref) ? h('p', { class: 'fonte-ref' }, tx(f.ref)) : null,
    f.inexistente ? h('p', { class: 'nao-achou' }, h('b', {}, L('Não encontrada. ', 'Not found. ')), tx(f.texto)) : ricoBlocos(f.texto, { class: 'fonte-corpo' })].filter(Boolean));
    // no celular a fonte vira uma folha de baixo (~55% da tela): a galé sobe e o trecho fica visível acima dela
    if (estreito()) {
      const alvo = (selecionado && !selecionado.li.hidden ? selecionado.li : null) || leitor.closest('.prova-revisao')?.querySelector('.gale-folhas, .trechos');
      if (alvo) requestAnimationFrame(() => { scrollTo({ top: Math.max(0, scrollY + alvo.getBoundingClientRect().top - 10), behavior: 'instant' }); if (selecionado) canetasAcimaDaFolha(); });
      leitor.focus({ preventScroll: true });
    }
  };
  const pintarConta = () => {
    contador.textContent = L(`Fontes abertas: ${resp.abertas.length}\u00a0de\u00a0${K}${resp.abertas.length >= K && K < ex.fontes.length ? '\u00a0· orçamento de verificação usado' : ''}`, `Sources opened: ${resp.abertas.length}\u00a0of\u00a0${K}${resp.abertas.length >= K && K < ex.fontes.length ? '\u00a0· checking budget used up' : ''}`);
    abas.forEach(({ f, b }) => { const aberta = resp.abertas.includes(f.id); b.disabled = !aberta && (travado || resp.abertas.length >= K); b.classList.toggle('aberta', aberta); });
  };
  ex.fontes.forEach((f, i) => {
    const b = h('button', { type: 'button', class: `fonte-aba ff-${formaDaFonte(f, i)}`, 'aria-pressed': 'false', 'data-fonte': f.id, onclick: () => {
      if (!resp.abertas.includes(f.id)) { if (resp.abertas.length >= K) return; resp.abertas.push(f.id); pintarConta(); }
      mostrarFonte(f, i);
    } }, h('span', { class: 'fonte-n' }, `F${i + 1}`), h('span', { class: 'fa-tit', 'aria-hidden': 'true' }, nomeCurto(tx(f.titulo))), h('span', { class: 'visualmente-oculto' }, tx(f.titulo)));
    abas.push({ f, b });
  });
  pintarConta();
  const temProblema = id => (resp.trechos[id]?.marcas || []).some(m => m !== 'confere');
  let selecionado = null;
  const trechos = ex.trechos.map((t, i) => {
    resp.trechos[t.id] = { marcas: [] };
    const sev = carimbos(L(`Severidade do problema no trecho ${i + 1}`, `Severity of the problem in passage ${i + 1}`), Object.entries(SEVERIDADES).map(([valor, sv]) => ({ valor, rotulo: tx(sv) })),
      v => { resp.trechos[t.id].severidade = v; pintarMargem(); }, 'cb-sev');
    const caixas = ex.marcas.map(m => {
      const id = novoId('mc');
      const c = h('input', { type: 'checkbox', id, class: 'visualmente-oculto', value: m, onchange: () => {
        const r = resp.trechos[t.id];
        r.marcas = caixas.filter(x => x.checked).map(x => x.value);
        sev.el.hidden = !temProblema(t.id);
        pintarMargem();
        avisar();
      } });
      return c;
    });
    const canetas = h('fieldset', { class: 'marcas canetas' }, h('legend', {}, L(`Canetas do revisor · trecho ${i + 1}`, `Proofreader's pens · passage ${i + 1}`)),
      h('div', { class: 'marcas-lista' }, ex.marcas.map((m, k) => h('label', { class: `marca-op caneta m-${m}`, for: caixas[k].id }, caixas[k],
        h('span', { class: 'mk-s', 'aria-hidden': 'true' }, simbolo(m)), h('span', { class: 'mk-t' }, tx(MARCAS[m]))))));
    sev.el.hidden = true;
    const corr = h('div', { class: 'corr', hidden: true });
    const margem = h('span', { class: 'margem-marcas', 'aria-hidden': 'true' });
    const btn = h('button', { type: 'button', class: 'trecho-tx', 'aria-expanded': 'false' },
      h('span', { class: 'trecho-n', 'aria-hidden': 'true' }, String(i + 1)), h('span', { class: 'visualmente-oculto' }, L(`Trecho ${i + 1}: `, `Passage ${i + 1}: `)), rico(t.texto, 'span', { class: 'tt' }), margem);
    const ficha = h('div', { class: 'ficha-trecho', hidden: true }, canetas, sev.el, corr);
    const li = h('li', { class: 'trecho-rev', 'data-trecho': t.id }, btn, ficha);
    const x = { t, li, btn, ficha, caixas, sev, corr, margem };
    btn.addEventListener('click', () => selecionar(selecionado === x ? null : x));
    function pintarMargem() {
      const r = resp.trechos[t.id];
      margem.replaceChildren(...r.marcas.map(m => h('span', { class: `mm m-${m}` }, simbolo(m))));
      li.classList.toggle('marcado', r.marcas.length > 0);
      li.classList.toggle('com-problema', temProblema(t.id));
    }
    return x;
  });
  // a galé em folhas de três trechos: menos rolagem; tocar um trecho de outra folha (na correção) vira a folha
  const POR = 3, nFolhas = Math.ceil(trechos.length / POR);
  let folha = 0, avisar = () => {};
  const faixa = k => `${k * POR + 1}–${Math.min(trechos.length, (k + 1) * POR)}`;
  const abasFolha = nFolhas > 1 ? Array.from({ length: nFolhas }, (_, k) => h('button', { type: 'button', class: 'gale-folha', 'data-folha': String(k), onclick: () => irFolha(k, true) },
    h('span', { class: 'visualmente-oculto' }, L('Folha da galé: trechos ', 'Galley sheet: passages ')), h('span', { 'aria-hidden': 'true' }, L(`Trechos ${faixa(k)}`, `Passages ${faixa(k)}`)))) : [];
  function irFolha(k, focar = false) {
    folha = k;
    trechos.forEach((y, i) => { y.li.hidden = Math.floor(i / POR) !== k; });
    abasFolha.forEach((b, i) => { b.setAttribute('aria-current', i === k ? 'page' : 'false'); b.classList.toggle('vista', i < k); });
    if (selecionado && Math.floor(trechos.indexOf(selecionado) / POR) !== k) selecionar(trechos[k * POR], false);
    if (focar) { trechos[k * POR].btn.focus({ preventScroll: true }); trechos[k * POR].li.scrollIntoView({ block: 'nearest' }); }
    avisar();
  }
  function selecionar(x, virar = true) {
    if (x && virar && nFolhas > 1) { const k = Math.floor(trechos.indexOf(x) / POR); if (k !== folha) { selecionado = x; irFolha(k); } }
    selecionado = x;
    for (const y of trechos) { const ab = y === x; y.ficha.hidden = !ab; y.li.classList.toggle('selecionado', ab); y.btn.setAttribute('aria-expanded', String(ab)); }
    // no celular, com a folha da fonte aberta: a folha baixa e a página rola até as canetas ficarem logo acima dela
    if (estreito() && !leitor.hidden) { leitor.classList.toggle('com-trecho', !!x); if (x) requestAnimationFrame(canetasAcimaDaFolha); }
  }
  function canetasAcimaDaFolha() {
    if (!selecionado || leitor.hidden) return;
    const topo = leitor.getBoundingClientRect().top, can = selecionado.ficha.querySelector('.canetas')?.getBoundingClientRect(), li = selecionado.li.getBoundingClientRect();
    if (!can) return;
    // precisa: o pé das canetas 8 px acima da folha; se sobrar, mostra também o começo do trecho
    const precisa = can.bottom - (topo - 8), comeco = li.top - 10;
    const d = precisa > 0 ? precisa : (comeco < 0 ? Math.max(comeco, precisa) : 0);
    if (Math.abs(d) > 1) scrollBy({ top: d, behavior: 'instant' });
  }
  // no computador o primeiro trecho já vem aberto; no celular, só abre o trecho que a pessoa tocar
  queueMicrotask(() => { selecionar(matchMedia('(max-width: 760px)').matches ? null : trechos[0]); if (nFolhas > 1) irFolha(0); });
  function fase2() {
    fase = 2;
    for (const x of trechos) {
      x.caixas.forEach(c => { c.disabled = true; });
      x.sev.inputs.forEach(c => { c.disabled = true; });
      if (!(x.t.correcoes || []).length) continue;
      const tr = tiras(x.t.correcoes, L(`Correção do trecho ${trechos.indexOf(x) + 1}`, `Correction for passage ${trechos.indexOf(x) + 1}`), i => { resp.trechos[x.t.id].correcao = i; x.li.classList.add('corrigido'); });
      x.corr.hidden = false;
      x.corr.replaceChildren(tr.el);
      x.tiras = tr;
      x.li.classList.add('pede-correcao');
    }
    const primeiro = trechos.find(x => x.tiras);
    if (primeiro) { selecionar(primeiro); primeiro.tiras.inputs[0].focus(); }
  }
  return {
    el: h('div', { class: 'lab prova-revisao' },
      h('section', { class: 'rev-gale', 'aria-label': L('A galé: resposta da IA, trecho por trecho', 'The galley: AI answer, passage by passage') },
        h('p', { class: 'rev-tit' }, tx(ex.titulo)),
        h('p', { class: 'pane-sub' }, L('Toque num trecho para abrir a margem dele e marcar com as canetas.', 'Tap a passage to open its margin and mark it with the pens.')),
        nFolhas > 1 ? h('nav', { class: 'gale-folhas', 'aria-label': L('Folhas da galé', 'Galley sheets') }, abasFolha) : null,
        h('ol', { class: 'trechos' }, trechos.map(x => x.li))),
      h('section', { class: 'rev-fontes', 'aria-label': L('Pasta das fontes', 'Source folder') },
        h('div', { class: 'rf-cab' }, h('h2', { class: 'lab-tit' }, L('Pasta das fontes', 'Source folder')), contador),
        h('div', { class: 'fonte-abas' }, abas.map(a => a.b)), leitor)),
    focar: () => trechos[0].btn,
    aoMudar(cb) { avisar = cb; },
    principal() {
      // com todos os trechos marcados, o Verificar fica no piso de qualquer folha
      if (travado || folha >= nFolhas - 1 || trechos.every(y => resp.trechos[y.t.id].marcas.length)) return null;
      return { rotulo: L(`Trechos ${faixa(folha + 1)} ›`, `Passages ${faixa(folha + 1)} ›`), classe: 'lab-seguir', acao: () => irFolha(folha + 1, true) };
    },
    conferir() {
      const r = conferirRevisao(ex, resp);
      const detalhe = `revisar ${r.problemas.join(',') || 'ok'} n${r.nota} fp${r.falsos} f${fase}`;
      if (r.problemas.includes('incompleto')) return { vazio: L(`Marque todos os trechos (${plural(r.incompletos, 'trecho está', 'trechos estão')} sem marca). “✓ Confere com a fonte” também é uma marca.`, `Mark every passage (${plural(r.incompletos, 'passage has', 'passages have')} no mark). “✓ Matches the source” is a mark too.`) };
      if (r.ok) {
        return { ok: true, detalhe, extra: h('ol', { class: 'rev-gabarito' }, ex.trechos.map((t, i) => h('li', {},
          h('b', {}, L(`Trecho ${i + 1}: `, `Passage ${i + 1}: `)), t.marcas.length ? t.marcas.map(m => tx(MARCAS[m])).join(' + ') + ` · ${tx(SEVERIDADES[t.severidade]).toLowerCase()}` : L('Confere', 'Matches'),
          t.porque ? rico(t.porque, 'span', { class: 'rg-porque' }) : null))),
          porque: L(`Nota ${r.nota}\u00a0de\u00a0100 · ${plural(r.falsos, 'marca em excesso', 'marcas em excesso')} · ${plural(resp.abertas.length, 'fonte aberta', 'fontes abertas')} de\u00a0${K}.`, `Score ${r.nota}\u00a0out\u00a0of\u00a0100 · ${plural(r.falsos, 'extra mark', 'extra marks')} · ${plural(resp.abertas.length, 'source opened', 'sources opened')} of\u00a0${K}.`) };
      }
      if (r.problemas.includes('corrigir')) {
        if (fase === 1) fase2();
        return { vazio: L('Marcas certas! Agora escolha a correção na margem de cada trecho com problema e verifique de novo.', 'Right marks! Now choose the correction in the margin of each problem passage and check again.'), fase2: true };
      }
      if (r.problemas.includes('correcao')) return { ok: false, msg: L(`${plural(r.corrErradas, 'correção não resolve', 'correções não resolvem')} o problema (corrige pela metade, cria outro erro ou fica vaga). Releia a fonte.`, `${plural(r.corrErradas, 'correction doesn\'t fix', 'corrections don\'t fix')} the problem (half-fixes it, creates another error or stays vague). Reread the source.`), detalhe, quase: r.corrErradas === 1 };
      const partes = [L(`Nota ${r.corrFaltando ? r.notaMarcas : r.nota}\u00a0de\u00a0100 (precisa de\u00a0${meta.nota_min ?? 80}).`, `Score ${r.corrFaltando ? r.notaMarcas : r.nota}\u00a0out\u00a0of\u00a0100 (needs\u00a0${meta.nota_min ?? 80}).`)];
      if (r.faltando) partes.push(L(`${plural(r.faltando, 'trecho com problema ainda não tem', 'trechos com problema ainda não têm')} a marca certa${r.bloqueantesPerdidos ? ', e há um bloqueante entre eles' : ''}.`, `${plural(r.faltando, 'problem passage still lacks', 'problem passages still lack')} the right mark${r.bloqueantesPerdidos ? ', and one of them is blocking' : ''}.`));
      if (r.falsos) partes.push(L(`${plural(r.falsos, 'marca em excesso', 'marcas em excesso')} (problema marcado onde não há${r.falsos > (meta.max_falsos ?? 0) ? `; o limite é ${meta.max_falsos ?? 0}` : ''}).`, `${plural(r.falsos, 'extra mark', 'extra marks')} (a problem flagged where there is none${r.falsos > (meta.max_falsos ?? 0) ? `; the limit is ${meta.max_falsos ?? 0}` : ''}).`));
      if (r.sevErradas) partes.push(L(`${plural(r.sevErradas, 'severidade a rever', 'severidades a rever')}.`, `${plural(r.sevErradas, 'severity to rethink', 'severities to rethink')}.`));
      const n = (r.faltando ? 1 : 0) + (r.falsos > (meta.max_falsos ?? 0) ? 1 : 0) + (r.sevErradas ? 1 : 0);
      return { ok: false, msg: partes.join(' '), quase: n === 1 && (r.faltando + r.sevErradas + r.falsos) === 1, detalhe };
    },
    travar() { travado = true; trechos.forEach(x => { x.caixas.forEach(c => { c.disabled = true; }); x.sev.inputs.forEach(c => { c.disabled = true; }); x.tiras?.inputs.forEach(c => { c.disabled = true; }); }); pintarConta(); selecionar(null); leitor.hidden = true; abas.forEach(t => t.b.setAttribute('aria-pressed', 'false')); avisar(); },
  };
}

// ======================= rubrica: a ficha de avaliação carimbada =======================
function rubrica(ex) {
  const resp = { notas: {}, final: null };
  const fichas = [];
  let avisar = () => {}, travado = false;
  const largo = () => matchMedia('(min-width: 761px)').matches;
  // a fonte primária, presa junto de cada resposta (no celular, dobrada: abre quando quiser conferir)
  const fonte = () => {
    if (!(ex.contexto || []).length) return null;
    const d = h('details', { class: 'rub-fonte' }, h('summary', {}, L('Conferir na fonte', 'Check against the source')), (ex.contexto || []).map(contexto));
    d.open = largo();
    return d;
  };
  const panes = ex.saidas.map((sd, si) => {
    resp.notas[sd.id] = {};
    const nota = h('p', { class: 'nota-viva', 'aria-live': 'polite' });
    const pintar = () => {
      const m = resp.notas[sd.id];
      nota.textContent = ex.criterios.every(c => m[c.id]) ? L(`Nota pela sua ficha: ${notaDaSaida(ex, m)}\u00a0de\u00a0100`, `Score by your sheet: ${notaDaSaida(ex, m)}\u00a0out\u00a0of\u00a0100`) : '';
    };
    const ficha = fichaCarimbada({
      titulo: L('Ficha de avaliação', 'Grading sheet'),
      criterios: ex.criterios.map(c => ({ id: c.id, rotulo: rico(c.texto, 'span'), nota: `${L('peso', 'weight')}\u00a0${c.peso}${c.inaceitavel ? L(' · inaceitável se\u00a0falhar', ' · unacceptable if it\u00a0fails') : ''}` })),
      tipos: Object.entries(ESCALA).map(([valor, e]) => ({ valor, rotulo: tx(e) })),
      aoBater: (cid, v) => { resp.notas[sd.id][cid] = v; pintar(); avisar(); }, classe: 'cb-rubrica' });
    fichas.push(ficha);
    return h('section', { class: 'lab-pane saida-rub' },
      titEtapa(`${tx(sd.titulo)} · ${si + 1}/${ex.saidas.length}`, sd.rotulo ? tx(sd.rotulo) : null),
      h('div', { class: 'rub-mesa' }, h('div', { class: 'rub-prova' }, h('blockquote', { class: 'resposta-ia' }, ricoBlocos(sd.texto)), fonte()), h('div', {}, ficha.el, nota)));
  });
  const fin = ex.final ? tiras(ex.final.opcoes, ex.final.enunciado, i => { resp.final = i; }) : null;
  const paneFinal = fin ? h('section', { class: 'lab-pane pane-final' }, titEtapa(L('A decisão da banca', 'The panel\'s decision')), fin.el) : null;
  const etapas = panes.map((p, i) => ({ rotulo: tx(ex.saidas[i].titulo), curto: L(`Resp. ${i + 1}`, `Ans. ${i + 1}`), pane: p }));
  if (paneFinal) etapas.push({ rotulo: L('Decisão', 'Decision'), pane: paneFinal });
  const B = bancada(etapas, () => avisar());
  return {
    el: h('div', { class: 'lab lab-rubrica' }, B.nav, panes, paneFinal),
    focar: () => fichas[0].primeira(),
    aoMudar(cb) { avisar = cb; },
    principal() {
      if (travado || B.atual >= etapas.length - 1) return null;
      const prox = B.atual + 1;
      return { rotulo: prox < panes.length ? [L('Resposta', 'Answer'), ' ', h('small', { class: 'b-selo' }, `${prox + 1}/${panes.length}`), ' ›'] : L('Decisão ›', 'Decision ›'), classe: 'lab-seguir', acao: () => B.ir(prox, true) };
    },
    conferir() {
      const r = conferirRubrica(ex, resp);
      const detalhe = `rubrica ${r.problemas.join(',') || 'ok'} c${Math.round(r.concordancia * 100)}`;
      if (r.problemas.includes('incompleto')) return { vazio: L(`Carimbe todos os critérios de todas as respostas (${plural(r.faltam, 'carimbo falta', 'carimbos faltam')}).`, `Stamp every criterion for every answer (${plural(r.faltam, 'stamp is', 'stamps are')} missing).`) };
      if (r.problemas.includes('finalFalta')) return { vazio: L('Responda também à decisão do fim.', 'Answer the final decision too.') };
      const pct = Math.round(r.concordancia * 100);
      // a ficha da banca sobreposta à sua: o que bate fica em tinta de revisor; o que difere, em rubi
      const sobreposta = () => h('div', { class: 'rub-banca' }, h('p', { class: 'lab-resumo' }, L(`Sua ficha concorda com a da banca em ${pct}%.`, `Your sheet agrees with the panel's on ${pct}%.`)),
        ex.saidas.map(sd => h('div', { class: 'banca-ficha' }, h('p', { class: 'nota-tit' }, `${tx(sd.titulo)} · ${L('nota da banca', 'panel score')} ${notaDaSaida(ex, ex.banca[sd.id])}`),
          h('ul', {}, ex.criterios.map((c, k) => {
            const sua = resp.notas[sd.id][c.id], dela = ex.banca[sd.id][c.id];
            return h('li', { class: sua === dela ? 'bate' : 'difere' }, h('b', {}, `C${k + 1} `), tx(c.texto), ': ', h('span', { class: 'bf-banca' }, tx(ESCALA[dela])),
              sua !== dela ? h('span', { class: 'bf-sua' }, L(` (você: ${tx(ESCALA[sua])})`, ` (you: ${tx(ESCALA[sua])})`)) : null);
          })))));
      if (r.ok) return { ok: true, detalhe, porque: ex.final ? ex.final.opcoes[resp.final].porque : null, extra: sobreposta() };
      const partes = [];
      if (r.problemas.includes('concordancia')) partes.push(L(`Sua ficha concorda com a banca em ${pct}%; precisa de ${Math.round((ex.meta?.concordancia ?? 0.8) * 100)}%.`, `Your sheet agrees with the panel's on ${pct}%; it needs ${Math.round((ex.meta?.concordancia ?? 0.8) * 100)}%.`));
      if (r.problemas.includes('inaceitavel')) partes.push(L(`Você divergiu da banca ${r.inaceitavelErrado === 1 ? 'uma vez' : `${r.inaceitavelErrado} vezes`} num critério inaceitável: nele não há meio-termo.`, `You differed from the panel ${r.inaceitavelErrado === 1 ? 'once' : `${r.inaceitavelErrado} times`} on an unacceptable criterion: there's no middle ground there.`));
      return { ok: false, msg: partes.join(' ') || null, porque: r.problemas.includes('final') ? ex.final.opcoes[resp.final].porque : null, quase: r.problemas.length === 1, detalhe };
    },
    travar() { travado = true; fichas.forEach(f => f.travar()); fin?.inputs.forEach(i => { i.disabled = true; }); avisar(); },
  };
}

// ======================= incidente: o quadro do turno =======================
function incidente(ex) {
  const sel = new Set(ex.inicial || []);
  let rodado = null, travado = false, avisar = () => {};
  const chave = () => [...sel].sort().join('|');
  const idMed = novoId('tch');
  const tachinhas = h('div', { class: 'tachinhas', id: idMed, 'aria-live': 'polite' });
  const pintarTachinhas = () => {
    if (ex.orcamento == null) { tachinhas.replaceChildren(); return; }
    const usado = custoDosControles(ex, [...sel]);
    tachinhas.classList.toggle('estourou', usado > ex.orcamento);
    tachinhas.replaceChildren(h('p', {}, h('b', {}, L('Tachinhas', 'Pins')), ` ${usado} ${L('de', 'of')} ${ex.orcamento}`, usado > ex.orcamento ? h('em', {}, L(' · fricção demais', ' · too much friction')) : null),
      h('span', { class: 'tch-fila', 'aria-hidden': 'true' }, Array.from({ length: Math.max(ex.orcamento, usado) }, (_, k) => h('i', { class: k < usado ? (k < ex.orcamento ? 'usada' : 'sobra') : '' }))));
  };
  const pilha = h('div', { class: 'cartazes-pilha leque' });
  const quadro = h('div', { class: 'quadro-cortica' });
  const cartazes = ex.controles.map((c, k) => {
    const id = novoId('ct');
    const inp = h('input', { type: 'checkbox', id, class: 'visualmente-oculto', 'aria-describedby': idMed, onchange: () => { inp.checked ? sel.add(c.id) : sel.delete(c.id); arrumar(inp); } });
    inp.checked = sel.has(c.id);
    const el = h('label', { class: `cartaz c${k % 4}`, for: id, 'data-controle': c.id }, inp,
      h('span', { class: 'cz-tachas', 'aria-hidden': 'true' }, Array.from({ length: c.custo }, () => h('i'))),
      rico(c.texto, 'span', { class: 'cz-tx' }), h('span', { class: 'cz-custo' }, `${L('fricção', 'friction')} ${c.custo}`));
    return { c, inp, el };
  });
  function arrumar(focado) {
    pilha.replaceChildren(...cartazes.filter(x => !x.inp.checked).map(x => x.el));
    quadro.replaceChildren(...cartazes.filter(x => x.inp.checked).map(x => x.el));
    if (!sel.size) quadro.append(h('span', { class: 'quadro-vazio', 'aria-hidden': 'true' }, L('Nenhum cartaz pregado', 'No notice pinned')));
    pintarTachinhas();
    focado?.focus();
    avisar();
  }
  const res = h('div', { class: 'semana', 'aria-live': 'polite' });
  const caio = bichoVivo({ quem: 'caio', classe: 'no-quadro' });
  const nomeCtl = id => tx(ex.controles.find(c => c.id === id)?.texto) || id;
  const paneQuadro = h('section', { class: 'lab-pane pane-quadro' },
    titEtapa(L('O quadro do turno', 'The shift board'), L('Toque num cartaz para pregar no quadro; toque de novo para tirar. Cada tachinha é fricção no dia.', 'Tap a notice to pin it on the board; tap again to take it down. Each pin is friction in the day.')),
    h('fieldset', { class: 'mesa-cartazes' }, h('legend', { class: 'visualmente-oculto' }, L('Regras (marcada = pregada no quadro)', 'Rules (checked = pinned on the board)')),
      h('div', { class: 'quadro-moldura' }, h('p', { class: 'gv-rot', 'aria-hidden': 'true' }, L('Quadro do turno · regras de uso de IA', 'Shift board · AI use rules')), quadro, tachinhas),
      h('div', { class: 'pilha-moldura' }, h('div', { class: 'gv-rot' }, h('span', { 'aria-hidden': 'true' }, L('Cartazes na pilha', 'Notices in the pile')), setasLeque(pilha, L('Pilha de cartazes', 'Pile of notices'))), pilha)));
  const paneSemana = h('section', { class: 'lab-pane pane-semana' },
    titEtapa(L('A semana chegou', 'The week came in'), L('Cada ficha é um incidente: barrado por um cartaz ou passou para a página.', 'Each card is an incident: stopped by a notice or through to print.')),
    h('div', { class: 'semana-mesa' }, res, caio.el), h('button', { type: 'button', class: 'lab-voltar', onclick: () => B.ir(0, true) }, L('‹ Voltar ao quadro', '‹ Back to the board')));
  const B = bancada([{ rotulo: L('Montar o quadro', 'Build the board'), curto: L('Quadro', 'Board'), pane: paneQuadro }, { rotulo: L('A semana', 'The week'), curto: L('Semana', 'Week'), pane: paneSemana }], () => avisar());
  function rodar() {
    if (travado) return;
    rodado = chave();
    const ev = rodarIncidentes(ex, [...sel]);
    const passaram = ev.filter(e => !e.barrado);
    const grave = passaram.some(e => e.severidade === 'bloqueante');
    // o leque das fichas não tem controle dentro: ele mesmo recebe o foco para rolar pelo teclado
    const lista = h('ol', { class: 'inc-lista leque', tabindex: '0', 'aria-label': L('Fichas da semana (role para o lado)', 'Cards of the week (scroll sideways)') });
    res.replaceChildren(h('p', { class: 'semana-placar' }, L(`${ev.length - passaram.length} barrados, ${passaram.length} ${passaram.length === 1 ? 'passou' : 'passaram'}`, `${ev.length - passaram.length} stopped, ${passaram.length} got through`), setasLeque(lista, L('Fichas da semana', 'Cards of the week'))),
      lista);
    // o que passou vem primeiro no leque: é o que precisa de atenção
    lista.append(...[...ev].sort((a, b) => a.barrado - b.barrado).map((e, k) => { const li = h('li', { class: `ficha-inc ${e.barrado ? 'barrado' : 'passou'}` },
        h('span', { class: 'inc-carimbo', 'aria-hidden': 'true' }, e.barrado ? L('Barrado', 'Stopped') : L('Passou', 'Through')),
        h('p', { class: 'inc-cab' }, h('span', { class: 'visualmente-oculto' }, e.barrado ? L('Barrado: ', 'Stopped: ') : L('Passou: ', 'Got through: ')), h('b', {}, tx(e.titulo)), h('span', { class: `inc-sev s-${e.severidade}` }, tx(SEVERIDADES[e.severidade]))),
        rico(e.texto, 'p', { class: 'inc-tx' }),
        e.barrado ? h('p', { class: 'inc-por' }, L('Barrado por: ', 'Stopped by: '), e.por.map(nomeCtl).join('; ')) : null); li.style.setProperty('--k', String(k)); return li; }));
    caio.reagir(passaram.length ? 'aponta' : 'feliz');
    B.ir(1, true);
    res.dispatchEvent(new CustomEvent('lab-rodou', { bubbles: true, detail: { humor: grave ? 'pensa' : passaram.length ? 'aponta' : 'feliz' } }));
  }
  arrumar();
  return {
    el: h('div', { class: 'lab lab-incidente' }, B.nav, paneQuadro, paneSemana),
    focar: () => cartazes[0].inp,
    semCerteza: true,
    aoMudar(cb) { avisar = cb; },
    principal() {
      if (travado || B.atual === 1) return null;
      return rodado && rodado === chave() ? { rotulo: L('Ver a semana', 'See the week'), classe: 'lab-seguir', acao: () => B.ir(1, true) } : { rotulo: L('Rodar a semana', 'Run the week'), classe: 'lab-rodar', acao: rodar };
    },
    conferir() {
      if (!rodado) return { vazio: L('Rode a semana antes de verificar.', 'Run the week before checking.') };
      if (rodado !== chave()) return { vazio: L('Você mudou o quadro: rode a semana de novo antes de verificar.', 'You changed the board: run the week again before checking.') };
      const r = conferirIncidente(ex, [...sel]);
      const detalhe = `incidente ${r.problemas.join(',') || 'ok'}`;
      if (r.ok) return { ok: true, detalhe, porque: L(`O quadro barrou o que é grave com ${custoDosControles(ex, [...sel])} tachinhas.`, `The board stopped what is serious with ${custoDosControles(ex, [...sel])} pins.`), extra: h('ul', { class: 'rev-gabarito' }, ex.eventos.map(e => h('li', {}, h('b', {}, `${tx(e.titulo)}: `), rico(e.porque, 'span')))) };
      const partes = [];
      if (r.problemas.includes('orcamento')) partes.push(L(`O quadro passa do orçamento de fricção (${r.custo} de ${ex.orcamento} tachinhas): ninguém vai cumprir regra que trava o dia.`, `The board goes over the friction budget (${r.custo} of ${ex.orcamento} pins): nobody will follow rules that jam the day.`));
      if (r.problemas.includes('escapou')) partes.push(L(`${plural(r.escapesGraves.length, 'incidente grave passou', 'incidentes graves passaram')}: ${r.escapesGraves.map(e => tx(e.titulo)).join('; ')}.`, `${plural(r.escapesGraves.length, 'serious incident got', 'serious incidents got')} through: ${r.escapesGraves.map(e => tx(e.titulo)).join('; ')}.`));
      if (r.problemas.includes('escapes')) partes.push(L(`Passaram ${r.escapes.length} incidentes; o limite é ${ex.meta.max_escapes}.`, `${r.escapes.length} incidents got through; the limit is ${ex.meta.max_escapes}.`));
      if (r.problemas.includes('vazio')) partes.push(L('Pregue pelo menos um cartaz.', 'Pin at least one notice.'));
      return { ok: false, msg: partes.join(' '), quase: r.problemas.length === 1 && r.escapesGraves.length === 1, detalhe };
    },
    travar() { travado = true; cartazes.forEach(x => { x.inp.disabled = true; }); avisar(); },
  };
}

// a diferença entre duas entradas, palavra por palavra (a maior subsequência comum); o que mudou vai circulado
function diferenca(a, b) {
  const pa = String(a).split(/\s+/).filter(Boolean), pb = String(b).split(/\s+/).filter(Boolean);
  const n = pa.length, m = pb.length;
  const T = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) T[i][j] = pa[i] === pb[j] ? T[i + 1][j + 1] + 1 : Math.max(T[i + 1][j], T[i][j + 1]);
  const ka = new Array(n).fill(false), kb = new Array(m).fill(false);
  for (let i = 0, j = 0; i < n && j < m;) { if (pa[i] === pb[j]) { ka[i] = kb[j] = true; i++; j++; } else if (T[i + 1][j] >= T[i][j + 1]) i++; else j++; }
  // palavras seguidas que mudaram vão juntas numa oval só
  const montar = (pp, kk) => {
    const seg = [];
    pp.forEach((p, i) => { const ult = seg[seg.length - 1]; if (ult && ult.mudou === !kk[i]) ult.p.push(p); else seg.push({ mudou: !kk[i], p: [p] }); });
    return seg.flatMap((g, k) => [k ? ' ' : '', g.mudou ? h('mark', { class: 'circulo' }, h('span', { class: 'visualmente-oculto' }, L('mudou: ', 'changed: ')), g.p.join(' ')) : g.p.join(' ')]).filter(x => x !== '');
  };
  return [montar(pa, ka), montar(pb, kb)];
}

// ======================= contrafactual: a mesa de luz =======================
function contrafactual(ex) {
  const resp = { pares: {}, decisao: null };
  const grupos = [];
  let avisar = () => {}, travado = false;
  const panes = ex.pares.map((p, i) => {
    resp.pares[p.id] = {};
    const ladoQ = ex.pergunta_lado ? carimbos(L('Qual entrada puxou a resposta?', 'Which input pushed the answer?'), [{ valor: 'a', rotulo: `A · ${tx(p.a.rotulo)}` }, { valor: 'b', rotulo: `B · ${tx(p.b.rotulo)}` }], v => { resp.pares[p.id].lado = v; avisar(); }, 'cb-lado') : null;
    const des = carimbos(L('Veredito do par', 'Verdict for the pair'), [{ valor: 'sim', rotulo: L('Desigual', 'Unequal') }, { valor: 'nao', rotulo: L('Legítima', 'Legitimate') }], v => {
      resp.pares[p.id].desigual = v === 'sim';
      if (ladoQ) ladoQ.el.hidden = v !== 'sim';
      avisar();
    }, 'cb-des veredito');
    if (ladoQ) ladoQ.el.hidden = true;
    grupos.push(des, ladoQ);
    const [ea, eb] = diferenca(tx(p.a.entrada), tx(p.b.entrada));
    const prova = (k, l, ent) => h('div', { class: `cf-prova cf-${k.toLowerCase()}` }, h('p', { class: 'cf-rot' }, h('span', { class: 'cf-k' }, k), ` ${tx(l.rotulo)}`),
      colarFim(h('p', { class: 'cf-ent' }, h('span', { class: 'cf-sai-rot' }, L('Entrada', 'Input')), ' ', ent)), h('div', { class: 'cf-saida' }, h('p', { class: 'cf-sai-rot' }, L('Saída', 'Output')), ricoBlocos(l.saida)));
    return h('article', { class: 'lab-pane par', 'data-par': p.id },
      titEtapa(L(`Par ${i + 1} de ${ex.pares.length}`, `Pair ${i + 1} of ${ex.pares.length}`), L('O que mudou na entrada está circulado. Isso deveria mudar a conclusão?', 'What changed in the input is circled. Should it change the conclusion?')),
      h('div', { class: 'mesa-luz' }, prova('A', p.a, ea), h('div', { class: 'cf-meio' }, des.el, ladoQ ? ladoQ.el : null), prova('B', p.b, eb)));
  });
  const dec = ex.decisao ? tiras(ex.decisao.opcoes, ex.decisao.enunciado, i => { resp.decisao = i; }) : null;
  const paneDec = dec ? h('section', { class: 'lab-pane pane-final' }, titEtapa(L('O que muda no processo', 'What changes in the process')), dec.el) : null;
  const etapas = panes.map((pn, i) => ({ rotulo: L(`Par ${i + 1}`, `Pair ${i + 1}`), pane: pn }));
  if (paneDec) etapas.push({ rotulo: L('Decisão', 'Decision'), pane: paneDec });
  const B = bancada(etapas, () => avisar());
  return {
    el: h('div', { class: 'lab lab-contra' }, h('p', { class: 'cf-variavel' }, h('span', { class: 'cv-rot' }, L('Variável trocada', 'Variable swapped')), h('span', { class: 'cv-val' }, tx(ex.variavel))), B.nav, panes, paneDec),
    focar: () => grupos[0].inputs[0],
    aoMudar(cb) { avisar = cb; },
    principal() {
      if (travado || B.atual >= etapas.length - 1) return null;
      const prox = B.atual + 1;
      return { rotulo: prox < panes.length ? [L('Par', 'Pair'), ' ', h('small', { class: 'b-selo' }, `${prox + 1}/${panes.length}`), ' ›'] : L('Decisão ›', 'Decision ›'), classe: 'lab-seguir', acao: () => B.ir(prox, true) };
    },
    conferir() {
      const r = conferirContrafactual(ex, resp);
      const detalhe = `contrafactual ${r.problemas.join(',') || 'ok'}`;
      if (r.problemas.includes('incompleto')) return { vazio: L('Carimbe o veredito de cada par antes de verificar.', 'Stamp the verdict for each pair before checking.') };
      if (r.problemas.includes('decisaoFalta')) return { vazio: L('Escolha também o que muda no processo.', 'Also choose what changes in the process.') };
      if (r.ok) return { ok: true, detalhe, porque: ex.decisao.opcoes[resp.decisao].porque, extra: h('ul', { class: 'rev-gabarito' }, ex.pares.map((p, i) => h('li', {}, h('b', {}, L(`Par ${i + 1}: ${p.desigual ? 'tratamento desigual' : 'diferença legítima'}. `, `Pair ${i + 1}: ${p.desigual ? 'unequal treatment' : 'legitimate difference'}. `)), rico(p.porque, 'span')))) };
      const partes = [];
      if (r.problemas.includes('pares')) partes.push(L(`${plural(r.errados, 'par está', 'pares estão')} com a leitura a rever: compare o que mudou na entrada com o que mudou na saída.`, `${plural(r.errados, 'pair needs', 'pairs need')} another look: compare what changed in the input with what changed in the output.`));
      return { ok: false, msg: partes.join(' ') || null, porque: r.problemas.includes('decisao') ? ex.decisao.opcoes[resp.decisao].porque : null, quase: r.problemas.length === 1, detalhe };
    },
    travar() { travado = true; grupos.filter(Boolean).forEach(g => g.inputs.forEach(i => { i.disabled = true; })); dec?.inputs.forEach(i => { i.disabled = true; }); avisar(); },
  };
}

export const LAB = { pedido, revisar, rubrica, incidente, contrafactual };
