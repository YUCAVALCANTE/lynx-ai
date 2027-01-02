// Lynx.ai: abertura do jogo, rotas e telas da Redação Boreal (capa, espelho da edição, mundo, caderno, selos).
// Rotas: #/  #/mundo/N  #/missao/ID  #/revisao  #/diagnostico[/N]  #/projeto  #/diario  #/conquistas  #/certificado
import { aindaFechada } from './cuidados.js';
import { t, tx, L, getLang, setLang, idiomaInicial, nomeMundo, nomeIngles } from './i18n.js';
import { h, s, rico, fala, anunciar, limpar, rodape, cliqueSeparado } from './ui.js';
import * as E from './estado.js';
import { bichoVivo } from './mascote.js';
import { icone } from './icones.js';
import { ligarSons, vozLigada, vozDoBicho } from './sons.js';
import { telaMissao } from './missao.js';
import { telaRevisao, itensDevidos } from './revisao.js';
import { telaDiagnostico } from './diagnostico.js';
import { telaProjeto } from './projeto.js';
import { telaCertificado } from './certificado.js';
import { calcularConquistas, selo } from './conquistas.js';
import { fecharFoco } from './foco.js';
import { provaEl, tirarCarimbo } from './provas.js';
import { situacao, mundoLiberado, feitasNoMundo, proximaMissao, totalFeitas, dominio } from './progresso.js';
import { iniciarMetricas } from './metricas.js';
import { iniciarConta, botaoConta, usuario, telaDeConsulta } from './conta.js';

const raiz = document.getElementById('app');
const topo = document.getElementById('topo');
let C = null;
const nn = n => String(n).padStart(2, '0');
const ROMANO = ['I', 'II', 'III', 'IV'];

// clicar no bicho, em qualquer tela: ele dá um pulinho e fala
document.addEventListener('click', e => {
  const b = e.target.closest?.('.bicho-lynx');
  if (!b) return;
  if (!document.documentElement.classList.contains('sem-movimento')) b.animate?.([{ transform: 'translateY(0)' }, { transform: 'translateY(-7%)' }, { transform: 'translateY(0)' }], { duration: 420, easing: 'ease-out', composite: 'add' });
  vozDoBicho();
});

// ---------- ajustes visuais ----------
function aplicarAjustes() {
  const a = E.estado().ajustes;
  ligarSons(a.sons !== false, a.somBicho ?? a.sons !== false); // quem já jogava sem som continua sem som
  document.documentElement.classList.toggle('texto-maior', !!a.textoMaior);
  document.documentElement.classList.toggle('contraste', !!a.contraste);
  const reduz = a.animacoes === false || (a.animacoes == null && matchMedia('(prefers-reduced-motion: reduce)').matches);
  document.documentElement.classList.toggle('sem-movimento', reduz);
}

function abrirAjustes() {
  const voltar = document.activeElement;
  const a = E.estado().ajustes;
  const fechar = () => { dlg.close(); dlg.remove(); voltar?.focus?.(); };
  const alternar = (chave, rot, desc) => {
    const id = `aj-${chave}`;
    const c = h('input', { type: 'checkbox', id, role: 'switch', onchange: () => { if (chave === 'sons') E.ajustar('somBicho', vozLigada()); E.ajustar(chave, c.checked); aplicarAjustes(); if (chave === 'somBicho') vozDoBicho(); } });
    c.checked = chave === 'animacoes' ? !document.documentElement.classList.contains('sem-movimento') : chave === 'somBicho' ? vozLigada() : a[chave] !== false && !!a[chave];
    return h('div', { class: 'aj-linha' }, h('label', { for: id }, rot), c, desc ? h('p', { class: 'small' }, desc) : null);
  };
  let confirmar = false; const separado = cliqueSeparado();
  const apagar = h('button', { type: 'button', class: 'btn perigo', onclick: e => {
    if (!separado(e)) return;
    if (!confirmar) { confirmar = true; apagar.textContent = t('apagarQ'); return; }
    E.limparProgresso(usuario()?.id); anunciar(t('apagado')); fechar(); rota();
  } }, usuario() ? L('Apagar meu progresso neste aparelho e na conta', 'Delete my progress on this device and in the account') : t('apagar'));
  const dlg = h('dialog', { class: 'ajustes', 'aria-labelledby': 'aj-t' },
    h('div', { class: 'aj-cab' }, h('h2', { id: 'aj-t' }, t('ajustes')), h('button', { type: 'button', class: 'botao-icone', 'aria-label': t('fechar'), onclick: fechar }, '✕')),
    h('div', { class: 'aj-linha' }, h('span', { id: 'aj-idioma' }, t('idioma')),
      h('div', { class: 'seg', role: 'group', 'aria-labelledby': 'aj-idioma' }, ['pt', 'en'].map(l => h('button', { type: 'button', lang: l, 'aria-pressed': String(getLang() === l), onclick: () => { fechar(); if (getLang() !== l) trocarIdioma(l); } }, l === 'pt' ? 'Português' : 'English')))),
    alternar('textoMaior', t('textoMaior')), alternar('contraste', t('contraste')), alternar('animacoes', t('animacoes')), alternar('sons', L('Sons do jogo', 'Game sounds')), alternar('somBicho', L('Som do bicho', 'Animal sounds')),
    alternar('metricas', t('metricas'), t('metricasTx')), h('hr'), apagar);
  dlg.addEventListener('cancel', e => { e.preventDefault(); fechar(); });
  document.body.append(dlg);
  dlg.showModal();
}

