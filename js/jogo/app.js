// Lynx.ai: abertura do jogo, rotas e telas da Redação Boreal (capa, espelho da edição, mundo, caderno, selos).
// Rotas: #/  #/mundo/N  #/missao/ID  #/revisao  #/diagnostico[/N]  #/projeto  #/diario  #/conquistas  #/certificado
import { t, tx, setLang, idiomaInicial, nomeMundo } from './i18n.js';
import { h, s, rico, fala, anunciar, limpar, rodape } from './ui.js';
import * as E from './estado.js';
import { bichoVivo } from './mascote.js';
import { icone } from './icones.js';
import { telaMissao } from './missao.js';
import { telaRevisao, itensDevidos } from './revisao.js';
import { telaDiagnostico } from './diagnostico.js';
import { telaProjeto } from './projeto.js';
import { telaCertificado } from './certificado.js';
import { calcularConquistas, selo } from './conquistas.js';
import { fecharFoco } from './foco.js';
import { provaEl } from './provas.js';
import { situacao, mundoLiberado, feitasNoMundo, proximaMissao, totalFeitas, dominio } from './progresso.js';
import { iniciarMetricas } from './metricas.js';
import { iniciarConta, botaoConta } from './conta.js';

const raiz = document.getElementById('app');
const topo = document.getElementById('topo');
let C = null;
const nn = n => String(n).padStart(2, '0');
const ROMANO = ['I', 'II', 'III', 'IV'];

// ---------- ajustes visuais ----------
function aplicarAjustes() {
  const a = E.estado().ajustes;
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
    const c = h('input', { type: 'checkbox', id, role: 'switch', onchange: () => { E.ajustar(chave, c.checked); aplicarAjustes(); } });
    c.checked = chave === 'animacoes' ? !document.documentElement.classList.contains('sem-movimento') : a[chave] !== false && !!a[chave];
    return h('div', { class: 'aj-linha' }, h('label', { for: id }, rot), c, desc ? h('p', { class: 'small' }, desc) : null);
  };
  let confirmar = false;
  const apagar = h('button', { type: 'button', class: 'btn perigo', onclick: () => {
    if (!confirmar) { confirmar = true; apagar.textContent = t('apagarQ'); return; }
    E.limparProgresso(); anunciar(t('apagado')); fechar(); rota();
  } }, t('apagar'));
  const dlg = h('dialog', { class: 'ajustes', 'aria-labelledby': 'aj-t' },
    h('div', { class: 'aj-cab' }, h('h2', { id: 'aj-t' }, t('ajustes')), h('button', { type: 'button', class: 'botao-icone', 'aria-label': t('fechar'), onclick: fechar }, '✕')),
    alternar('textoMaior', t('textoMaior')), alternar('contraste', t('contraste')), alternar('animacoes', t('animacoes')), alternar('sons', t('sons')),
    alternar('metricas', t('metricas'), t('metricasTx')), h('hr'), apagar);
  dlg.addEventListener('cancel', e => { e.preventDefault(); fechar(); });
  document.body.append(dlg);
  dlg.showModal();
}

