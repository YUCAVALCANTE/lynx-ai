// Lynx.ai: os bichos vivos, prensados no papel azul-noite. As poses de cada um (corpo, feliz, pensa e a pose de cena:
// a Lynx aponta, o Caio bate no montante) ficam empilhadas; o CSS troca a pose com um esmaecido curto, faz a respiração
// e o leve balanço. Com "reduzir movimento" só troca a pose.
// feliz: acerto e fim. pensa: dica e erro (murcha = pensa, sem festa). aponta: quando há algo para olhar ao lado.
import { h } from './ui.js';

export const BICHOS = {
  lynx: { w: 420, h: 500, poses: ['corpo', 'feliz', 'pensa', 'aponta'], cena: 'aponta' },
  caio: { w: 260, h: 540, poses: ['corpo', 'feliz', 'pensa', 'bate'], cena: 'bate' },
  marta: { w: 600, h: 460, poses: ['corpo', 'feliz', 'pensa'], cena: 'pensa' },
};
const ESTADOS = ['feliz', 'pensa', 'murcha', 'aponta'];

export function bichoVivo({ quem = 'lynx', classe = '' } = {}) {
  const B = BICHOS[quem] || BICHOS.lynx;
  const pose = n => h('img', { class: `bc-${n}`, src: `img/${quem}-${n}.webp`, alt: '', width: B.w, height: B.h, decoding: 'async' });
  const el = h('div', { class: `bicho-vivo bicho-${quem} ${classe}`, 'aria-hidden': 'true' }, h('div', { class: 'bc-respira' }, B.poses.map(pose)));
  let tempo = null, vez = 0;
  // só aparece quando as poses carregaram: nunca um quadro vazio no meio da troca
  el.classList.add('bc-esperando');
  Promise.all([...el.querySelectorAll('img')].map(i => (i.decode ? i.decode() : Promise.resolve()).catch(() => {}))).then(() => el.classList.remove('bc-esperando'));
  return {
    el,
    reagir(tipo) {
      const minha = ++vez;
      el.classList.remove(...ESTADOS);
      if (!tipo || minha !== vez) return;
      // a pose de cena de cada bicho: a Lynx aponta, o Caio bate, a Marta consulta (pensa)
      el.classList.add(tipo === 'aponta' ? 'aponta' : tipo);
      clearTimeout(tempo);
      // a alegria fica até a próxima resposta; o "pensando", o erro e o apontar passam sozinhos
      if (tipo !== 'feliz') tempo = setTimeout(() => el.classList.remove(tipo), tipo === 'aponta' ? 3200 : 2400);
    },
  };
}