// trocar o idioma no meio do jogo: guarda na chave comum da Code Fauna e redesenha a tela (a missão volta ao mesmo passo)
function trocarIdioma(l) {
  setLang(l, true);
  document.title = t('titulo');
  const u = new URL(location.href); u.searchParams.delete('lang'); history.replaceState(null, '', u);
  rota();
}

// ---------- topo: "‹ Code Fauna" em folha prata, a marca, o idioma e os atalhos ----------
function montarTopo() {
  limpar(topo).append(h('div', { class: 'topo-in' },
    h('a', { class: 'voltar-cf', href: '/code-fauna/', 'aria-label': t('voltarCf') }, h('span', { 'aria-hidden': 'true' }, '‹'), h('span', { class: 'vt', 'aria-hidden': 'true' }, ' Code Fauna')),
    h('a', { class: 'marca', href: '#/' }, 'Lynx', h('i', {}, '.ai')),
    h('nav', { class: 'topo-acoes', 'aria-label': L('Atalhos', 'Shortcuts') },
      botaoIdioma(),
      h('button', { type: 'button', class: 'botao-icone', 'aria-label': t('ajustes'), onclick: abrirAjustes }, icone('engrenagem')),
      botaoConta())));
}

// o botão do topo mostra o outro idioma (EN no português, PT no inglês), com o nome inteiro para o leitor de tela
export function botaoIdioma(aoTrocar = trocarIdioma) {
  const o = getLang() === 'pt' ? 'en' : 'pt';
  return h('button', { type: 'button', class: 'botao-icone b-idioma', lang: o, 'aria-label': o === 'en' ? 'EN, English' : 'PT, Português', onclick: () => aoTrocar(o) }, o.toUpperCase());
}

