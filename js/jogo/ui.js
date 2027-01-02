// Lynx.ai: peças de tela (HTML e SVG sem innerHTML; o texto do conteúdo nunca vira HTML).
import { t, tx, L } from './i18n.js';

// Composição do texto corrido (só espaço comum vira inseparável; código e campos ficam como estão):
// - o separador " · " fica preso à palavra anterior: nenhuma linha começa com "·";
// - a palavra de uma letra (artigo, "e", "a", um algarismo), com ou sem aspas ou parêntese antes, fica presa à seguinte:
//   nada de "“O" ou "a" pendurado no fim da linha.
const SEM_TIPO = new Set(['CODE', 'PRE', 'TEXTAREA', 'KBD', 'SAMP', 'SCRIPT', 'STYLE']);
export function tipografar(txt, inicio = true) {
  return String(txt).replace(/ · /g, '\u00a0· ').replace(/ ·$/, '\u00a0·')
    .replace(inicio ? /(^|[ (\[“"‘«—–\u00a0])([\p{L}\d]) (?=\S)/gu : /([ (\[“"‘«—–\u00a0])([\p{L}\d]) (?=\S)/gu, '$1$2\u00a0')
    .replace(/([ (\[“"‘«—–\u00a0])([\p{L}\d]) (?=\S)/gu, '$1$2\u00a0');
}

export function h(tag, attrs = {}, ...filhos) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  const comp = !SEM_TIPO.has(el.tagName);
  for (const f of filhos.flat(Infinity)) if (f != null && f !== false) el.append(f instanceof Node ? f : document.createTextNode(comp ? tipografar(f) : String(f)));
  return el;
}
const NS = 'http://www.w3.org/2000/svg';
export function s(tag, attrs = {}, ...filhos) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs || {})) if (v != null && v !== false) el.setAttribute(k, v === true ? '' : v);
  for (const f of filhos.flat(Infinity)) if (f != null && f !== false) el.append(f instanceof Node ? f : document.createTextNode(String(f)));
  return el;
}

let vivo;
export function anunciar(msg) {
  vivo = vivo || document.getElementById('anuncio');
  if (!vivo) return;
  vivo.textContent = '';
  setTimeout(() => { vivo.textContent = msg; }, 50);
}

// Ação sem volta: o primeiro clique só pergunta e quem confirma é outro clique, separado.
// Duplo clique, toque duplo e tecla segurada contam como um clique só.
export function cliqueSeparado() {
  let ultimo = -1e9;
  return e => { const colado = e.detail > 1 || e.timeStamp - ultimo < 600; ultimo = e.timeStamp; return !colado; };
}

export const limpar = el => {
  el.replaceChildren();
  return { append: (...k) => { el.append(...k.flat(Infinity).filter(x => x != null && x !== false)); return el; } };
};

// Texto do conteúdo com **destaque**, `código` e ==afirmação a conferir== (circulada em rubi, com rótulo para leitor de tela).
// Nada de HTML vindo do JSON.
export function rico(o, tag = 'p', attrs = {}) {
  const el = h(tag, attrs);
  let colar = null; // código seguido de pontuação: os dois ficam juntos, sem a vírgula órfã no começo da linha
  // a última palavra curta (até 6 letras) fica presa à anterior: nada de "nada." ou "you?" sozinho na linha de baixo
  let texto = String(tx(o));
  if ((texto.match(/\s+/g) || []).length >= 3) texto = texto.replace(/ ([^\s*`=]{1,6}|\*\*[^*\s]{1,6}\*\*[.,;:!?)]?)$/, '\u00a0$1');
  texto.split(/(\*\*[^*]+\*\*|`[^`]+`|==[^=]+==)/).forEach((p, i) => {
    if (colar && p) {
      const m = p.match(/^[,.;:!?)\]]+/);
      if (m) { colar.append(m[0]); colar.classList.add('com-pont'); p = p.slice(m[0].length); }
    }
    colar = null;
    if (/^\*\*[^*]+\*\*$/.test(p)) el.append(h('strong', {}, p.slice(2, -2)));
    else if (/^==[^=]+==$/.test(p)) el.append(h('mark', { class: 'circulo' }, h('span', { class: 'visualmente-oculto' }, L('afirmação a conferir: ', 'claim to check: ')), p.slice(2, -2)));
    else if (/^`[^`]+`$/.test(p)) { colar = h('span', { class: 'sem-quebra' }, h('code', {}, p.slice(1, -1))); el.append(colar); }
    else if (p) el.append(tipografar(p, i === 0));
  });
  return el;
}

// Prende a última palavra curta de um bloco já montado à anterior (para texto que não passa por rico)
export function colarFim(el) {
  const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let ult = null;
  for (let n; (n = w.nextNode());) if (n.data.trim()) ult = n;
  if (ult) ult.data = ult.data.replace(/ (\S{1,6})$/, '\u00a0$1');
  return el;
}

// Texto em blocos: linhas que começam com "- " viram uma lista; as outras, parágrafos
export function ricoBlocos(o, attrs = {}) {
  const linhas = String(tx(o)).split('\n'), el = h('div', attrs);
  let ul = null;
  for (const ln of linhas) {
    if (/^- /.test(ln)) { if (!ul) el.append(ul = h('ul', { class: 'lista-ideia' })); ul.append(rico(ln.slice(2), 'li')); }
    else if (ln.trim()) { ul = null; el.append(rico(ln, 'p')); }
  }
  return el;
}

const QUEM = { lynx: 'quemLynx', caio: 'quemCaio', marta: 'quemMarta' };
export const nomeQuem = q => t(QUEM[q] || 'quemLynx');
export const retrato = (quem, classe = '') => h('img', { class: `retrato ${classe}`, src: `img/retrato-${QUEM[quem] ? quem : 'lynx'}.webp`, alt: '', width: 72, height: 72 });

// Fala de um personagem: o retrato prensado (medalhão) e uma tira de papel creme presa ao lado
export function fala(quem, ...conteudo) {
  const q = QUEM[quem] ? quem : 'lynx';
  return h('div', { class: `fala fala-${q}` }, h('img', { class: 'fala-retrato', src: `img/retrato-${q}.webp`, alt: '', width: 96, height: 96 }), h('div', { class: 'fala-tira' }, h('p', { class: 'fala-quem' }, nomeQuem(q)), ...conteudo));
}

export const numeroBR = n => String(n).replace('.', L(',', '.'));

// rodapé comum das telas fora da missão
export const rodape = () => h('footer', { class: 'rodape' },
  h('p', {}, t('rodape')),
  // o mesmo rodapé do jogo, da ementa, das aulas e da 404
  h('p', { class: 'links' }, h('a', { href: '/code-fauna/' }, L('Todos os jogos da Code Fauna', 'All Code Fauna games')), h('a', { href: 'ementa/' }, t('ementa')),
    h('a', { href: 'https://github.com/YUCAVALCANTE/code-fauna/blob/main/docs/gdd/lynx-ai.md' }, L('Documento de design (GDD)', 'Design document (GDD)')), h('a', { href: 'https://github.com/YUCAVALCANTE/lynx-ai' }, t('codigo')),
    h('a', { href: '/code-fauna/privacidade/' }, t('privacidade')), h('a', { href: '/code-fauna/termos/' }, t('termosUso'))));