// ---------- topo: "‹ Code Fauna" em folha prata, a marca e os atalhos ----------
function montarTopo() {
  limpar(topo).append(h('div', { class: 'topo-in' },
    h('a', { class: 'voltar-cf', href: '/code-fauna/', 'aria-label': t('voltarCf') }, h('span', { 'aria-hidden': 'true' }, '‹'), h('span', { class: 'vt', 'aria-hidden': 'true' }, ' Code Fauna')),
    h('a', { class: 'marca', href: '#/' }, 'Lynx', h('i', {}, '.ai')),
    h('nav', { class: 'topo-acoes', 'aria-label': 'Atalhos' },
      h('button', { type: 'button', class: 'botao-icone', 'aria-label': t('ajustes'), onclick: abrirAjustes }, icone('engrenagem')),
      botaoConta())));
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
    ? 'Aqui nada vai para a página sem passar pela prova. Vem comigo: a primeira leva poucos minutos.'
    : proxDef ? `Você parou em “${tx(proxDef.titulo)}”. A prova está na mesa.` : 'Tudo o que está no espelho já passou pela prova. Os próximos mundos chegam em breve.';
  const capa = h('section', { class: 'capa', 'aria-labelledby': 'titulo' },
    h('div', { class: 'capa-tx' },
      h('p', { class: 'kicker' }, 'Uso crítico de IA no trabalho'),
      h('h1', { id: 'titulo', tabindex: '-1' }, 'Lynx', h('i', {}, '.ai')),
      h('p', { class: 'slogan' }, 'Pense com a IA. Decida por você.'),
      h('p', { class: 'lead' }, t('lead')),
      proxDef && !novo ? h('p', { class: 'proxima-missao' }, h('span', {}, t('proximaMissao')), ' ', tx(proxDef.titulo)) : null,
      h('div', { class: 'capa-acoes' },
        proxDef ? h('a', { class: 'btn ouro grande', href: `#/missao/${prox}` }, novo ? t('comecar') : t('continuar'))
          : h('button', { type: 'button', class: 'btn ouro grande', onclick: () => { const m = document.getElementById('mapa-t'); m?.scrollIntoView({ behavior: 'smooth' }); m?.focus({ preventScroll: true }); } }, 'Ver o espelho'),
        h('a', { class: 'btn segundo', href: '#/diagnostico' }, t('jaSei')))),
    h('div', { class: 'capa-lynx' },
      h('div', { class: 'balao balao-capa' }, h('p', {}, falaCapa)),
      lynx.el));
  setTimeout(() => lynx.reagir(novo ? 'aponta' : 'feliz'), 700);

  const meta = st.meta?.porSemana || 0;
  const nivelFrac = nv.prox ? Math.max(0, Math.min(1, ((st.xp || 0) - nv.atual) / (nv.prox - nv.atual))) : 1;
  const nivelBarra = h('i');
  nivelBarra.style.setProperty('--frac', (nivelFrac * 100).toFixed(0) + '%'); // pelo CSSOM: a CSP não deixa atributo style
  const placar = h('section', { class: 'placar', 'aria-label': 'Seu placar' },
    h('dl', {},
      h('div', {}, h('dt', {}, t('xp')), h('dd', {}, String(st.xp || 0))),
      h('div', {}, h('dt', {}, t('nivel')), h('dd', {}, `${nv.n}`, h('small', {}, t(`nivelNome${nv.n}`)))),
      h('div', {}, h('dt', {}, t('sequencia')), h('dd', {}, String(E.sequencia())))),
    h('div', { class: 'regua-bloco' },
      h('p', { class: 'regua-rot', id: 'regua-rot' }, nv.prox ? `${(st.xp || 0) - nv.atual}/${nv.prox - nv.atual} XP · faltam ${nv.prox - (st.xp || 0)} para o nível ${nv.n + 1}` : 'Nível máximo'),
      h('div', { class: 'regua-nivel', role: 'progressbar', 'aria-labelledby': 'regua-rot', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(Math.round(nivelFrac * 100)) }, nivelBarra)),
    h('div', { class: 'meta' }, h('span', { id: 'meta-rot' }, 'Meta da semana: quantos dias você quer estudar?'),
      h('div', { class: 'seg', role: 'group', 'aria-labelledby': 'meta-rot' }, [2, 3, 5].map(n => h('button', { type: 'button', 'aria-pressed': String(meta === n), onclick: () => { E.definirMeta(meta === n ? 0 : n); rota(); } }, `${n} dias`))),
      h('p', { class: 'small' }, meta ? t('metaDias', { a: Math.min(E.diasNaSemana(), meta), b: meta }) : 'Nenhuma meta escolhida ainda.')));
  const dev = itensDevidos(C).length;
  const conq = calcularConquistas(C, st);
  const total = Math.max(C.ordem.length, C.total_previsto || 0);
  // o gaveteiro da redação (o mesmo da mesa da cena): cada gaveta com etiqueta é um atalho
  const gaveta = (href, ic, rot, sub) => h('li', {}, h('a', { class: 'gaveta', href }, h('span', { class: 'gv-puxador', 'aria-hidden': 'true' }), icone(ic), h('span', { class: 'gv-tx' }, h('b', {}, rot), h('small', {}, sub))));
  const gaveteiro = h('nav', { class: 'gaveteiro', 'aria-label': t('gavetas') }, h('ul', {},
    gaveta('#/revisao', 'relogio', t('revisao'), dev ? t('revisaoTx', { n: dev }) : t('revisaoNada')),
    gaveta('#/diario', 'pena', t('diario'), t('diarioTx', { n: totalFeitas(C) })),
    gaveta('#/conquistas', 'escudo', t('conquistas'), t('conquistasTx', { a: conq.filter(c => c.ganha).length, b: conq.length })),
    gaveta('#/certificado', 'folha', t('certificado'), t('certificadoTx', { a: totalFeitas(C), b: total }))));
  limpar(raiz).append(h('div', { class: 'casa' }, capa, espelho(), h('div', { class: 'casa-base' }, placar, gaveteiro), rodape()));
}