// ---------- capa: a Lynx viva sobre a redação desfocada, a chamada e o placar ----------
function telaInicio() {
  const st = E.estado();
  const prox = proximaMissao(C);
  const nv = E.nivel();
  const novo = !Object.keys(st.missoes).length;
  const proxDef = prox && C.missoes[prox];
  const lynx = bichoVivo({ quem: 'lynx', classe: 'na-capa' });
  const falaCapa = novo
    ? L('Aqui nada vai para a página sem passar pela prova. Vem comigo: a primeira leva poucos minutos.', 'Here nothing goes to print without passing the proof. Come with me: the first one takes a few minutes.')
    : proxDef ? L(`Você parou em “${tx(proxDef.titulo)}”. A prova está na mesa.`, `You stopped at “${tx(proxDef.titulo)}”. The proof is on the desk.`)
      : C.projeto && !E.estado().missoes[C.projeto.id]?.concluida ? L('As 12 provas estão carimbadas. Falta o projeto final: o fluxo que se defende.', 'All 12 proofs are stamped. The final project is left: the workflow that defends itself.')
        : L('Tudo passou pela prova, até o projeto final. O certificado está na gaveta.', 'Everything passed the proof, even the final project. The certificate is in the drawer.');
  const capa = h('section', { class: 'capa', 'aria-labelledby': 'titulo' }, h('div', { class: 'friso', 'aria-hidden': 'true' }),
    h('div', { class: 'capa-tx' },
      h('p', { class: 'kicker' }, L('Uso crítico de IA no trabalho', 'Critical use of AI at work')),
      h('h1', { id: 'titulo', tabindex: '-1' }, 'Lynx', h('i', {}, '.ai')),
      h('p', { class: 'slogan' }, L('Pense com a IA. Decida por você.', 'Think with AI. Decide for yourself.')),
      h('p', { class: 'lead' }, h('span', { class: 'lead-longo' }, t('lead')), h('span', { class: 'lead-curto' }, t('leadCurto'))),
      proxDef && !novo ? h('p', { class: 'proxima-missao' }, h('span', {}, t('proximaMissao')), ' ', tx(proxDef.titulo)) : null,
      h('div', { class: 'capa-acoes' },
        proxDef ? h('a', { class: 'btn ouro grande', href: `#/missao/${prox}` }, novo ? t('comecar') : t('continuar'))
          : C.projeto && !E.estado().missoes[C.projeto.id]?.concluida ? h('a', { class: 'btn ouro grande', href: '#/projeto' }, t('projeto'))
          : h('button', { type: 'button', class: 'btn ouro grande', onclick: () => { const m = document.getElementById('mapa-t'); m?.scrollIntoView({ behavior: 'smooth' }); m?.focus({ preventScroll: true }); } }, L('Ver o espelho', 'See the board')),
        h('a', { class: 'btn segundo', href: '#/diagnostico' }, t('jaSei')))),
    // a Lynx sentada na borda da mesa, diante da janela da redação com a aurora (o mesmo desenho do espelho)
    h('div', { class: 'capa-lynx' },
      h('div', { class: 'balao balao-capa' }, h('p', {}, falaCapa)),
      h('div', { class: 'capa-janela', 'aria-hidden': 'true' }),
      lynx.el,
      h('div', { class: 'capa-mesa', 'aria-hidden': 'true' })));
  setTimeout(() => lynx.reagir(novo ? 'aponta' : 'feliz'), 700);

  const meta = st.meta?.porSemana || 0;
  const nivelFrac = nv.prox ? Math.max(0, Math.min(1, ((st.xp || 0) - nv.atual) / (nv.prox - nv.atual))) : 1;
  const nivelBarra = h('i');
  nivelBarra.style.setProperty('--frac', (nivelFrac * 100).toFixed(0) + '%'); // pelo CSSOM: a CSP não deixa atributo style
  const placar = h('section', { class: 'placar', 'aria-label': L('Seu placar', 'Your scoreboard') },
    h('dl', {},
      h('div', {}, h('dt', {}, t('xp')), h('dd', {}, String(st.xp || 0))),
      h('div', {}, h('dt', {}, t('nivel')), h('dd', {}, `${nv.n}`, h('small', {}, t(`nivelNome${nv.n}`)))),
      h('div', {}, h('dt', {}, t('sequencia')), h('dd', {}, String(E.sequencia())))),
    h('div', { class: 'regua-bloco' },
      h('p', { class: 'regua-rot', id: 'regua-rot' }, nv.prox ? L(`${(st.xp || 0) - nv.atual}/${nv.prox - nv.atual} XP · faltam ${nv.prox - (st.xp || 0)} para o nível ${nv.n + 1}`, `${(st.xp || 0) - nv.atual}/${nv.prox - nv.atual} XP · ${nv.prox - (st.xp || 0)} to level ${nv.n + 1}`) : L('Nível máximo', 'Top level')),
      h('div', { class: 'regua-nivel', role: 'progressbar', 'aria-labelledby': 'regua-rot', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(Math.round(nivelFrac * 100)) }, nivelBarra)),
    h('div', { class: 'meta' }, h('span', { id: 'meta-rot' }, L('Meta da semana: quantos dias você quer estudar?', 'Weekly goal: how many days do you want to study?')),
      h('div', { class: 'seg', role: 'group', 'aria-labelledby': 'meta-rot' }, [2, 3, 5].map(n => h('button', { type: 'button', 'aria-pressed': String(meta === n), onclick: () => { E.definirMeta(meta === n ? 0 : n); rota(); } }, L(`${n} dias`, `${n} days`)))),
      h('p', { class: 'small' }, meta ? t('metaDias', { a: Math.min(E.diasNaSemana(), meta), b: meta }) : L('Nenhuma meta escolhida ainda.', 'No goal chosen yet.'))));
  const dev = itensDevidos(C).length;
  const conq = calcularConquistas(C, st);
  const total = Math.max(C.ordem.length, C.total_previsto || 0);
  // o gaveteiro da redação (o mesmo da mesa da cena): cada gaveta com etiqueta é um atalho
  const gaveta = (href, ic, rot, sub) => h('li', {}, h('a', { class: 'gaveta', href }, h('span', { class: 'gv-puxador', 'aria-hidden': 'true' }), icone(ic), h('span', { class: 'gv-tx' }, h('b', {}, rot), h('small', {}, sub))));
  const gaveteiro = h('nav', { class: 'gaveteiro', 'aria-label': t('gavetas') }, h('ul', {},
    gaveta('#/revisao', 'relogio', t('revisao'), dev ? t('revisaoTx', { n: dev }) : t('revisaoNada')),
    gaveta('#/diario', 'pena', t('diario'), t('diarioTx', { n: totalFeitas(C) })),
    gaveta('#/conquistas', 'escudo', t('conquistas'), t('conquistasTx', { a: conq.filter(c => c.ganha).length, b: conq.length })),
    C.projeto ? gaveta('#/projeto', 'lupa', t('projeto'), E.estado().missoes[C.projeto.id]?.concluida ? L(`Aprovado · nota ${E.estado().missoes[C.projeto.id].nota}`, `Passed · score ${E.estado().missoes[C.projeto.id].nota}`) : totalFeitas(C) >= C.ordem.length ? L('Aberto: a banca espera', 'Open: the panel is waiting') : L(`Abre com as ${C.ordem.length} missões`, `Opens after all ${C.ordem.length} missions`)) : null,
    gaveta('#/certificado', 'folha', t('certificado'), t('certificadoTx', { a: totalFeitas(C) + (C.projeto && E.estado().missoes[C.projeto.id]?.concluida ? 1 : 0), b: total + (C.projeto ? 1 : 0) }))));
  limpar(raiz).append(h('div', { class: 'casa' }, capa, espelho(), h('div', { class: 'casa-base' }, placar, gaveteiro), rodape()));
}

