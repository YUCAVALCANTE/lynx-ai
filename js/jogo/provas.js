// Lynx.ai: a prova de página que representa um mundo no espelho da edição (e na vitória do fim da missão).
// Estados da arte: travada (prova virada, cinta de papel, lacre de cera com cadeado e o carimbo RETIDO),
// disponível (prova creme levantada, halo lilás, laço do revisor no nome e o carimbo EM REVISÃO) e
// concluída (carimbo OK em folha prata). Mundo ainda não escrito: travada com o carimbo EM BREVE.
// Tudo em HTML e CSS: o nome, o número e o estado são texto (o leitor de tela lê o resumo escondido).
import { h } from './ui.js';
import { nomeMundo, L } from './i18n.js';

const SIGLA = () => L(['Desc.', 'Fund.', 'Inv.', 'Entr.'], ['Disc.', 'Found.', 'Inv.', 'Deliv.']);

export function provaEl(m, estado, C, { conta = null, classe = '' } = {}) {
  const nn = String(m.numero).padStart(2, '0');
  const travada = estado === 'travada' || estado === 'embreve';
  return h('span', { class: `prova prova-${estado} ${classe}`, 'aria-hidden': 'true' },
    h('span', { class: 'pv-papel' },
      h('span', { class: 'pv-prendedor' }),
      h('span', { class: 'pv-n' }, nn),
      travada ? null : h('span', { class: 'pv-ato' }, SIGLA()[m.ato - 1]),
      travada ? h('span', { class: 'pv-linhas' }) : h('img', { class: 'pv-icone', src: `img/mundo-${nn}.svg`, alt: '', width: 64, height: 64 }),
      travada ? h('span', { class: 'pv-cinta' }, h('span', { class: 'pv-cinta-nome' }, nomeMundo(m.numero)), h('span', { class: 'pv-lacre' }))
        : h('span', { class: 'pv-nome' }, nomeMundo(m.numero)),
      travada ? h('span', { class: 'pv-icone-prensado' }, h('img', { src: `img/mundo-${nn}.svg`, alt: '', width: 64, height: 64 })) : h('span', { class: 'pv-linhas curtas' }),
      estado === 'disponivel' ? h('span', { class: 'pv-carimbo em-revisao' }, conta ? `${L('Em revisão', 'In review')} · ${conta}` : L('Em revisão', 'In review')) : null,
      estado === 'concluida' ? h('span', { class: 'pv-ok' }, h('span', { class: 'pv-ok-v' }, '✓'), 'OK') : null,
      estado === 'travada' ? h('span', { class: 'pv-carimbo retido' }, L('Retido', 'Held')) : null,
      estado === 'embreve' ? h('span', { class: 'pv-carimbo retido embreve' }, L('Em breve', 'Soon')) : null));
}
