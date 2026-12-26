// Lynx.ai: a prova de página que representa um mundo no espelho da edição (e na vitória do fim da missão).
// O papel vem da arte (img/prova-ESTADO-limpa.webp: papel, ímã, visto, laço e cinta com lacre, sem texto); o número,
// a sigla do ato, o ícone, o nome e os carimbos são HTML por cima, nas coordenadas da arte (camada de 160 × 200 com a
// prova de 128 × 168 em x 16, y 16). Estados: travada (prova virada com a cinta, o lacre e o carimbo RETIDO),
// disponível (creme levantada, laço do revisor no nome e EM REVISÃO) e concluída (visto em folha prata com o OK).
// O leitor de tela lê o resumo escondido ao lado; aqui tudo é aria-hidden.
import { h } from './ui.js';
import { nomeMundo, L } from './i18n.js';

const SIGLA = () => L(['Desc.', 'Fund.', 'Inv.', 'Entr.'], ['Disc.', 'Found.', 'Inv.', 'Deliv.']);

export function provaEl(m, estado, C, { conta = null, classe = '' } = {}) {
  const nn = String(m.numero).padStart(2, '0');
  const travada = estado === 'travada' || estado === 'embreve';
  const arte = travada ? 'travada' : estado === 'concluida' ? 'concluida' : 'disponivel';
  return h('span', { class: `prova prova-${estado} ${classe}`, 'aria-hidden': 'true' },
    h('span', { class: `pv-camada pv-${arte}` },
      h('span', { class: 'pv-txt' },
        h('span', { class: 'pv-n' }, nn),
        travada ? null : h('span', { class: 'pv-ato' }, SIGLA()[m.ato - 1]),
        h('img', { class: travada ? 'pv-icone prensado' : 'pv-icone', src: `img/mundo-${nn}.svg`, alt: '', width: 64, height: 64 }),
        h('span', { class: `${travada ? 'pv-nome na-cinta' : 'pv-nome'}${nomeMundo(m.numero).length > 7 ? ' longo' : ''}` }, nomeMundo(m.numero)),
        // o estado também é forma (laço e halo, visto em folha, cinta com lacre); o texto do carimbo tem no mínimo 12 px
        // no celular o papel é estreito: o carimbo diz só "Revisão" numa linha e fica inteiro dentro do papel
        estado === 'disponivel' ? h('span', { class: 'pv-carimbo em-revisao' }, h('span', { class: 'so-pc' }, L('Em revisão', 'In review')), h('span', { class: 'so-cel' }, L('Revisão', 'Review'))) : null,
        estado === 'concluida' ? h('span', { class: 'pv-ok' }, 'OK') : null,
        estado === 'travada' ? h('span', { class: 'pv-carimbo retido' }, L('Retido', 'Held')) : null,
        estado === 'embreve' ? h('span', { class: 'pv-carimbo retido' }, L('Em breve', 'Soon')) : null)));
}

// a prova recém-carimbada (o fim da missão deixa o número aqui): o espelho faz a cerimônia uma vez
const CARIMBO = 'lynx-ai:carimbo';
export function marcarCarimbo(n) { try { sessionStorage.setItem(CARIMBO, String(n)); } catch { /* nada */ } }
export function tirarCarimbo() { try { const n = +sessionStorage.getItem(CARIMBO); sessionStorage.removeItem(CARIMBO); return n || 0; } catch { return 0; } }