// ---------- o espelho da edição: as 12 provas presas no quadro, ligadas pela luz da aurora ----------
// Posições em % da cena (as mesmas de fichas.json da arte): x, y = canto de cima à esquerda; computador 1600 × 900,
// celular 900 × 2040. O caminho de luz usa os pontos do desenho (cena.py): sai da janela e para na prova da vez.
// A cena vem sem texto e sem bichos (cena-fundo(-cel)-limpa): o título do quadro, os atos e os números da margem são
// HTML (nos dois idiomas), e a Marta e o Caio ficam por cima, para reagir quando uma prova ganha o carimbo.
const CENA = {
  pc: { W: 1600, H: 900, w: 6.75, h: 15.78, xs: [41, 48.62, 56.25, 74.5, 82.12, 89.75], ys: [16.89, 48.44] },
  cel: { W: 900, H: 2040, w: 21.11, h: 10.1, xs: [22.22, 46.67, 71.11], ys: [29.22, 43.63, 58.04, 72.45] },
};
// as camadas dos bichos (recorte em % da cena, gerado por jogo_r3.py da arte)
const BICHOS_CENA = {
  pc: { caio: [67.438, 36.167, 8], marta: [11.188, 65.111, 22.375] },
  cel: { caio: [70.778, 5.686, 18.444], marta: [19.833, 86.127, 39.778] },
};
function posicao(i) {
  const pc = CENA.pc, cel = CENA.cel;
  return { x: pc.xs[i % 6], y: pc.ys[Math.floor(i / 6)], xc: cel.xs[i % 3], yc: cel.ys[Math.floor(i / 3)] };
}
function pontosLuz(tipo) {
  if (tipo === 'pc') {
    // a coluna da direita começa um pouco depois da borda das provas: o bico do Caio, no montante, não toca no “Ato IV”
  const blocos = [[656, 108], [1240, 108], [656, 392], [1240, 392]];
    const provas = blocos.flatMap(([bx, by]) => [0, 1, 2].map(i => [bx + i * 122 + 54, by + 44 + 71]));
    const vias = { 0: [[600, 220]], 6: [[1524, 223], [1534, 233], [1534, 344], [1522, 356], [1058, 356], [1046, 368], [1046, 406], [1034, 418], [722, 418], [710, 430]] };
    return { pts: [[500, 230], ...provas], vias };
  }
  const provas = [];
  let y = 520;
  for (let a = 0; a < 4; a++) { for (let i = 0; i < 3; i++) provas.push([200 + i * 220 + 95, y + 76 + 103]); y += 294; }
  const vias = { 0: [[600, 300], [600, 446], [470, 520], [330, 590]] };
  for (let r = 0; r < 3; r++) { const yb = 824 + 294 * r; vias[3 * (r + 1)] = [[790, yb - 6], [560, yb], [330, yb + 4]]; }
  return { pts: [[560, 200], ...provas], vias };
}
// curva suave pelos pontos (pontos médios como âncoras, os pontos como controles): sem pontas e sem voltas
function suave(p) {
  if (p.length < 3) return `M${p.map(q => q.join(' ')).join(' L')}`;
  let d = `M${p[0][0]} ${p[0][1]}`;
  for (let i = 1; i < p.length - 1; i++) {
    const m = [(p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2];
    d += ` Q${p[i][0]} ${p[i][1]} ${i === p.length - 2 ? p[i + 1].join(' ') : m.join(' ')}`;
  }
  return d;
}
function luz(tipo, ate) {
  const { pts, vias } = pontosLuz(tipo);
  const W = CENA[tipo].W, H = CENA[tipo].H;
  const caminho = [];
  for (let i = 0; i <= ate; i++) { caminho.push(pts[i]); if (vias[i] && i < ate) caminho.push(...vias[i]); }
  const d = suave(caminho);
  return s('svg', { class: `luz luz-${tipo}`, viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'none', 'aria-hidden': 'true', focusable: 'false' },
    s('path', { class: 'luz-halo', d }), s('path', { class: 'luz-fita', d }), s('path', { class: 'luz-brilho', d }));
}
// um elemento posicionado em % da cena (computador e celular)
function naCena(el, { x, y, w, xc, yc, wc }) {
  const v = { '--x': x, '--y': y, '--w': w, '--xc': xc, '--yc': yc, '--wc': wc };
  for (const [k, val] of Object.entries(v)) if (val != null) el.style.setProperty(k, `${val}%`);
  return el;
}

// a prova recém-carimbada (o fim da missão deixa o número aqui): o espelho faz a cerimônia uma vez

function espelho() {
  // a prova da vez: a primeira aberta e não concluída (a luz acende até ela)
  let daVez = -1;
  const recem = tirarCarimbo();
  const itens = C.mundos.map((m, i) => {
    const lib = mundoLiberado(C, m);
    const f = feitasNoMundo(m), n = m.missoes.length;
    const estado = m.emBreve ? 'embreve' : !lib ? 'travada' : f === n ? 'concluida' : 'disponivel';
    if (estado === 'disponivel' && daVez < 0) daVez = i;
    const li = h('li', { class: `prova-pos estado-${estado}${recem === m.numero ? ' recem' : ''}`, 'data-mundo': m.numero });
    // a prova recém-carimbada ganha o brilho de folha (raios) por cima; some ao sair do espelho
    if (recem === m.numero) li.append(h('span', { class: 'recem-brilho', 'aria-hidden': 'true' }));
    const p = posicao(i);
    naCena(li, { x: p.x, y: p.y, xc: p.xc, yc: p.yc });
    const sit = estado === 'embreve' ? L(`${t('emBreve')}: ainda sendo escrito.`, `${t('emBreve')}: still being written.`) : estado === 'travada' ? t('travado', { n: nn(m.numero - 1) })
      : estado === 'concluida' ? L(`Concluído: ${t('missoesDe', { a: f, b: n })}.`, `Done: ${t('missoesDe', { a: f, b: n })}.`) : L(`Em revisão: ${t('missoesDe', { a: f, b: n })}.`, `In review: ${t('missoesDe', { a: f, b: n })}.`);
    const ato = i % 3 === 0 ? `${t('ato', { n: m.ato })}, ${tx(C.atos[m.ato - 1].nome)}. ` : '';
    const corpo = [provaEl(m, estado, C, { conta: estado === 'disponivel' ? `${f}/${n}` : null }),
      h('span', { class: 'visualmente-oculto' }, `${ato}${t('mundo', { n: nn(m.numero) })}, ${nomeMundo(m.numero)}: ${tx(m.tema)}. ${sit}`)];
    li.append(lib ? h('a', { href: `#/mundo/${m.numero}` }, corpo) : h('span', { class: 'pv-in', 'aria-disabled': 'true' }, corpo));
    return li;
  });
  const feitosTodos = C.mundos.every(m => m.emBreve || feitasNoMundo(m) === m.missoes.length);
  const ate = daVez >= 0 ? daVez + 1 : feitosTodos ? C.mundos.filter(m => !m.emBreve).length : 0;
  const escritos = C.mundos.filter(m => !m.emBreve).length;

  // rótulos impressos no quadro (folha prata e lilás), em HTML para trocar de idioma
  // a coluna da direita começa um pouco depois da borda das provas: o bico do Caio, no montante, não toca no “Ato IV”
  const blocos = [[656, 108], [1240, 108], [656, 392], [1240, 392]];
  const rotulos = h('div', { class: 'mapa-rotulos', 'aria-hidden': 'true' },
    naCena(h('span', { class: 'mr-tit' }, L('Espelho da edição · Nº 12', 'Edition board · No. 12')), { x: 41.25, y: 6.6, xc: 5.78, yc: 23.95 }),
    naCena(h('span', { class: 'mr-fech' }, h('span', { class: 'so-pc' }, L('Redação Boreal · ', 'Boreal Newsroom · ')), L('Fechamento 04:12', 'Closing 04:12')), { x: 59, y: 6.75, xc: 52, yc: 24.05 }),
    C.atos.map((a, k) => naCena(h('span', { class: 'mr-ato' }, h('small', {}, `${L('Ato', 'Act')} ${ROMANO[k]}`), ' ', tx(a.nome)), { x: blocos[k][0] / 16, y: (blocos[k][1] - 23) / 9, xc: 62 / 9, yc: (550 + 294 * k - 14) / 20.4 })));

  // a Lynx da cena. Computador: sempre no suporte do montante central (a prateleira do revisor, como na arte),
  // virada para o lado da prova da vez; nunca sobre outra prova. Celular: na margem do revisor, sobre uma
  // prateleira, na fileira da prova da vez (e o número do ato dessa fileira sai). Com tudo feito, feliz.
  const fileira = daVez >= 0 ? Math.floor(daVez / 3) : 0;
  const lynx = h('img', { class: `lynx-cena${daVez < 0 ? ' feliz' : ''}`, src: daVez < 0 ? 'img/lynx-feliz.webp' : 'img/lynx-aponta.webp', alt: '', width: 420, height: 500, 'aria-hidden': 'true' });
  // a lynx-aponta aponta para a esquerda: do lado direito do quadro ela vira
  lynx.classList.toggle('vira', daVez < 0 || daVez % 6 >= 3);
  lynx.style.setProperty('--lyc', `${(770 + 294 * fileira) / 20.4}%`);
  const prateleira = h('span', { class: 'prateleira-cel', 'aria-hidden': 'true' });
  prateleira.style.setProperty('--lyc', `${(770 + 294 * fileira) / 20.4}%`);
  const numeros = h('div', { class: 'mapa-numeros', 'aria-hidden': 'true' }, ROMANO.map((r, k) => k === fileira ? null : naCena(h('span', {}, r), { xc: 12.44, yc: (520 + 294 * k + 209 - 52) / 20.4 })));

  // a Marta e o Caio da cena: com uma prova recém-carimbada, a Marta fica feliz e o Caio comemora no montante
  const bicho = (quem, pose, tipo) => {
    const [x, y, w] = BICHOS_CENA[tipo][quem];
    const el = h('img', { class: `bicho-cena bc-${quem} so-${tipo}`, src: `img/cena${tipo === 'cel' ? '-cel' : ''}-${quem}-${pose}.webp`, alt: '', 'aria-hidden': 'true' });
    el.style.setProperty('--bx', `${x}%`); el.style.setProperty('--by', `${y}%`); el.style.setProperty('--bw', `${w}%`);
    return el;
  };
  const bichos = ['pc', 'cel'].flatMap(tipo => [bicho('marta', 'pensa', tipo), bicho('caio', 'bate', tipo)]);
  if (recem) {
    const trocar = (fel) => bichos.forEach(b => { const quem = b.classList.contains('bc-marta') ? 'marta' : 'caio'; const tipo = b.classList.contains('so-cel') ? 'cel' : 'pc';
      b.src = `img/cena${tipo === 'cel' ? '-cel' : ''}-${quem}-${fel ? 'feliz' : quem === 'marta' ? 'pensa' : 'bate'}.webp`; b.classList.toggle('comemora', fel); });
    trocar(true);
    setTimeout(() => { if (bichos[0].isConnected) trocar(false); }, 9000);
  }

  const proxM = daVez >= 0 ? C.mundos[daVez] : null;
  const prox = proximaMissao(C);
  const cta = proxM && prox ? h('a', { class: 'btn ouro continuar-prova', href: `#/missao/${prox}` },
    L(`Continuar a prova ${nn(proxM.numero)}`, `Continue proof ${nn(proxM.numero)}`), h('span', { class: 'cp-sep' }, ' · '), h('small', {}, `${nomeMundo(proxM.numero)} · ${feitasNoMundo(proxM)}/${proxM.missoes.length}`))
    : C.projeto && feitosTodos && !E.estado().missoes[C.projeto.id]?.concluida ? h('a', { class: 'btn ouro continuar-prova', href: '#/projeto' }, t('projeto')) : null;

  return h('section', { class: 'mapa-sec', 'aria-labelledby': 'mapa-t' },
    h('div', { class: 'mapa-cab' },
      h('div', {}, h('h2', { id: 'mapa-t', tabindex: '-1' }, t('estante')),
        h('p', { class: 'sub' }, t('estanteTx'))),
      escritos < C.mundos.length ? h('p', { class: 'small aviso-embreve' }, L(`${escritos} de ${C.mundos.length} mundos já estão no espelho; os marcados “Em breve” ainda estão sendo escritos.`, `${escritos} of ${C.mundos.length} worlds are on the board; those marked “Coming soon” are still being written.`)) : null),
    h('div', { class: 'mapa' },
      h('picture', {}, h('source', { media: '(max-width: 760px)', srcset: 'img/cena-fundo-cel-limpa.webp', width: 900, height: 2040 }),
        h('img', { class: 'mapa-fundo', src: 'img/cena-fundo-limpa.webp', width: 1600, height: 900, alt: L('A Redação Boreal à noite: pela janela entra a luz da aurora, que corre pelo espelho da edição ligando doze provas de página, em quatro atos. A lince Lynx aponta a prova da vez, o pica-pau Caio se agarra ao montante e a alce Dra. Marta confere uma prova perto da mesa.', 'The Boreal Newsroom at night: aurora light comes in through the window and runs across the edition board, linking twelve page proofs in four acts. Lynx the lynx points at the current proof, Caio the woodpecker clings to the upright and Dr. Marta the moose checks a proof near the desk.') })),
      numeros, luz('pc', ate), luz('cel', ate), rotulos, bichos, prateleira,
      recem ? naCena(h('span', { class: 'marta-diz', 'aria-hidden': 'true' }, L(`Prova ${nn(recem)} carimbada!`, `Proof ${nn(recem)} stamped!`)), { x: 19, y: 60, xc: 34, yc: 83.2 }) : null,
      recem ? h('p', { class: 'visualmente-oculto', role: 'status' }, L(`A prova ${nn(recem)} acabou de ganhar o carimbo: a Dra. Marta aprovou e o Caio comemora.`, `Proof ${nn(recem)} just got its stamp: Dr. Marta approved and Caio is cheering.`)) : null,
      h('ol', { class: 'mapa-provas' }, itens), lynx),
    cta ? h('div', { class: 'mapa-cta' }, cta) : null);
}

// ---------- um mundo: a prova aberta na mesa, com as três missões como tiras de prova ----------
function telaMundo(n) {
  const m = C.mundos[n - 1];
  if (!m || !mundoLiberado(C, m)) { if (m) aindaFechada(); location.replace('#/'); return; }
  const ato = C.atos[m.ato - 1];
  const quem = C.missoes[m.missoes.find(id => situacao(C, id) !== 'concluida') || m.missoes[0]].quem || 'lynx';
  const vivo = bichoVivo({ quem, classe: 'no-mundo' });
  limpar(raiz).append(h('div', { class: 'volume' },
    h('a', { class: 'voltar', href: '#/' }, '‹ ', t('voltarEstante')),
    h('div', { class: 'mundo-aberto' },
      h('article', { class: 'prova-pagina mundo-pagina' },
        h('span', { class: 'corte ce', 'aria-hidden': 'true' }), h('span', { class: 'corte cd', 'aria-hidden': 'true' }),
        h('div', { class: 'mundo-cab' },
          h('img', { class: 'mundo-icone', src: `img/mundo-${nn(m.numero)}.svg`, alt: '', width: 64, height: 64 }),
          h('div', { class: 'mundo-tit' },
            h('p', { class: 'kicker' }, `${t('ato', { n: ROMANO[m.ato - 1] })} · ${tx(ato.nome)} · ${t('mundo', { n: nn(m.numero) })}`),
            h('h1', { tabindex: '-1' }, nomeMundo(m.numero), nomeIngles(m.numero) && nomeIngles(m.numero) !== nomeMundo(m.numero) ? h('span', { class: 'nome-en', lang: 'en' }, ` ${nomeIngles(m.numero)}`) : null, h('small', {}, tx(m.tema))))),
        (() => { const ld = rico(m.missao, 'p', { class: 'lead' }); ld.prepend(h('b', {}, L('Objetivo: ', 'Goal: '))); return ld; })(),
        h('h2', { id: 'sum-t', class: 'visualmente-oculto' }, t('sumario')),
        h('ol', { class: 'sumario', 'aria-labelledby': 'sum-t' }, m.missoes.map((id, i) => {
          const mi = C.missoes[id], sit = situacao(C, id);
          const d = dominio(C, id);
          const rotulo = t(sit === 'concluida' ? 'jogarDeNovo' : sit === 'emAndamento' ? 'retomar' : 'jogar');
          return h('li', { class: `cap ${sit}` },
            h('span', { class: 'cap-letra', 'aria-hidden': 'true' }, String.fromCharCode(65 + i)),
            h('div', { class: 'cap-tira' },
              h('div', { class: 'cap-tx' },
                h('p', { class: 'cap-tit' }, tx(mi.titulo), mi.laboratorio ? h('span', { class: 'tag' }, t('laboratorio')) : null, mi.desafio ? h('span', { class: 'tag' }, t('desafioAto')) : null),
                h('p', { class: 'cap-sit' }, t(sit === 'travada' ? 'nova' : sit),
                  d ? h('span', { class: 'cap-dom' }, ' · ', h('span', { 'aria-hidden': 'true' }, '★'.repeat(d) + '☆'.repeat(3 - d)), h('span', { class: 'visualmente-oculto' }, L(`marca da missão ${d} de 3`, `mission mark ${d} of 3`))) : null)),
              sit === 'travada' ? h('span', { class: 'cap-trava' }, L('Depois da anterior', 'After the previous one'))
                : h('a', { class: `btn ${sit === 'concluida' ? 'segundo' : 'ouro'} mini`, href: `#/missao/${id}`, 'aria-label': `${rotulo}: ${tx(mi.titulo)}` }, rotulo)));
        })),
        h('section', { class: 'mundo-sabe' }, h('h2', {}, t('vaiSaber')), rico(m.sabe)),
        h('p', { class: 'prova-pe', 'aria-hidden': 'true' }, L(`Prova ${nn(m.numero)} · Redação Boreal`, `Proof ${nn(m.numero)} · Boreal Newsroom`))),
      h('div', { class: 'mundo-lado' },
        h('div', { class: 'balao' }, h('p', {}, quem === 'marta' ? L('Esta prova passa pela minha mesa. Três missões, e cada uma termina numa regra para o caderno.', 'This proof goes across my desk. Three missions, and each one ends in a rule for the notebook.') : quem === 'caio' ? L('Eu também estou aprendendo esta. Vamos juntos?', 'I\'m learning this one too. Shall we go together?') : L('Três missões nesta prova. Cada uma deixa uma regra no caderno.', 'Three missions in this proof. Each one leaves a rule in the notebook.'))),
        vivo.el)),
    rodape()));
  setTimeout(() => vivo.reagir('aponta'), 600);
  raiz.querySelector('h1').focus();
}

// ---------- caderno de regras: as regras das missões concluídas, uma página por mundo ----------
function telaDiario() {
  const feitas = C.ordem.filter(id => E.estado().missoes[id]?.concluida);
  const vivo = bichoVivo({ quem: 'caio', classe: 'no-chao' });
  limpar(raiz).append(h('div', { class: 'volume' },
    h('a', { class: 'voltar', href: '#/' }, '‹ ', t('voltarEstante')),
    h('article', { class: 'prova-pagina diario' }, h('h1', { tabindex: '-1' }, t('diario')),
      h('p', { class: 'sub' }, L('Cada missão concluída deixa a sua regra no caderno.', 'Each completed mission leaves its rule in the notebook.')),
      feitas.length ? h('div', { class: 'placas' }, C.mundos.filter(m => m.missoes.some(id => feitas.includes(id))).map(m => h('section', { class: 'placa' },
        h('h2', {}, h('span', { class: 'placa-n' }, nn(m.numero)), ' ', nomeMundo(m.numero), nomeIngles(m.numero) && nomeIngles(m.numero) !== nomeMundo(m.numero) ? h('span', { class: 'nome-en', lang: 'en' }, ` ${nomeIngles(m.numero)}`) : null, h('small', {}, tx(m.tema))),
        h('ul', {}, m.missoes.filter(id => feitas.includes(id)).map(id => h('li', {}, h('b', {}, tx(C.missoes[id].titulo)), rico(C.missoes[id].regra, 'span')))))))
        : h('div', { class: 'vazio' }, fala('caio', h('p', {}, L('O caderno ainda está vazio. Cada missão concluída deixa aqui a sua regra; eu copio todas!', 'The notebook is still empty. Each completed mission leaves its rule here; I copy them all!'))))),
    h('div', { class: 'chao-bicho' }, vivo.el),
    rodape()));
  observarChegada(vivo, feitas.length ? 'feliz' : 'pensa');
  raiz.querySelector('h1').focus();
}

// o bicho no fim da página reage quando você chega até ele
function observarChegada(vivo, estado) {
  if (!('IntersectionObserver' in window)) return;
  const ob = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { ob.disconnect(); setTimeout(() => vivo.reagir(estado), 300); } }, { threshold: .6 });
  ob.observe(vivo.el);
}

