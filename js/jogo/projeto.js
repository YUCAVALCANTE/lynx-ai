// Lynx.ai: projeto final. Ainda não escrito: entra quando os 12 mundos estiverem no espelho (o conteúdo vai trazer
// C.projeto). Até lá, esta tela diz o que vem e devolve para o espelho; o certificado não depende dele enquanto não existir.
import { t, tx } from './i18n.js';
import { h, rico, fala, limpar, rodape } from './ui.js';
import { totalFeitas } from './progresso.js';
import { bichoVivo } from './mascote.js';

export function telaProjeto(C, raiz) {
  const P = C.projeto;
  const total = Math.max(C.ordem.length, C.total_previsto || 0);
  const vivo = bichoVivo({ quem: 'marta', classe: 'no-chao' });
  limpar(raiz).append(h('div', { class: 'volume' },
    h('a', { class: 'voltar', href: '#/' }, '‹ ', t('voltarEstante')),
    h('article', { class: 'prova-pagina pagina-simples' },
      h('p', { class: 'kicker' }, t('projeto')),
      h('h1', { tabindex: '-1' }, P ? tx(P.titulo) : 'Um fluxo que se defende'),
      fala('marta', rico(P ? P.cenario : 'No fim do curso, você monta um fluxo de trabalho com IA para um caso da Redação Boreal: o pedido, o contexto, as fontes, a conferência, os dados que não podem sair e quem assina. Eu faço a banca.')),
      h('p', {}, `Ele abre quando as ${total} missões estiverem concluídas. Você já concluiu ${totalFeitas(C)}.`),
      h('p', { class: 'small' }, 'Os mundos marcados “Em breve” no espelho ainda estão sendo escritos.')),
    h('div', { class: 'chao-bicho' }, vivo.el),
    rodape()));
  raiz.querySelector('h1').focus();
}
