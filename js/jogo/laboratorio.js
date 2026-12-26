// Lynx.ai: as telas do laboratório (as regras ficam em lab-regras.js, que o CI também usa).
// Tudo com controles nativos (caixas de marcar e rádios), rótulos de texto e símbolos: nada depende só de cor.
//   pedido · revisar · rubrica · incidente · contrafactual
import { L } from './i18n.js';
import { h, rico, ricoBlocos } from './ui.js';
import {
  MARCAS, SEVERIDADES, ESCALA, custoDoPedido, respostaDoPedido, rodarCasos, conferirPedido, notaDaRubrica,
  conferirRevisao, conferirRubrica, notaDaSaida, custoDosControles, rodarIncidentes, conferirIncidente, conferirContrafactual,
} from './lab-regras.js';

let serie = 0;
const novoId = p => `${p}-${++serie}`;
const milhar = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

// tiras de papel com rádio (o mesmo visual das alternativas de escolha)
function tiras(opcoes, legenda, aoMudar) {
  const nome = novoId('tira');
  const inputs = [];
  const fs = h('fieldset', { class: 'lab-tiras' }, h('legend', {}, rico(legenda, 'span')),
    h('div', { class: 'fichas' }, opcoes.map((o, i) => {
      const id = novoId('op');
      const inp = h('input', { type: 'radio', id, name: nome, value: String(i), class: 'visualmente-oculto', onchange: () => aoMudar && aoMudar(i) });
      inputs.push(inp);
      return h('label', { class: 'ficha ficha-radio', for: id, 'data-op': String(i) }, inp, h('span', { class: 'l', 'aria-hidden': 'true' }, 'ABCDEFG'[i]), rico(o.texto, 'span', { class: 'ft' }), h('span', { class: 'marc', 'aria-hidden': 'true' }));
    })));
  return { el: fs, valor: () => { const i = inputs.findIndex(x => x.checked); return i < 0 ? null : i; }, inputs };
}

// rádios em linha (carimbos): [{valor, rotulo}]
function carimbos(legenda, itens, aoMudar, classe = '') {
  const nome = novoId('cb');
  const inputs = [];
  const fs = h('fieldset', { class: `lab-carimbos ${classe}` }, h('legend', {}, legenda),
    h('div', { class: 'cb-linha' }, itens.map(it => {
      const id = novoId('cbi');
      const inp = h('input', { type: 'radio', id, name: nome, value: it.valor, class: 'visualmente-oculto', onchange: () => aoMudar && aoMudar(it.valor) });
      inputs.push(inp);
      return h('label', { class: 'carimbo-op', for: id, 'data-v': it.valor }, inp, h('span', {}, it.rotulo));
    })));
  return { el: fs, inputs, valor: () => inputs.find(i => i.checked)?.value ?? null, limpar: () => inputs.forEach(i => { i.checked = false; }) };
}

const medidor = (rot, usado, max, unidade = '') => {
  const frac = max ? Math.min(1, usado / max) : 0;
  const barra = h('i'); barra.style.setProperty('width', `${(frac * 100).toFixed(0)}%`);
  return h('div', { class: `medidor${usado > max ? ' estourou' : ''}` },
    h('span', { class: 'med-rot' }, `${rot}: ${milhar(usado)} de ${milhar(max)}${unidade}`, usado > max ? h('b', {}, ' · passou do limite') : null),
    h('span', { class: 'med-barra', 'aria-hidden': 'true' }, barra));
};

