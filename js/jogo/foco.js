// Lynx.ai: tela focada das missões, da revisão e do teste "Já sei um pouco" (o mesmo jeito do Coral.py e do Silk.web):
// topo com "‹ Code Fauna", a marca, a barra de progresso e o ✕; conteúdo no centro; botões fixos no piso azul, embaixo.
import { oiDaTela } from './espera.js';
import { L } from './i18n.js';
import { h, limpar, rico } from './ui.js';
import { bichoVivo } from './mascote.js';

export function abrirFoco(raiz, { fechar = '#/', rotuloFechar } = {}) {
  document.body.classList.add('em-foco');
  // um só indicador de progresso: a régua de passos com o rótulo "PASSO n/N" (ou a fita contínua, quando não há passos)
  const barra = h('i');
  const rotulo = h('span', { class: 'fb-rot', 'aria-hidden': 'true' });
  const trilho = h('span', { class: 'fb-trilho' }, barra);
  const caixa = h('div', { class: 'foco-barra', role: 'progressbar', 'aria-label': L('Progresso da missão', 'Mission progress'), 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': '0' }, rotulo, trilho);
  const corpo = h('div', { class: 'foco-corpo' });
  const lado = h('aside', { class: 'foco-lado', 'aria-label': L('A Lynx e as palavras do caso', 'Lynx and the words in this case') });
  const botoes = h('div', { class: 'piso-botoes' });
  const pisoMascote = h('div', { class: 'piso-mascote' });
  const piso = h('div', { class: 'piso-dentro' }, pisoMascote, botoes);
  // sair no meio da missão pede confirmação num diálogo próprio (nada de window.confirm); o progresso fica salvo
  const sair = h('button', { type: 'button', class: 'btn couro' }, '');
  const ficar = h('button', { type: 'button', class: 'btn ouro' }, L('Continuar na missão', 'Keep going'));
  const dialogo = h('dialog', { class: 'sair-dialogo', 'aria-labelledby': 'sair-t' },
    h('h2', { id: 'sair-t' }, L('Sair da missão?', 'Leave the mission?')),
    h('p', {}, L('O que você já fez fica salvo. Quando voltar, a missão continua do mesmo passo.', 'What you have done is saved. When you come back, the mission resumes at the same step.')),
    h('div', { class: 'sair-botoes' }, sair, ficar));
  let destino = fechar;
  ficar.addEventListener('click', () => dialogo.close());
  sair.addEventListener('click', () => { dialogo.close(); if (/^#/.test(destino)) location.hash = destino; else location.href = destino; });
  const confirmar = (rotulo) => ev => {
    if (!document.body.classList.contains('em-foco') || !document.body.classList.contains('pede-confirmacao')) return;
    ev.preventDefault();
    destino = ev.currentTarget.getAttribute('href');
    sair.textContent = rotulo;
    dialogo.showModal();
    ficar.focus();
  };
  const cf = h('a', { class: 'voltar-cf', href: '/code-fauna/', 'aria-label': L('Voltar para a Code Fauna', 'Back to Code Fauna') }, h('span', { 'aria-hidden': 'true' }, '‹'), h('span', { class: 'vt', 'aria-hidden': 'true' }, ' Code Fauna'));
  const x = h('a', { class: 'foco-fechar', href: fechar, 'aria-label': rotuloFechar || L('Fechar e voltar ao espelho da edição', 'Close and go back to the edition board') }, h('span', { 'aria-hidden': 'true' }, '✕'));
  cf.addEventListener('click', confirmar(L('Sair para a Code Fauna', 'Go to Code Fauna')));
  x.addEventListener('click', confirmar(L('Sair para o espelho', 'Go to the board')));
  limpar(raiz).append(h('div', { class: 'foco' },
    h('header', { class: 'foco-topo' },
      cf,
      h('span', { class: 'marca' }, 'Lynx', h('i', {}, '.ai')),
      caixa,
      x),
    h('div', { class: 'palco' }, h('div', { class: 'prova-pagina' }, h('span', { class: 'corte ce', 'aria-hidden': 'true' }), h('span', { class: 'corte cd', 'aria-hidden': 'true' }), corpo, h('p', { class: 'prova-pe', 'aria-hidden': 'true' }, L('Prova · Redação Boreal', 'Proof · Boreal Newsroom'))), lado),
    h('div', { class: 'piso' }, piso), dialogo));
  // a altura real do piso (botões + balão) vira --piso-real: o fim do conteúdo nunca fica embaixo dele
  const pisoEl = raiz.querySelector('.piso');
  if (window.ResizeObserver) new ResizeObserver(() => document.documentElement.style.setProperty('--piso-real', `${Math.ceil(pisoEl.offsetHeight)}px`)).observe(pisoEl);
  // a mascote: grande na coluna do lado (computador), em pé sobre uma pilha de provas, acima dos botões; no celular,
  // pequena no piso, ao lado do botão principal, com um balão que fala o tempo de ler e recolhe (tocar mostra de novo).
  // As duas reagem juntas. com: um segundo bicho ao lado (no projeto, a Lynx junto da Dra. Marta).
  function mascote({ quem = 'lynx', com = null } = {}) {
    const grandes = [bichoVivo({ quem, classe: 'no-palco' })];
    const minis = [bichoVivo({ quem, classe: 'no-piso' })];
    if (com) { grandes.push(bichoVivo({ quem: com, classe: 'no-palco segundo' })); minis.push(bichoVivo({ quem: com, classe: 'no-piso segundo' })); }
    const balao = h('div', { class: 'balao', role: 'status' });
    // o balão do piso recebe foco: num celular estreito ele pode rolar e precisa ser alcançável pelo teclado
    const balaoCel = h('div', { class: 'balao balao-piso', role: 'status', tabindex: '0' });
    const base = h('div', { class: `lado-base${com ? ' em-dupla' : ''}` }, balao, h('div', { class: 'lado-bichos' }, grandes.map(b => b.el)), h('span', { class: 'pilha-provas', 'aria-hidden': 'true' }));
    lado.append(base);
    // o balão do celular entra no próprio piso, ao lado da mascote e acima dos botões: o piso cresce com ele e a página
    // reserva essa altura
    piso.insertBefore(balaoCel, botoes);
    limpar(pisoMascote).append(h('button', { type: 'button', class: `piso-bichos${com ? ' em-dupla' : ''}`, 'aria-label': L('Ouvir a Lynx de novo', 'Hear Lynx again'), onclick: () => mostrar() }, minis.map(b => b.el)));
    piso.classList.add('com-mascote');
    let tempo = null;
    const celular = matchMedia('(max-width: 1020px)');
    function mostrar() {
      balaoCel.classList.remove('recolhido');
      clearTimeout(tempo);
      if (!balaoCel.textContent.trim()) { balaoCel.classList.add('recolhido'); return; }
      tempo = setTimeout(() => balaoCel.classList.add('recolhido'), Math.min(8000, Math.max(3500, 1000 + balaoCel.textContent.length * 40)));
    }
    balaoCel.addEventListener('click', () => balaoCel.classList.add('recolhido'));
    const conteudo = x => (x instanceof Node ? x : typeof x === 'string' ? h('p', {}, x) : rico(x));
    // com a pessoa parada, o bicho à vista dá um oi (o gesto é a classe `acena`, que não mexe na expressão dele)
  const tela = raiz.querySelector('.foco');
  oiDaTela(tela, () => [...tela.querySelectorAll('.no-palco'), ...tela.querySelectorAll('.piso-bichos .no-piso, .fala img, .fala-rosto, .retrato')], () => {});
  return {
      base, balao,
      reagir(tipo) { grandes[0].reagir(tipo); minis[0].reagir(tipo); },
      reagirCom(tipo) { grandes[1]?.reagir(tipo); minis[1]?.reagir(tipo); },
      dizer(...k) {
        base.classList.remove('sem-fala');
        const nos = k.map(conteudo);
        limpar(balao).append(nos);
        limpar(balaoCel).append(nos.map(n => n.cloneNode(true)));
        if (celular.matches) mostrar(); else balaoCel.classList.add('recolhido');
      },
      calar() { limpar(balao); limpar(balaoCel); base.classList.add('sem-fala'); balaoCel.classList.add('recolhido'); },
      mostrar,
    };
  }
  return {
    corpo, lado, botoes, piso, mascote,
    // a missão liga a confirmação de saída depois da abertura (na tela de abertura e no fim, sair é livre)
    pedirConfirmacao(sim) { document.body.classList.toggle('pede-confirmacao', !!sim); },
    progresso(frac, passos) {
      const p = Math.max(0.03, Math.min(1, frac)); // uma ponta de fita já no começo: a barra nunca parece um campo vazio
      caixa.setAttribute('aria-valuenow', String(Math.round(p * 100)));
      if (passos && passos.total) {
        // régua dividida em passos: os feitos e o atual em tijolo, o atual sublinhado
        const { atual, total, fim, feitos = null } = passos;
        caixa.classList.add('por-passos');
        caixa.classList.toggle('concluida', !!fim);
        const palavra = passos.palavra || (fim ? L('Missão concluída', 'Mission complete') : L('Passo', 'Step'));
        if (passos.rotulo) rotulo.replaceChildren(passos.rotulo);
        else rotulo.replaceChildren(h('span', { class: 'fb-palavra' }, `${palavra}${fim ? ' · ' : ' '}`), `${fim ? '✓\u00a0' : ''}${atual}/${total}`);
        caixa.setAttribute('aria-valuetext', fim ? `${palavra}, ${total}/${total}` : `${palavra} ${atual} ${L('de', 'of')} ${total}`);
        // feitos: passos de fora da conta (abertura, reviravolta, revista, assinatura) mostram só as casas já feitas
        const feito = k => fim || (feitos != null ? k < feitos : k + 1 < atual);
        const atualK = k => !fim && feitos == null && k + 1 === atual;
        trilho.replaceChildren(...Array.from({ length: total }, (_, k) => h('span', { class: `fb-passo${feito(k) ? ' feito' : atualK(k) ? ' atual' : ''}` }, h('span', { class: 'fb-num' }, String(k + 1)))));
        return;
      }
      caixa.classList.remove('por-passos', 'concluida');
      rotulo.textContent = '';
      caixa.removeAttribute('aria-valuetext');
      if (!trilho.contains(barra)) trilho.replaceChildren(barra);
      barra.style.width = `${(p * 100).toFixed(1)}%`;
    },
  };
}
export function fecharFoco() { document.body.classList.remove('em-foco', 'pede-confirmacao'); }