// ---------- o espelho da edição: as 12 provas presas no quadro, ligadas pela luz da aurora ----------
// Posições em % da cena (as mesmas de fichas.json da arte): x, y = canto de cima à esquerda; computador 1600 × 900,
// celular 900 × 2040. O caminho de luz usa os pontos do desenho (cena.py): sai da janela e para na prova da vez.
const CENA = {
  pc: { W: 1600, H: 900, w: 6.75, h: 15.78, xs: [41, 48.62, 56.25, 74.5, 82.12, 89.75], ys: [16.89, 48.44] },
  cel: { W: 900, H: 2040, w: 21.11, h: 10.1, xs: [22.22, 46.67, 71.11], ys: [29.22, 43.63, 58.04, 72.45] },
};
function posicao(i) {
  const pc = CENA.pc, cel = CENA.cel;
  return { x: pc.xs[i % 6], y: pc.ys[Math.floor(i / 6)], xc: cel.xs[i % 3], yc: cel.ys[Math.floor(i / 3)] };
}
function pontosLuz(tipo) {
  if (tipo === 'pc') {
    const blocos = [[656, 108], [1192, 108], [656, 392], [1192, 392]];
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

function espelho() {
  // a prova da vez: a primeira aberta e não concluída (a luz acende até ela)
  let daVez = -1;
  const itens = C.mundos.map((m, i) => {
    const lib = mundoLiberado(C, m);
    const f = feitasNoMundo(m), n = m.missoes.length;
    const estado = m.emBreve ? 'embreve' : !lib ? 'travada' : f === n ? 'concluida' : 'disponivel';
    if (estado === 'disponivel' && daVez < 0) daVez = i;
    const li = h('li', { class: `prova-pos estado-${estado}`, 'data-mundo': m.numero });
    const p = posicao(i);
    for (const [k, v] of Object.entries({ '--x': `${p.x}%`, '--y': `${p.y}%`, '--xc': `${p.xc}%`, '--yc': `${p.yc}%` })) li.style.setProperty(k, v);
    const sit = estado === 'embreve' ? `${t('emBreve')}: ainda sendo escrito.` : estado === 'travada' ? t('travado', { n: nn(m.numero - 1) })
      : estado === 'concluida' ? `Concluído: ${t('missoesDe', { a: f, b: n })}.` : `Em revisão: ${t('missoesDe', { a: f, b: n })}.`;
    const ato = i % 3 === 0 ? `${t('ato', { n: m.ato })}, ${tx(C.atos[m.ato - 1].nome)}. ` : '';
    const corpo = [provaEl(m, estado, C, { conta: estado === 'disponivel' ? `${f}/${n}` : null }),
      h('span', { class: 'visualmente-oculto' }, `${ato}${t('mundo', { n: nn(m.numero) })}, ${nomeMundo(m.numero)}: ${tx(m.tema)}. ${sit}`)];
    li.append(lib ? h('a', { href: `#/mundo/${m.numero}` }, corpo) : h('span', { class: 'pv-in', 'aria-disabled': 'true' }, corpo));
    return li;
  });
  const feitosTodos = C.mundos.every(m => m.emBreve || feitasNoMundo(m) === m.missoes.length);
  const ate = daVez >= 0 ? daVez + 1 : feitosTodos ? C.mundos.filter(m => !m.emBreve).length : 0;
  const escritos = C.mundos.filter(m => !m.emBreve).length;
  return h('section', { class: 'mapa-sec', 'aria-labelledby': 'mapa-t' },
    h('div', { class: 'mapa-cab' },
      h('h2', { id: 'mapa-t', tabindex: '-1' }, t('estante')),
      h('p', { class: 'sub' }, t('estanteTx')),
      escritos < C.mundos.length ? h('p', { class: 'small aviso-embreve' }, `${escritos} de ${C.mundos.length} mundos já estão no espelho; os marcados “Em breve” ainda estão sendo escritos.`) : null),
    h('div', { class: 'mapa' },
      h('picture', {}, h('source', { media: '(max-width: 760px)', srcset: 'img/cena-fundo-cel.webp', width: 900, height: 2040 }),
        h('img', { class: 'mapa-fundo', src: 'img/cena-fundo.webp', width: 1600, height: 900, alt: 'A Redação Boreal à noite: pela janela entra a luz da aurora, que corre pelo espelho da edição ligando doze provas de página, em quatro atos. A lince Lynx está sentada numa prateleira do quadro, o pica-pau Caio se agarra ao montante e a alce Dra. Marta confere uma prova perto da mesa.' })),
      luz('pc', ate), luz('cel', ate),
      h('ol', { class: 'mapa-provas' }, itens)));
}

// ---------- um mundo: a prova aberta na mesa, com as três missões como tiras de prova ----------
function telaMundo(n) {
  const m = C.mundos[n - 1];
  if (!m || !mundoLiberado(C, m)) { location.hash = '#/'; return; }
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
            h('h1', { tabindex: '-1' }, nomeMundo(m.numero), h('small', {}, tx(m.tema))))),
        (() => { const ld = rico(m.missao, 'p', { class: 'lead' }); ld.prepend(h('b', {}, 'Objetivo: ')); return ld; })(),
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
                  d ? h('span', { class: 'cap-dom' }, ' · ', h('span', { 'aria-hidden': 'true' }, '★'.repeat(d) + '☆'.repeat(3 - d)), h('span', { class: 'visualmente-oculto' }, `marca da missão ${d} de 3`)) : null)),
              sit === 'travada' ? h('span', { class: 'cap-trava' }, 'Depois da anterior')
                : h('a', { class: `btn ${sit === 'concluida' ? 'segundo' : 'ouro'} mini`, href: `#/missao/${id}`, 'aria-label': `${rotulo}: ${tx(mi.titulo)}` }, rotulo)));
        })),
        h('section', { class: 'mundo-sabe' }, h('h2', {}, t('vaiSaber')), rico(m.sabe)),
        h('p', { class: 'prova-pe', 'aria-hidden': 'true' }, `Prova ${nn(m.numero)} · Redação Boreal`)),
      h('div', { class: 'mundo-lado' },
        h('div', { class: 'balao' }, h('p', {}, quem === 'marta' ? 'Esta prova passa pela minha mesa. Três missões, e cada uma termina numa regra para o caderno.' : quem === 'caio' ? 'Eu também estou aprendendo esta. Vamos juntos?' : 'Três missões nesta prova. Cada uma deixa uma regra no caderno.')),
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
      h('p', { class: 'sub' }, 'Cada missão concluída deixa a sua regra no caderno.'),
      feitas.length ? h('div', { class: 'placas' }, C.mundos.filter(m => m.missoes.some(id => feitas.includes(id))).map(m => h('section', { class: 'placa' },
        h('h2', {}, h('span', { class: 'placa-n' }, nn(m.numero)), ' ', nomeMundo(m.numero), h('small', {}, tx(m.tema))),
        h('ul', {}, m.missoes.filter(id => feitas.includes(id)).map(id => h('li', {}, h('b', {}, tx(C.missoes[id].titulo)), rico(C.missoes[id].regra, 'span')))))))
        : h('div', { class: 'vazio' }, fala('caio', h('p', {}, 'O caderno ainda está vazio. Cada missão concluída deixa aqui a sua regra; eu copio todas!')))),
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
          h('p', { class: 'sub' }, 'Carimbos por coisas que o jogo consegue ver você fazer. Não liberam nada: só marcam o papel.')),
        h('p', { class: 'selos-conta' }, h('b', {}, `${n}/${lista.length}`), h('span', {}, 'selos ganhos'))),
      h('ul', { class: 'selos' }, lista.map(c => h('li', { class: c.ganha ? 'ganho' : '' }, selo(c, c.ganha),
        h('p', { class: 'selo-nome' }, tx(c.nome)), h('p', { class: 'small' }, tx(c.desc)),
        h('p', { class: 'selo-prog' }, c.ganha ? 'Ganho' : `${c.a}/${c.b}`))))),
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
  iniciarConta(() => { if (!document.body.classList.contains('em-foco')) rota(); else montarTopo(); });
}
iniciar();