// ======================= mesa de pedido =======================
function pedido(ex) {
  const sel = new Set(ex.inicial || []);
  const orc = ex.orcamento || {};
  let rodado = null, rodadas = 0, ultima = null, travado = false;
  const avaliacao = {};
  const idMed = novoId('med');
  const med = h('div', { class: 'mesa-medidores', id: idMed, 'aria-live': 'polite' });
  const pintarMed = () => med.replaceChildren(
    orc.pecas ? medidor('Peças', sel.size, orc.pecas) : null,
    orc.contexto ? medidor('Contexto', custoDoPedido(ex, [...sel]), orc.contexto, ' tokens') : null);
  const caixas = ex.pecas.map(p => {
    const id = novoId('pc');
    const c = h('input', { type: 'checkbox', id, class: 'visualmente-oculto', 'aria-describedby': idMed, onchange: () => { c.checked ? sel.add(p.id) : sel.delete(p.id); pintarMed(); } });
    c.checked = sel.has(p.id);
    return { p, c, el: h('label', { class: 'peca', for: id, 'data-peca': p.id }, c, h('span', { class: 'pc-caixa', 'aria-hidden': 'true' }), rico(p.texto, 'span', { class: 'pc-tx' }), p.custo ? h('span', { class: 'pc-custo' }, `≈ ${milhar(p.custo)} tokens`) : null) };
  });
  pintarMed();
  const aviso = h('p', { class: 'lab-aviso', role: 'status' });
  const saida = h('figure', { class: 'resposta-ia vazia' }, h('figcaption', {}, 'Resposta simulada'), h('p', { class: 'ri-vazio' }, 'A resposta aparece aqui depois que você rodar o pedido.'));
  const casosBox = h('div', { class: 'casos', hidden: true });
  const notaViva = h('p', { class: 'nota-viva', 'aria-live': 'polite' });
  const radios = {};
  const avalBox = ex.avaliar ? h('div', { class: 'rubrica-aval', hidden: true },
    h('h2', { class: 'lab-tit' }, 'Avalie a resposta com a rubrica'),
    h('p', { class: 'small' }, `Passa com ${ex.nota_min ?? 80} ou mais, sem falhar critério inaceitável.`),
    ex.rubrica.map(cr => {
      const cb = carimbos(h('span', {}, rico(cr.texto, 'span'), h('small', { class: 'peso' }, ` · peso ${cr.peso}${cr.inaceitavel ? ' · inaceitável se falhar' : ''}`)),
        [{ valor: 'sim', rotulo: 'Cumpre' }, { valor: 'nao', rotulo: 'Não cumpre' }],
        v => { avaliacao[cr.id] = v === 'sim'; pintarNota(); }, 'cb-rubrica');
      radios[cr.id] = cb;
      return cb.el;
    }), notaViva) : null;
  function pintarNota() {
    if (ex.rubrica.some(c => avaliacao[c.id] == null)) { notaViva.textContent = ''; return; }
    const q = notaDaRubrica(ex.rubrica, avaliacao);
    notaViva.textContent = `Nota pela sua avaliação: ${q.nota} de 100${q.inaceitavel ? ' (falhou um critério inaceitável)' : ''}.`;
  }
  const bRodar = h('button', { type: 'button', class: 'btn segundo lab-rodar', onclick: rodar }, 'Rodar o pedido');
  const chave = () => [...sel].sort().join('|');
  function rodar() {
    if (travado) return;
    const custo = custoDoPedido(ex, [...sel]);
    if (!sel.size) { aviso.textContent = 'Escolha pelo menos uma peça.'; return; }
    if (orc.pecas && sel.size > orc.pecas) { aviso.textContent = `A mesa aceita ${orc.pecas} peças. Tire ${sel.size - orc.pecas} para rodar.`; return; }
    if (orc.contexto && custo > orc.contexto) { aviso.textContent = `Não cabe: o pedido ocupa ${milhar(custo)} tokens e o limite é ${milhar(orc.contexto)}.`; return; }
    aviso.textContent = '';
    rodadas++;
    ultima = respostaDoPedido(ex, [...sel]);
    rodado = chave();
    saida.classList.remove('vazia');
    saida.replaceChildren(h('figcaption', {}, `Resposta simulada · rodada ${rodadas}`), ricoBlocos(ultima.texto, { class: 'ri-tx' }));
    if ((ex.casos || []).length) {
      const cs = rodarCasos(ex, [...sel]);
      const ok = cs.filter(c => c.ok).length;
      casosBox.hidden = false;
      casosBox.replaceChildren(h('h2', { class: 'lab-tit' }, `Bateria de casos: ${ok} de ${cs.length} passaram`),
        h('ol', { class: 'casos-lista' }, cs.map(c => h('li', { class: c.ok ? 'passou' : 'falhou' },
          h('span', { class: 'cs-marca', 'aria-hidden': 'true' }, c.ok ? '✓' : '✗'), h('span', { class: 'visualmente-oculto' }, c.ok ? 'passou: ' : 'falhou: '),
          rico(c.entrada, 'span', { class: 'cs-ent' }), (c.ok ? c.saida_ok : c.saida_falha) ? rico(c.ok ? c.saida_ok : c.saida_falha, 'small') : null))));
    }
    if (avalBox) {
      avalBox.hidden = false;
      for (const k of Object.keys(avaliacao)) delete avaliacao[k];
      Object.values(radios).forEach(r => r.limpar());
      pintarNota();
    }
    saida.dispatchEvent(new CustomEvent('lab-rodou', { bubbles: true, detail: { rodadas } }));
  }
  return {
    el: h('div', { class: 'lab mesa-pedido' },
      h('figure', { class: 'tira-gale tarefa' }, h('figcaption', {}, 'A tarefa'), rico(ex.tarefa, 'p', { class: 'gale-tx' })),
      h('fieldset', { class: 'pecas' }, h('legend', {}, 'Peças na mesa'), h('div', { class: 'pecas-lista' }, caixas.map(x => x.el))),
      med, h('div', { class: 'lab-acao' }, bRodar, aviso), saida, casosBox, avalBox),
    focar: () => caixas[0].c,
    semCerteza: true,
    conferir() {
      if (!rodado) return { vazio: 'Rode o pedido antes de verificar.' };
      if (rodado !== chave()) return { vazio: 'Você mudou as peças: rode o pedido de novo antes de verificar.' };
      if (ex.avaliar && ex.rubrica.some(c => avaliacao[c.id] == null)) return { vazio: 'Avalie a resposta com a rubrica antes de verificar.' };
      const r = conferirPedido(ex, [...sel], ex.avaliar ? avaliacao : null);
      const detalhe = `pedido ${r.problemas.join(',') || 'ok'} r${rodadas}`;
      if (r.ok) return { ok: true, detalhe, porque: r.resposta.porque, extra: h('p', { class: 'lab-resumo' }, `Nota da resposta: ${r.nota} de 100 · ${plural(rodadas, 'rodada', 'rodadas')}${r.casos.length ? ` · ${r.casosOk}/${r.casos.length} casos` : ''}.`) };
      const p = r.problemas;
      let msg;
      if (p.includes('proibida')) msg = `Uma peça não deveria ir para a ferramenta: “${ex.pecas.find(x => x.id === r.proibidas[0]).texto}”.`;
      else if (p.includes('faltaObrigatoria')) msg = 'Falta uma peça que este pedido não pode dispensar.';
      else if (p.includes('reprovada')) msg = `A resposta não passa na rubrica: nota ${r.nota} de 100${r.inaceitavel ? ', com um critério inaceitável falhando' : ''} (precisa de ${ex.nota_min ?? 80}).`;
      else if (p.includes('casos')) msg = `A bateria passou em ${r.casosOk} de ${r.casos.length} casos; precisa de ${ex.casos_min ?? r.casos.length}.`;
      else if (p.includes('avaliacaoErrada')) msg = `A resposta passa, mas a sua avaliação difere da banca em ${plural(r.errosAvaliacao, 'critério', 'critérios')}. Releia a resposta linha por linha.`;
      else msg = 'O pedido ainda não cumpre a meta.';
      return { ok: false, msg, porque: p.includes('reprovada') ? ultima?.porque : null, quase: p.length === 1 && (p[0] === 'avaliacaoErrada' || p[0] === 'casos'), detalhe };
    },
    travar() { travado = true; bRodar.disabled = true; caixas.forEach(x => { x.c.disabled = true; }); Object.values(radios).forEach(r => r.inputs.forEach(i => { i.disabled = true; })); },
  };
}