// ---------- selos: carimbos no papel; ficam fortes quando você ganha ----------
function telaConquistas() {
  const lista = calcularConquistas(C, E.estado());
  const n = lista.filter(c => c.ganha).length;
  limpar(raiz).append(h('div', { class: 'volume' },
    h('a', { class: 'voltar', href: '#/' }, '‹ ', t('voltarEstante')),
    h('article', { class: 'prova-pagina selos-pag' },
      h('div', { class: 'selos-cab' },
        h('div', {}, h('h1', { tabindex: '-1' }, t('conquistas')),
          h('p', { class: 'sub' }, L('Carimbos por coisas que o jogo consegue ver você fazer. Não liberam nada: só marcam o papel.', 'Stamps for things the game can see you do. They unlock nothing: they just mark the paper.'))),
        h('p', { class: 'selos-conta' }, h('b', {}, `${n}/${lista.length}`), h('span', {}, L('selos ganhos', 'stamps earned')))),
      h('ul', { class: 'selos' }, lista.map(c => h('li', { class: c.ganha ? 'ganho' : '' }, selo(c, c.ganha),
        h('p', { class: 'selo-nome' }, tx(c.nome)), h('p', { class: 'small' }, tx(c.desc)),
        h('p', { class: 'selo-prog' }, c.ganha ? L('Ganho', 'Earned') : `${c.a}/${c.b}`))))),
    rodape()));
  raiz.querySelector('h1').focus();
}