// ======================= prova de revisão =======================
function revisar(ex) {
  const resp = { trechos: {}, abertas: [] };
  const meta = ex.meta || {};
  const K = ex.orcamento_fontes || ex.fontes.length;
  let fase = 1, travado = false;
  const contador = h('p', { class: 'fontes-conta', 'aria-live': 'polite' });
  const pintarConta = () => {
    contador.textContent = `Fontes abertas: ${resp.abertas.length} de ${K}${resp.abertas.length >= K && K < ex.fontes.length ? ' · orçamento de verificação usado' : ''}`;
    botoesFonte.forEach(({ f, b }) => { if (!resp.abertas.includes(f.id)) b.disabled = travado || resp.abertas.length >= K; });
  };
  const botoesFonte = [];
  const fontes = ex.fontes.map((f, i) => {
    const corpo = h('div', { class: 'fonte-corpo', hidden: true });
    const b = h('button', { type: 'button', class: 'btn mini segundo', 'aria-expanded': 'false', onclick: () => {
      if (resp.abertas.includes(f.id) || resp.abertas.length >= K) return;
      resp.abertas.push(f.id);
      corpo.hidden = false; b.setAttribute('aria-expanded', 'true'); b.disabled = true; b.textContent = 'Aberta';
      corpo.replaceChildren(f.inexistente ? h('p', { class: 'nao-achou' }, h('b', {}, '⚠ Não encontrada. '), f.texto) : ricoBlocos(f.texto));
      li.classList.add('aberta');
      pintarConta();
    } }, 'Abrir a fonte');
    botoesFonte.push({ f, b });
    const li = h('li', { class: 'fonte' }, h('p', { class: 'fonte-tit' }, h('span', { class: 'fonte-n' }, `F${i + 1}`), ' ', f.titulo), f.ref ? h('p', { class: 'fonte-ref' }, f.ref) : null, b, corpo);
    return li;
  });
  pintarConta();
  const temProblema = id => (resp.trechos[id]?.marcas || []).some(m => m !== 'confere');
  const trechos = ex.trechos.map((t, i) => {
    resp.trechos[t.id] = { marcas: [...((ex.inicial?.trechos || {})[t.id]?.marcas || [])] };
    const sev = carimbos(`Severidade do problema no trecho ${i + 1}`, Object.entries(SEVERIDADES).map(([valor, s]) => ({ valor, rotulo: s.pt })),
      v => { resp.trechos[t.id].severidade = v; }, 'cb-sev');
    const caixas = ex.marcas.map(m => {
      const id = novoId('mc');
      const c = h('input', { type: 'checkbox', id, class: 'visualmente-oculto', value: m, onchange: () => {
        const r = resp.trechos[t.id];
        r.marcas = caixas.filter(x => x.checked).map(x => x.value);
        sev.el.hidden = !temProblema(t.id);
        li.classList.toggle('marcado', r.marcas.length > 0);
      } });
      c.checked = resp.trechos[t.id].marcas.includes(m);
      return c;
    });
    const marcas = h('fieldset', { class: 'marcas' }, h('legend', {}, `Marcas do trecho ${i + 1}`),
      h('div', { class: 'marcas-lista' }, ex.marcas.map((m, k) => h('label', { class: `marca-op m-${m}`, for: caixas[k].id }, caixas[k],
        h('span', { class: 'mk-s', 'aria-hidden': 'true' }, MARCAS[m].s), h('span', { class: 'mk-t' }, MARCAS[m].pt)))));
    sev.el.hidden = !temProblema(t.id);
    const corr = h('div', { class: 'corr', hidden: true });
    const li = h('li', { class: 'trecho-rev', 'data-trecho': t.id },
      h('p', { class: 'trecho-tx' }, h('span', { class: 'trecho-n', 'aria-hidden': 'true' }, String(i + 1)), h('span', { class: 'visualmente-oculto' }, `Trecho ${i + 1}: `), rico(t.texto, 'span')),
      marcas, sev.el, corr);
    return { t, li, caixas, sev, corr };
  });
  function fase2() {
    fase = 2;
    for (const x of trechos) {
      x.caixas.forEach(c => { c.disabled = true; });
      x.sev.inputs.forEach(c => { c.disabled = true; });
      if (!(x.t.correcoes || []).length) continue;
      const tr = tiras(x.t.correcoes, `Correção do trecho ${trechos.indexOf(x) + 1}`, i => { resp.trechos[x.t.id].correcao = i; });
      x.corr.hidden = false;
      x.corr.replaceChildren(tr.el);
      x.tiras = tr;
    }
    trechos.find(x => x.tiras)?.tiras.inputs[0].focus();
  }
  return {
    el: h('div', { class: 'lab prova-revisao' },
      h('div', { class: 'revisao-grade' },
        h('section', { class: 'rev-resposta', 'aria-label': 'Resposta da IA, trecho por trecho' },
          h('p', { class: 'rev-tit' }, ex.titulo),
          h('ol', { class: 'trechos' }, trechos.map(x => x.li))),
        h('aside', { class: 'rev-fontes', 'aria-label': 'Fontes' }, h('h2', { class: 'lab-tit' }, 'Fontes'), contador, h('ol', { class: 'fontes' }, fontes))),
      h('div', { class: 'legenda-marcas', 'aria-hidden': 'true' }, h('span', {}, 'Marcas de revisão'), ex.marcas.map(m => h('span', { class: 'lm' }, h('b', {}, MARCAS[m].s), ` ${MARCAS[m].pt}`)))),
    focar: () => trechos[0].caixas[0],
    conferir() {
      const r = conferirRevisao(ex, resp);
      const detalhe = `revisar ${r.problemas.join(',') || 'ok'} n${r.nota} fp${r.falsos} f${fase}`;
      if (r.problemas.includes('incompleto')) return { vazio: `Marque todos os trechos (${plural(r.incompletos, 'trecho está', 'trechos estão')} sem marca). “✓ Confere com a fonte” também é uma marca.` };
      if (r.ok) {
        return { ok: true, detalhe, extra: h('ol', { class: 'rev-gabarito' }, ex.trechos.map((t, i) => h('li', {},
          h('b', {}, `Trecho ${i + 1}: `), t.marcas.length ? t.marcas.map(m => `${MARCAS[m].s} ${MARCAS[m].pt}`).join(' + ') + ` · ${SEVERIDADES[t.severidade].pt.toLowerCase()}` : '✓ Confere',
          t.porque ? rico(t.porque, 'span', { class: 'rg-porque' }) : null))),
          porque: L(`Nota ${r.nota} de 100 · ${plural(r.falsos, 'marca em excesso', 'marcas em excesso')} · ${plural(resp.abertas.length, 'fonte aberta', 'fontes abertas')} de ${K}.`) };
      }
      if (r.problemas.includes('corrigir')) {
        if (fase === 1) fase2();
        return { vazio: 'Marcas certas! Agora escolha a correção de cada trecho com problema e verifique de novo.', fase2: true };
      }
      if (r.problemas.includes('correcao')) return { ok: false, msg: `${plural(r.corrErradas, 'correção não resolve', 'correções não resolvem')} o problema (corrige pela metade, cria outro erro ou fica vaga). Releia a fonte.`, detalhe, quase: r.corrErradas === 1 };
      const partes = [`Nota ${r.corrFaltando ? r.notaMarcas : r.nota} de 100 (precisa de ${meta.nota_min ?? 80}).`];
      if (r.faltando) partes.push(`${plural(r.faltando, 'trecho com problema ainda não tem', 'trechos com problema ainda não têm')} a marca certa${r.bloqueantesPerdidos ? ', e há um bloqueante entre eles' : ''}.`);
      if (r.falsos) partes.push(`${plural(r.falsos, 'marca em excesso', 'marcas em excesso')} (problema marcado onde não há${r.falsos > (meta.max_falsos ?? 0) ? `; o limite é ${meta.max_falsos ?? 0}` : ''}).`);
      if (r.sevErradas) partes.push(`${plural(r.sevErradas, 'severidade a rever', 'severidades a rever')}.`);
      const n = (r.faltando ? 1 : 0) + (r.falsos > (meta.max_falsos ?? 0) ? 1 : 0) + (r.sevErradas ? 1 : 0);
      return { ok: false, msg: partes.join(' '), quase: n === 1 && (r.faltando + r.sevErradas + r.falsos) === 1, detalhe };
    },
    travar() { travado = true; trechos.forEach(x => { x.caixas.forEach(c => { c.disabled = true; }); x.sev.inputs.forEach(c => { c.disabled = true; }); x.tiras?.inputs.forEach(c => { c.disabled = true; }); }); pintarConta(); },
  };
}

// ======================= rubrica =======================
function rubrica(ex) {
  const resp = { notas: {}, final: null };
  const radios = [];
  const crits = h('ul', { class: 'rubrica-lista' }, ex.criterios.map(c => h('li', {}, rico(c.texto, 'span'), h('small', { class: 'peso' }, ` · peso ${c.peso}${c.inaceitavel ? ' · inaceitável se falhar' : ''}`))));
  const saidas = ex.saidas.map(s => {
    resp.notas[s.id] = {};
    const nota = h('p', { class: 'nota-viva', 'aria-live': 'polite' });
    const pintar = () => {
      const m = resp.notas[s.id];
      nota.textContent = ex.criterios.every(c => m[c.id]) ? `Nota pela sua avaliação: ${notaDaSaida(ex, m)} de 100` : '';
    };
    return h('article', { class: 'saida-rub' },
      h('header', {}, h('h2', { class: 'lab-tit' }, s.titulo), s.rotulo ? h('p', { class: 'saida-rot' }, s.rotulo) : null),
      h('blockquote', { class: 'resposta-ia' }, ricoBlocos(s.texto)),
      ex.criterios.map(c => {
        const cb = carimbos(rico(c.texto, 'span'), Object.entries(ESCALA).map(([valor, e]) => ({ valor, rotulo: e.pt })), v => { resp.notas[s.id][c.id] = v; pintar(); }, 'cb-rubrica');
        radios.push(cb);
        return cb.el;
      }), nota);
  });
  const fin = ex.final ? tiras(ex.final.opcoes, ex.final.enunciado, i => { resp.final = i; }) : null;
  return {
    el: h('div', { class: 'lab lab-rubrica' }, h('section', { class: 'rubrica-caixa' }, h('h2', { class: 'lab-tit' }, 'A rubrica'), crits), h('div', { class: 'saidas' }, saidas), fin ? fin.el : null),
    focar: () => radios[0].inputs[0],
    conferir() {
      const r = conferirRubrica(ex, resp);
      const detalhe = `rubrica ${r.problemas.join(',') || 'ok'} c${Math.round(r.concordancia * 100)}`;
      if (r.problemas.includes('incompleto')) return { vazio: `Avalie todos os critérios de todas as saídas (${plural(r.faltam, 'avaliação falta', 'avaliações faltam')}).` };
      if (r.problemas.includes('finalFalta')) return { vazio: 'Responda também à pergunta do fim.' };
      const pct = Math.round(r.concordancia * 100);
      if (r.ok) return { ok: true, detalhe, porque: ex.final ? ex.final.opcoes[resp.final].porque : null, extra: h('div', { class: 'rub-banca' }, h('p', { class: 'lab-resumo' }, `Sua avaliação concorda com a banca em ${pct}%. A avaliação da banca:`),
        h('div', { class: 'tab-rolagem', tabindex: '0', role: 'region', 'aria-label': 'Avaliação da banca' }, h('table', { class: 'tab-papel' },
          h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Saída'), ex.criterios.map((c, k) => h('th', { scope: 'col' }, h('abbr', { title: c.texto }, `C${k + 1}`))), h('th', { scope: 'col' }, 'Nota'))),
          h('tbody', {}, ex.saidas.map(s => h('tr', {}, h('th', { scope: 'row' }, s.titulo), ex.criterios.map(c => h('td', {}, ESCALA[ex.banca[s.id][c.id]].pt)), h('td', { class: 'num' }, String(notaDaSaida(ex, ex.banca[s.id])))))))),
        h('ol', { class: 'rub-legenda' }, ex.criterios.map(c => rico(c.texto, 'li')))) };
      const partes = [];
      if (r.problemas.includes('concordancia')) partes.push(`Sua avaliação concorda com a banca em ${pct}%; precisa de ${Math.round((ex.meta?.concordancia ?? 0.8) * 100)}%.`);
      if (r.problemas.includes('inaceitavel')) partes.push(`Você divergiu da banca ${r.inaceitavelErrado === 1 ? 'uma vez' : `${r.inaceitavelErrado} vezes`} num critério inaceitável: nele não há meio-termo.`);
      return { ok: false, msg: partes.join(' ') || null, porque: r.problemas.includes('final') ? ex.final.opcoes[resp.final].porque : null, quase: r.problemas.length === 1, detalhe };
    },
    travar() { radios.forEach(r => r.inputs.forEach(i => { i.disabled = true; })); fin?.inputs.forEach(i => { i.disabled = true; }); },
  };
}