// ---------- roteador ----------
function rota() {
  if (!C) return;
  const [, tela, arg] = (location.hash || '#/').replace(/^#/, '').split('/');
  fecharFoco();
  montarTopo();
  document.title = t('titulo');
  if (tela === 'missao') telaMissao(C, raiz, arg);
  else if (tela === 'mundo') telaMundo(+arg);
  else if (tela === 'revisao') telaRevisao(C, raiz);
  else if (tela === 'diagnostico') telaDiagnostico(C, raiz, arg ? +arg : null);
  else if (tela === 'projeto') telaProjeto(C, raiz);
  else if (tela === 'diario') telaDiario();
  else if (tela === 'conquistas') telaConquistas();
  else if (tela === 'certificado') { limpar(raiz); telaCertificado(C, raiz); raiz.querySelector('h1')?.focus(); }
  else { telaInicio(); if (rota.vezes++) raiz.querySelector('h1')?.focus(); else scrollTo(0, 0); }
}
rota.vezes = 0;

async function iniciar() {
  E.carregar();
  setLang(idiomaInicial());
  aplicarAjustes();
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change', aplicarAjustes);
  try {
    const r = await fetch('conteudo/jogo.json?v=1');
    C = await r.json();
  } catch {
    limpar(raiz).append(h('p', { class: 'erro-carga' }, t('erroCarregar')));
    return;
  }
  addEventListener('hashchange', rota);
  iniciarMetricas();
  rota();
  if (!E.armazenamentoOk()) anunciar(t('semArmazenamento'));
  const aoMudarConta = () => { if (!document.body.classList.contains('em-foco')) rota(); else montarTopo(); };
  // Chegou progresso da conta ou de outra aba: a tela não é refeita por baixo de quem está respondendo, escrevendo ou navegando nela.
  let quem = usuario()?.id;
  const semAtrapalhar = () => {
    const trocou = quem !== usuario()?.id, foco = document.activeElement, campos = 'input, textarea, select, [contenteditable="true"]';
    quem = usuario()?.id;
    const ocupada = raiz.contains(foco) && (trocou ? foco.matches(campos) : foco !== raiz && !foco.matches('h1'));
    if (ocupada || (!trocou && (!telaDeConsulta() || raiz.querySelector('input[type="text"], textarea, [contenteditable="true"]')))) { montarTopo(); return; }
    const y = scrollY; aoMudarConta(); if (!trocou) scrollTo(0, y);
  };
  E.quandoVierDeFora(() => { aplicarAjustes(); semAtrapalhar(); });
  iniciarConta(semAtrapalhar);
}
iniciar();