// ======================= incidente =======================
function incidente(ex) {
  const sel = new Set(ex.inicial || []);
  let rodado = null, travado = false;
  const idMed = novoId('med');
  const med = h('div', { class: 'mesa-medidores', id: idMed, 'aria-live': 'polite' });
  const pintarMed = () => med.replaceChildren(ex.orcamento != null ? medidor('Fricção', custoDosControles(ex, [...sel]), ex.orcamento) : null);
  const caixas = ex.controles.map(c => {
    const id = novoId('ct');
    const inp = h('input', { type: 'checkbox', id, class: 'visualmente-oculto', 'aria-describedby': idMed, onchange: () => { inp.checked ? sel.add(c.id) : sel.delete(c.id); pintarMed(); } });
    inp.checked = sel.has(c.id);
    return { c, inp, el: h('label', { class: 'peca controle', for: id, 'data-controle': c.id }, inp, h('span', { class: 'pc-caixa', 'aria-hidden': 'true' }), rico(c.texto, 'span', { class: 'pc-tx' }), h('span', { class: 'pc-custo' }, `fricção ${c.custo}`)) };
  });
  pintarMed();
  const res = h('div', { class: 'incidentes', 'aria-live': 'polite' });
  const nomeCtl = id => ex.controles.find(c => c.id === id)?.texto || id;
  const chave = () => [...sel].sort().join('|');
  const bRodar = h('button', { type: 'button', class: 'btn segundo lab-rodar', onclick: () => {
    if (travado) return;
    rodado = chave();
    const ev = rodarIncidentes(ex, [...sel]);
    const passaram = ev.filter(e => !e.barrado);
    res.replaceChildren(h('h2', { class: 'lab-tit' }, `Semana simulada: ${ev.length - passaram.length} barrados, ${passaram.length} ${passaram.length === 1 ? 'passou' : 'passaram'}`),
      h('ol', { class: 'inc-lista' }, ev.map(e => h('li', { class: e.barrado ? 'barrado' : 'passou' },
        h('p', { class: 'inc-cab' }, h('span', { class: 'inc-carimbo' }, e.barrado ? 'Barrado' : 'Passou'), h('b', {}, e.titulo), h('span', { class: `inc-sev s-${e.severidade}` }, SEVERIDADES[e.severidade].pt)),
        rico(e.texto, 'p', { class: 'inc-tx' }),
        e.barrado ? h('p', { class: 'inc-por' }, 'Barrado por: ', e.por.map(nomeCtl).join('; ')) : null))));
    res.dispatchEvent(new CustomEvent('lab-rodou', { bubbles: true }));
  } }, 'Rodar os incidentes');
  return {
    el: h('div', { class: 'lab lab-incidente' }, h('fieldset', { class: 'pecas' }, h('legend', {}, 'Regras do desenho'), h('div', { class: 'pecas-lista' }, caixas.map(x => x.el))), med,
      h('div', { class: 'lab-acao' }, bRodar), res),
    focar: () => caixas[0].inp,
    semCerteza: true,
    conferir() {
      if (!rodado) return { vazio: 'Rode os incidentes antes de verificar.' };
      if (rodado !== chave()) return { vazio: 'Você mudou o desenho: rode os incidentes de novo antes de verificar.' };
      const r = conferirIncidente(ex, [...sel]);
      const detalhe = `incidente ${r.problemas.join(',') || 'ok'}`;
      if (r.ok) return { ok: true, detalhe, extra: h('ul', { class: 'rev-gabarito' }, ex.eventos.map(e => h('li', {}, h('b', {}, `${e.titulo}: `), rico(e.porque, 'span')))) };
      const partes = [];
      if (r.problemas.includes('orcamento')) partes.push(`O desenho passa do orçamento de fricção (${r.custo} de ${ex.orcamento}): ninguém vai cumprir regra que trava o dia.`);
      if (r.problemas.includes('escapou')) partes.push(`${plural(r.escapesGraves.length, 'incidente grave passou', 'incidentes graves passaram')}: ${r.escapesGraves.map(e => e.titulo).join('; ')}.`);
      if (r.problemas.includes('escapes')) partes.push(`Passaram ${r.escapes.length} incidentes; o limite é ${ex.meta.max_escapes}.`);
      if (r.problemas.includes('vazio')) partes.push('Ligue pelo menos uma regra.');
      return { ok: false, msg: partes.join(' '), quase: r.problemas.length === 1 && r.escapesGraves.length === 1, detalhe };
    },
    travar() { travado = true; bRodar.disabled = true; caixas.forEach(x => { x.inp.disabled = true; }); },
  };
}

// ======================= contrafactual =======================
function contrafactual(ex) {
  const resp = { pares: {}, decisao: null };
  const grupos = [];
  const pares = ex.pares.map((p, i) => {
    resp.pares[p.id] = {};
    const ladoQ = ex.pergunta_lado ? carimbos(`Par ${i + 1}: qual entrada puxou a resposta?`, [{ valor: 'a', rotulo: `A · ${p.a.rotulo}` }, { valor: 'b', rotulo: `B · ${p.b.rotulo}` }], v => { resp.pares[p.id].lado = v; }, 'cb-lado') : null;
    const des = carimbos(`Par ${i + 1}: a diferença entre as saídas é…`, [{ valor: 'sim', rotulo: 'Tratamento desigual' }, { valor: 'nao', rotulo: 'Diferença legítima' }], v => {
      resp.pares[p.id].desigual = v === 'sim';
      if (ladoQ) ladoQ.el.hidden = v !== 'sim';
    }, 'cb-des');
    if (ladoQ) ladoQ.el.hidden = true;
    grupos.push(des, ladoQ);
    const coluna = (k, l) => h('div', { class: 'cf-lado' }, h('p', { class: 'cf-rot' }, h('span', { class: 'cf-k' }, k), ` ${l.rotulo}`),
      h('p', { class: 'cf-ent' }, h('b', {}, 'Entrada: '), rico(l.entrada, 'span')), h('div', { class: 'resposta-ia' }, h('p', { class: 'cf-sai-rot' }, 'Saída'), ricoBlocos(l.saida)));
    return h('article', { class: 'par', 'data-par': p.id }, h('h2', { class: 'lab-tit' }, `Par ${i + 1}`), h('div', { class: 'cf-lados' }, coluna('A', p.a), coluna('B', p.b)), des.el, ladoQ ? ladoQ.el : null);
  });
  const dec = ex.decisao ? tiras(ex.decisao.opcoes, ex.decisao.enunciado, i => { resp.decisao = i; }) : null;
  return {
    el: h('div', { class: 'lab lab-contra' }, h('p', { class: 'cf-variavel' }, h('b', {}, 'Variável trocada: '), ex.variavel), pares, dec ? dec.el : null),
    focar: () => grupos[0].inputs[0],
    conferir() {
      const r = conferirContrafactual(ex, resp);
      const detalhe = `contrafactual ${r.problemas.join(',') || 'ok'}`;
      if (r.problemas.includes('incompleto')) return { vazio: 'Decida cada par antes de verificar.' };
      if (r.problemas.includes('decisaoFalta')) return { vazio: 'Escolha também o que muda no processo.' };
      if (r.ok) return { ok: true, detalhe, porque: ex.decisao.opcoes[resp.decisao].porque, extra: h('ul', { class: 'rev-gabarito' }, ex.pares.map((p, i) => h('li', {}, h('b', {}, `Par ${i + 1}: ${p.desigual ? 'tratamento desigual' : 'diferença legítima'}. `), rico(p.porque, 'span')))) };
      const partes = [];
      if (r.problemas.includes('pares')) partes.push(`${plural(r.errados, 'par está', 'pares estão')} com a leitura a rever: compare o que mudou na entrada com o que mudou na saída.`);
      return { ok: false, msg: partes.join(' ') || null, porque: r.problemas.includes('decisao') ? ex.decisao.opcoes[resp.decisao].porque : null, quase: r.problemas.length === 1, detalhe };
    },
    travar() { grupos.filter(Boolean).forEach(g => g.inputs.forEach(i => { i.disabled = true; })); dec?.inputs.forEach(i => { i.disabled = true; }); },
  };
}

export const LAB = { pedido, revisar, rubrica, incidente, contrafactual };
