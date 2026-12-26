// Sobreposição de texto com figuras e carimbos, nas telas que a crítica apontou (r4): o carimbo de certeza do retorno,
// a fita do fim de mundo, os rótulos dos atos no mapa, o cabeçalho e a assinatura do certificado, o placar do parecer,
// o botão da luz UV, o carimbo do incidente e a folha da fonte no celular. Em PT e EN, no computador e no iPhone 13.
// Texto: as caixas das linhas de texto (Range), não a caixa do elemento. Figura (img): só conta o pixel opaco da arte
// dentro da interseção, não o retângulo transparente em volta. Rodada 7: em cada tela visitada, nenhum texto ou botão sai
// do contêiner pelos lados (estouro horizontal), e o leitor de fonte do computador é medido em 800, 1280 e 1600 px.
// Rodada 8: em cada tela, a composição (nenhuma linha começa com "·", nenhuma palavra de uma letra pendurada, moeda presa
// ao número) e o ícone de cada caneta com pelo menos 16 px. Uso: node testes/sobreposicao.mjs http://localhost:8765/
import { createRequire } from 'module';
import { C, responder, responderLab, usarIdioma, LAB } from './ajudante.mjs';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const BASE = (process.argv[2] || 'http://localhost:8765/').replace(/\/?$/, '/');
let falhas = 0, oks = 0;
const ok = (c, m) => { if (c) oks++; else { falhas++; console.log('  FALHOU:', m); } };
const dia = 86400000;
const est = ids => JSON.stringify({ v: 1, ajustes: { sons: false, metricas: false }, licoes: {}, dias: [], meta: { porSemana: 3 }, revisao: {}, revisoes: [], antesVisto: true, diagnostico: false, xp: 40 * ids.length,
  missoes: Object.fromEntries(ids.map(id => [id, { etapas: { 0: { pista: 0, demo: false } }, transf: null, concluida: true, concluidaEm: Date.now() - dia, passo: 0, previsoes: {}, erros: [] }])) });

// no navegador: as caixas das linhas de texto de um elemento e a parte opaca de uma figura numa interseção
const MEDIR = () => {
  window.__caixasTexto = el => {
    const out = []; const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n; (n = w.nextNode());) {
      if (!n.textContent.trim()) continue;
      const pai = n.parentElement; if (!pai.offsetParent && getComputedStyle(pai).position !== 'fixed') continue;
      if (getComputedStyle(pai).visibility === 'hidden') continue;
      const r = document.createRange(); r.selectNodeContents(n);
      for (const c of r.getClientRects()) if (c.width > 1 && c.height > 1) out.push({ l: c.left, t: c.top, r: c.right, b: c.bottom });
    }
    return out;
  };
  window.__linhas = el => new Set(window.__caixasTexto(el).map(c => Math.round((c.t + c.b) / 2 / 6))).size;
  window.__cruza = (a, b) => { const l = Math.max(a.l, b.l), t = Math.max(a.t, b.t), r = Math.min(a.r, b.r), bb = Math.min(a.b, b.b); return r - l > 1 && bb - t > 1 ? { l, t, r, b: bb } : null; };
  // estouro horizontal: linhas de texto fora da tela ou de um ancestral que recorta (overflow ≠ visible),
  // e botões com o texto maior que a própria caixa (nowrap cortado)
  window.__estouros = () => {
    const ruins = [], W = document.documentElement.clientWidth;
    const oculto = e => e.closest('.visualmente-oculto, [hidden], [aria-hidden="true"] .visualmente-oculto');
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n; (n = w.nextNode());) {
      if (!n.textContent.trim()) continue;
      const pai = n.parentElement; if (oculto(pai)) continue;
      const cs = getComputedStyle(pai); if (cs.visibility === 'hidden' || (!pai.offsetParent && cs.position !== 'fixed')) continue;
      const r = document.createRange(); r.selectNodeContents(n);
      for (const c of r.getClientRects()) {
        if (c.width < 2 || c.height < 2) continue;
        let fora = null;
        let trilho = false;
        for (let a = pai; !fora && a && a !== document.body; a = a.parentElement) {
          const ca = getComputedStyle(a); if (ca.overflowX === 'visible') continue;
          // escondido para a vista (padrão visualmente-oculto) ou trilho de rolagem lateral de propósito (leque com scroll-snap)
          if (a.clientWidth <= 2 || a.clientHeight <= 2 || (ca.clip && ca.clip !== 'auto')) { fora = 'oculto'; break; }
          if (ca.scrollSnapType && ca.scrollSnapType !== 'none') { trilho = true; break; }
          const A = a.getBoundingClientRect(), esq = A.left + a.clientLeft, dir = esq + a.clientWidth;
          if (c.right > dir + 1 || c.left < esq - 1) fora = `${a.className || a.tagName} (${Math.round(c.left)}–${Math.round(c.right)} / ${Math.round(esq)}–${Math.round(dir)})`;
        }
        if (fora === 'oculto' || trilho) break;
        if (!fora && (c.right > W + 1 || c.left < -1)) fora = `tela (${Math.round(c.left)}–${Math.round(c.right)} de ${W})`;
        if (fora) { ruins.push(`"${n.textContent.trim().slice(0, 24)}" sai de ${fora}`); break; }
      }
    }
    for (const b of document.querySelectorAll('button, .btn, a.btn, label.cz, .fonte-aba')) {
      if (!b.offsetParent || oculto(b) || getComputedStyle(b).visibility === 'hidden') continue;
      if (b.scrollWidth > b.clientWidth + 2 && getComputedStyle(b).overflowX !== 'visible' || b.getBoundingClientRect().right > W + 1) ruins.push(`botão "${b.textContent.trim().slice(0, 24)}" estoura (${b.scrollWidth} > ${b.clientWidth})`);
    }
    return ruins;
  };
  // composição (rodada 8): nenhuma linha começa com o separador "·"; nenhuma palavra de uma letra (com ou sem aspas
  // antes, como "“O") fica no fim da linha longe da seguinte; moeda, "art.", "§" e "nº" não se separam do número por
  // espaço comum; o ícone de cada caneta (.mk-s) tem pelo menos 16 px de largura (não é espremido pelo rótulo).
  window.__tipografia = () => {
    const ruins = [];
    const bloco = e => { for (let a = e; a; a = a.parentElement) if (!/^inline/.test(getComputedStyle(a).display)) return a; return document.body; };
    const caixa = (n, i) => { const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + 1); return [...r.getClientRects()].find(c => c.width > 0) || null; };
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let ant = null; // último caractere visível: { n, i, blk }
    for (let n; (n = w.nextNode());) {
      const pai = n.parentElement;
      if (!n.data.trim() || pai.closest('.visualmente-oculto, [hidden], code, pre, textarea, script, style')) continue;
      const cs = getComputedStyle(pai); if (cs.visibility === 'hidden' || (!pai.offsetParent && cs.position !== 'fixed')) continue;
      const blk = bloco(pai), d = n.data;
      const trecho = () => `"${(d.slice(0, 40)).trim()}"`;
      if (/(?:[A-Z]{0,3}\$|€|£|\bart\.|\bArt\.|§|\bnº) \d/.test(d)) ruins.push(`espaço comum entre o símbolo e o número em ${trecho()}`);
      for (let i = 0; i < d.length; i++) {
        if (/\s/.test(d[i])) continue;
        if (d[i] === '·') {
          const c = caixa(n, i), pc = ant && ant.blk === blk ? caixa(ant.n, ant.i) : null;
          if (c && pc && c.top >= pc.bottom - 2) ruins.push(`linha começa com "·" em ${trecho()}`);
        }
        // palavra de uma letra: início do texto, ou depois de espaço/aspas/parêntese, e seguida de espaço
        const antes = i > 0 ? d[i - 1] : (ant && ant.blk === blk ? 'x' : ' ');
        if (/[\p{L}\d]/u.test(d[i]) && /[\s“"‘«(\[—–]/.test(antes) && /[ \u00a0]/.test(d[i + 1] || '') && /\S/.test(d[i + 2] || '')) {
          const c = caixa(n, i), prox = caixa(n, i + 2);
          if (c && prox && prox.top >= c.bottom - 2) ruins.push(`"${d.slice(Math.max(0, i - 6), i + 1).trim()}" pendurado no fim da linha em ${trecho()}`);
        }
        ant = { n, i, blk };
      }
    }
    for (const m of document.querySelectorAll('.mk-s')) {
      if (!m.offsetParent || m.closest('[hidden]')) continue;
      const larg = m.getBoundingClientRect().width;
      if (larg < 16) ruins.push(`ícone da caneta "${m.parentElement.textContent.trim().slice(0, 24)}" com ${Math.round(larg)} px (mínimo 16)`);
    }
    // e o rótulo da caneta termina antes da ponta (os 12 px do bico cortado por clip-path)
    for (const c of document.querySelectorAll('.caneta')) {
      const t = c.querySelector('.mk-t'); if (!c.offsetParent || !t) continue;
      const sobra = c.getBoundingClientRect().right - 12 - t.getBoundingClientRect().right;
      if (sobra < -1 || t.scrollWidth > t.clientWidth + 1) ruins.push(`rótulo da caneta "${t.textContent.trim().slice(0, 24)}" entra na ponta (${Math.round(sobra)} px)`);
    }
    return [...new Set(ruins)];
  };
  window.__opaco = (img, q) => {
    // fração de pixels opacos da arte dentro do retângulo q (coordenadas da tela)
    const R = img.getBoundingClientRect(); const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(R.width)); cv.height = Math.max(1, Math.round(R.height));
    const g = cv.getContext('2d'); g.drawImage(img, 0, 0, cv.width, cv.height);
    const x = Math.max(0, Math.floor(q.l - R.left)), y = Math.max(0, Math.floor(q.t - R.top)), w = Math.min(cv.width - x, Math.ceil(q.r - q.l)), h = Math.min(cv.height - y, Math.ceil(q.b - q.t));
    if (w < 1 || h < 1) return 0;
    const d = g.getImageData(x, y, w, h).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 60) n++;
    return n;
  };
};
// texto (seletor) × obstáculo (seletor): nenhuma linha de texto cruza o obstáculo (img: nenhum pixel opaco)
async function semCruzar(p, txt, obs, rot, { caixa = false } = {}) {
  // caixa: compara a caixa inteira do elemento de texto (uma fita, uma etiqueta), não só as linhas de texto
  const r = await p.evaluate(([txt, obs, caixa]) => {
    const T = [...document.querySelectorAll(txt)], O = [...document.querySelectorAll(obs)].filter(e => e.getBoundingClientRect().width);
    if (!T.length || !O.length) return { falta: `${T.length} texto(s), ${O.length} obstáculo(s)` };
    const ruins = [];
    for (const t of T) for (const c of (caixa ? [(R => ({ l: R.left, t: R.top, r: R.right, b: R.bottom }))(t.getBoundingClientRect())] : window.__caixasTexto(t))) for (const o of O) {
      if (o.contains(t) || t.contains(o)) continue;
      const R = o.getBoundingClientRect(); const q = window.__cruza(c, { l: R.left, t: R.top, r: R.right, b: R.bottom });
      if (!q) continue;
      if (o.tagName === 'IMG') { const n = window.__opaco(o, q); if (n > 3) ruins.push(`${t.textContent.trim().slice(0, 30)} × arte (${n} px)`); }
      else ruins.push(`${t.textContent.trim().slice(0, 30)} × ${o.textContent.trim().slice(0, 20) || o.className}`);
    }
    return { ruins };
  }, [txt, obs, caixa]);
  if (r.falta) return ok(false, `${rot}: não achei ${r.falta}`);
  ok(!r.ruins.length, `${rot}: ${r.ruins.slice(0, 3).join(' | ')}`);
}
async function semEstouro(p, rot) {
  const r = await p.evaluate(() => window.__estouros());
  ok(!r.length, `${rot}: estouro horizontal: ${r.slice(0, 3).join(' | ')}`);
  const tp = await p.evaluate(() => window.__tipografia());
  ok(!tp.length, `${rot}: composição: ${tp.slice(0, 4).join(' | ')}`);
}
async function umaLinha(p, sel, rot) {
  const r = await p.evaluate(sel => [...document.querySelectorAll(sel)].filter(e => e.getBoundingClientRect().width).map(e => [e.textContent.trim(), window.__linhas(e)]), sel);
  ok(r.length > 0, `${rot}: nada em ${sel}`);
  for (const [t, n] of r) ok(n === 1, `${rot}: "${t}" ocupa ${n} linhas`);
}

// o leitor de fonte do revisar, aberto em cada fonte do orçamento.
// Computador: "Fechar a fonte" inteiro dentro do leitor e o título com pelo menos 60% da largura dele.
// Celular: folha de baixo com a altura do conteúdo (teto de 55%), "Fechar ×" à direita, o filete do timbrado fora do selo
// e, ao tocar num trecho com a folha aberta, as 8 canetas visíveis acima dela.
async function leitorFonte(p, pre, celular) {
  const n = await p.locator('.fonte-aba').count();
  let abertas = 0;
  for (let i = 0; i < n; i++) {
    if (await p.locator('.fonte-aba').nth(i).isDisabled()) continue;
    await p.locator('.fonte-aba').nth(i).click(); await p.locator('.fonte-leitor:not([hidden])').waitFor(); await p.waitForTimeout(350); abertas++;
    const F = `${pre} fonte F${i + 1}`;
    const r = await p.evaluate(() => {
      const el = document.querySelector('.fonte-leitor'), R = x => { const q = x.getBoundingClientRect(); return { l: q.left, t: q.top, r: q.right, b: q.bottom, w: q.width, h: q.height }; };
      const L = R(el), B = R(el.querySelector('.lab-voltar')), T = R(el.querySelector('.fonte-tit')), cab = R(el.querySelector('.fonte-cab')), selo = R(el.querySelector('.fonte-tit .fonte-n'));
      const tr = [...document.querySelectorAll('.trecho-rev:not([hidden]) .trecho-tx')][0].getBoundingClientRect();
      return { L, B, T, cab, selo, h: innerHeight, cheia: el.scrollHeight > el.clientHeight + 1, botaoCorta: el.querySelector('.lab-voltar').scrollWidth > el.querySelector('.lab-voltar').clientWidth + 1,
        tr: [tr.top, tr.bottom], fim: [...el.children].pop().getBoundingClientRect().bottom, cls: el.className, txt: el.textContent, botao: el.querySelector('.lab-voltar').innerText.trim() };
    });
    ok(r.B.r <= r.L.r + 1 && r.B.l >= r.L.l - 1 && !r.botaoCorta, `${F}: "${r.botao}" sai do leitor (${Math.round(r.B.l)}–${Math.round(r.B.r)} / ${Math.round(r.L.l)}–${Math.round(r.L.r)})`);
    ok(r.T.w >= r.L.w * .6, `${F}: título espremido (${Math.round(r.T.w)} de ${Math.round(r.L.w)} px)`);
    ok(!/the\S|a\Sfonte|Fechara|Closethe/.test(r.botao.replace(/\s+/g, ' ')) && /^(Fechar|Close)\b/.test(r.botao), `${F}: texto do botão "${r.botao}"`);
    ok(/\bfl-(timbrado|recorte|fita|ata)\b/.test(r.cls), `${F}: a folha tem o papel da fonte (${r.cls})`);
    ok(!/\bnull\b|undefined|NaN/.test(r.txt), `${F}: sem null/undefined no leitor`);
    await semEstouro(p, `${F} aberta`);
    if (celular) {
      ok(Math.abs(r.L.b - r.h) < 2 && r.L.h <= r.h * .55 + 2, `${F}: folha de baixo com teto de 55% (topo ${Math.round(r.L.t)}, altura ${Math.round(r.L.h)} de ${r.h})`);
      ok(r.cheia ? r.L.h >= r.h * .54 : r.L.b - r.fim <= 40, `${F}: folha pela altura do conteúdo (${Math.round(r.L.b - r.fim)} px de papel vazio no pé)`);
      ok(r.B.r >= r.L.r - 16, `${F}: "Fechar ×" encostado à direita (${Math.round(r.B.r)} de ${Math.round(r.L.r)})`);
      ok(r.B.t - r.L.t < 40, `${F}: "Fechar" no cabeçalho da folha (${Math.round(r.B.t - r.L.t)} px do topo)`);
      if (/fl-timbrado/.test(r.cls)) ok(r.selo.b <= r.cab.b - 3, `${F}: filete do timbrado passa pelo selo (selo até ${Math.round(r.selo.b)}, filete em ${Math.round(r.cab.b - 2)})`);
      ok(r.tr[0] >= 0 && r.tr[1] <= r.L.t, `${F}: o trecho 1 visível acima da folha (${r.tr.map(Math.round)} / folha em ${Math.round(r.L.t)})`);
      await p.locator('.trecho-rev:not([hidden]) .trecho-tx').first().click(); await p.waitForTimeout(400);
      const q = await p.evaluate(() => { const top = document.querySelector('.fonte-leitor').getBoundingClientRect().top; const ps = [...document.querySelectorAll('.trecho-rev.selecionado .caneta')].map(e => e.getBoundingClientRect()); return { top, n: ps.length, vis: ps.filter(x => x.top >= 0 && x.bottom <= top).length }; });
      ok(q.n === 8 && q.vis === q.n, `${F}: com a folha aberta, ${q.vis} de ${q.n} canetas visíveis acima dela (folha em ${Math.round(q.top)})`);
      await semEstouro(p, `${F} + trecho 1`);
      await p.locator('.trecho-rev.selecionado .trecho-tx').click(); await p.waitForTimeout(200);
    }
    await p.locator('.fonte-leitor .lab-voltar').click(); await p.waitForTimeout(150);
  }
  ok(abertas > 0, `${pre} fonte: nenhuma fonte aberta`);
}

const b = await chromium.launch();
for (const [disp, o] of [['computador', { viewport: { width: 1280, height: 900 } }], ['celular', devices['iPhone 13']]]) {
  for (const lang of ['pt', 'en']) {
    usarIdioma(lang);
    const ctx = await b.newContext({ ...o, locale: lang === 'en' ? 'en-US' : 'pt-BR', reducedMotion: 'reduce' });
    await ctx.addInitScript(MEDIR);
    const p = await ctx.newPage();
    const pre = `${disp} ${lang}`;
    const ir = async (estado, hash, carimbo = 0) => {
      await p.goto(BASE + '404.html');
      await p.evaluate(([s, l, c]) => { localStorage.setItem('lynx-ai:v1', s); localStorage.setItem('code-fauna-idioma', l); if (c) sessionStorage.setItem('lynx-ai:carimbo', String(c)); }, [estado, lang, carimbo]);
      await p.goto(`${BASE}?s=${Date.now()}${hash}`); await p.locator('main h1, .foco-corpo h1, .pagina-cert h1').first().waitFor(); await p.waitForTimeout(400);
    };
    const btn = () => p.locator('.piso-botoes .btn').last();

    // mapa (computador): os rótulos dos atos livres do Caio e da Lynx
    if (disp === 'computador') {
      for (const carimbo of [0, 5]) {
        await ir(est(C.ordem.slice(0, 15)), '#/', carimbo); await p.locator('.mapa').scrollIntoViewIfNeeded(); await p.waitForTimeout(600);
        await semCruzar(p, '.mr-ato', '.bicho-cena.so-pc, .lynx-cena', `${pre} mapa (carimbo ${carimbo}): ato × bichos`);
        await semEstouro(p, `${pre} mapa (carimbo ${carimbo})`);
      }
    }

    // retorno de acerto com "acho que sim": o carimbo numa linha, sem tocar em "Ver as outras opções"
    {
      const m0 = C.ordem[0], ex = C.missoes[m0].etapas[0];
      const s = JSON.parse(est([])); s.missoes[m0] = { etapas: {}, passo: 1, previsoes: {}, erros: [] };
      await ir(JSON.stringify(s), `#/missao/${m0}`);
      await semEstouro(p, `${pre} lição, primeira etapa`);
      await responder(p, ex, true); await p.locator('.certeza label.cz-2').click(); await p.locator('.b-verificar').click(); await p.locator('.retorno.ok').waitFor(); await p.waitForTimeout(300);
      await semEstouro(p, `${pre} retorno de acerto`);
      if (disp === 'celular') {
        await umaLinha(p, '.certeza .cz:has(input:checked)', `${pre} retorno: carimbo de certeza`);
        await semCruzar(p, '.ver-outras', '.certeza .cz:has(input:checked)', `${pre} retorno: link × carimbo`);
        await semCruzar(p, '.certeza .cz:has(input:checked)', '.ver-outras', `${pre} retorno: carimbo × link`);
      }
    }

    // cada laboratório, antes e depois de rodar: nada sai do contêiner pelos lados.
    // incidente aprovado: o título de cada cartão livre do carimbo PASSOU/BARRADO.
    // revisar: o leitor de fonte (computador: botão inteiro e título largo; celular: folha de baixo pelo conteúdo)
    const labs = {};
    for (const id of C.ordem) C.missoes[id].etapas.forEach((e, k) => { if (LAB.includes(e.tipo) && !labs[e.tipo]) labs[e.tipo] = { id, k }; });
    for (const tipo of Object.keys(labs)) {
      const { id, k } = labs[tipo];
      const s = JSON.parse(est(C.ordem.slice(0, C.ordem.indexOf(id)))); s.missoes[id] = { etapas: {}, passo: k + 1, previsoes: {}, erros: [] };
      await ir(JSON.stringify(s), `#/missao/${id}`);
      await semEstouro(p, `${pre} ${tipo}`);
      if (tipo === 'revisar') { await leitorFonte(p, pre, disp === 'celular'); await ir(JSON.stringify(s), `#/missao/${id}`); }
      await responderLab(p, C.missoes[id].etapas[k], true); await p.locator('.b-verificar').click(); await p.locator('.retorno.ok').waitFor({ timeout: 5000 }).catch(() => {}); await p.waitForTimeout(500);
      await semEstouro(p, `${pre} ${tipo} aprovado`);
      if (tipo !== 'incidente') continue;
      const cards = await p.locator('.inc-carimbo').count();
      ok(cards > 0, `${pre} incidente: cartões com carimbo`);
      for (let i = 0; i < cards; i++) {
        const r = await p.evaluate(i => { const c = document.querySelectorAll('.inc-carimbo')[i]; const card = c.parentElement; const tit = card.querySelector('.inc-cab b'); if (!tit || !card.getBoundingClientRect().width) return null;
          const C = c.getBoundingClientRect(); const bad = window.__caixasTexto(card.querySelector('.inc-cab')).some(x => window.__cruza(x, { l: C.left, t: C.top, r: C.right, b: C.bottom }));
          const palavras = tit.textContent.trim().split(/\s+/).length; return { bad, linhas: window.__linhas(tit), palavras, t: tit.textContent.trim(), larg: tit.parentElement.getBoundingClientRect().width / card.getBoundingClientRect().width }; }, i);
        if (!r) continue;
        ok(!r.bad, `${pre} incidente: carimbo cobre "${r.t}"`);
        ok(r.linhas <= Math.max(2, Math.ceil(r.palavras / 3)), `${pre} incidente: "${r.t}" espremido (${r.linhas} linhas para ${r.palavras} palavras)`);
      }
    }

    // fim de mundo (m01c inteira): a fita da próxima prova livre do pica-pau
    {
      const m = C.ordem[2];
      await ir(est(C.ordem.slice(0, 2)), `#/missao/${m}`);
      await btn().click(); await btn().click();
      for (const ex of [...C.missoes[m].etapas, C.missoes[m].transf]) { await p.locator('.foco-corpo h1').waitFor(); await responder(p, ex); await p.locator('.b-verificar').click(); await p.locator('.retorno.ok').waitFor(); await btn().click(); }
      await btn().click(); await p.locator('.fim').waitFor(); await p.waitForTimeout(500);
      await semCruzar(p, '.cer-prox-tag', '.cer-caio', `${pre} fim de mundo: fita × pica-pau`, { caixa: true });
      await semCruzar(p, '.cer-prox-tag', '.cer-selo', `${pre} fim de mundo: fita × selo OK`, { caixa: true });
      await semEstouro(p, `${pre} fim de mundo`);
    }

    // projeto: reviravolta (botão UV numa linha) e parecer (placar numa linha)
    {
      await ir(est(C.ordem), '#/projeto');
      await btn().click(); await btn().click();
      for (const d of C.projeto.decisoes) {
        if (d.antes) {
          await p.locator('.foco-corpo h1').waitFor(); await umaLinha(p, '.b-uv', `${pre} reviravolta: botão UV`); await semEstouro(p, `${pre} reviravolta`);
          await p.locator('.b-uv').click(); await umaLinha(p, '.b-uv', `${pre} reviravolta: botão UV aceso`); await btn().click();
        }
        await p.locator('.foco-corpo h1').waitFor();
        if (d.lab) await responderLab(p, d.lab, true, { verificar: lang === 'en' ? 'Record the proof' : 'Registrar a prova' });
        else {
          const pts = d.opcoes.map(o => o.pontos); await p.locator('.foco-corpo .fichas label').nth(pts.indexOf(Math.max(...pts))).click();
          if (d.texto_min) await p.locator('textarea.lim-texto').fill(lang === 'en' ? 'The test set only covers past topics; in a new crisis the editor checks the whole issue against the source.' : 'O conjunto de teste só cobre temas antigos; numa crise nova a editora confere a edição inteira contra a fonte.');
        }
        await p.locator('.piso-botoes .b-registrar').click();
      }
      await p.locator('.nota-placa').waitFor(); await p.waitForTimeout(400);
      await umaLinha(p, '.dims-nota .dim-peso', `${pre} parecer: placar`);
      await umaLinha(p, '.dims-nota .dim-nome', `${pre} parecer: nome do critério`);
      await semCruzar(p, '.dims-nota .dim-nome', '.dims-nota .dim-peso', `${pre} parecer: nome × placar`);
      const larg = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      ok(larg <= 0, `${pre} parecer: sem rolagem lateral (${larg})`);
      await semEstouro(p, `${pre} parecer`);
    }

    // certificado: o cabeçalho livre da Lynx e a assinatura livre dos rótulos dos selos
    {
      const st = JSON.parse(est(C.ordem)); st.missoes[C.projeto.id] = { etapas: {}, concluida: true, concluidaEm: Date.now(), nota: 100, passo: 0, previsoes: {}, erros: [] };
      await ir(JSON.stringify(st), '#/certificado'); await p.waitForTimeout(400);
      await semCruzar(p, '.cert-marca, .certificado h1', '.cert-lynx', `${pre} certificado: cabeçalho × Lynx`);
      await semCruzar(p, '.am-nome, .am-cargo', '.cs-rot, .cs-disco', `${pre} certificado: assinatura × selos`);
      // folga mínima de 8 px entre a assinatura e o rótulo do selo mais baixo
      const folga = await p.evaluate(() => { const a = window.__caixasTexto(document.querySelector('.am-nome')); const rs = [...document.querySelectorAll('.cs-rot')].flatMap(e => window.__caixasTexto(e)); if (!a.length || !rs.length) return 99; return Math.min(...a.map(c => c.t)) - Math.max(...rs.map(c => c.b)); });
      ok(folga >= 8, `${pre} certificado: assinatura a ${Math.round(folga)} px do selo (mínimo 8)`);
      await semEstouro(p, `${pre} certificado`);
    }
    await ctx.close();
  }
}
// o leitor de fonte do computador nas outras larguras (800 e 1600 px), PT e EN
{
  const { id, k } = (() => { for (const id of C.ordem) { const k = C.missoes[id].etapas.findIndex(e => e.tipo === 'revisar'); if (k >= 0) return { id, k }; } })();
  for (const largura of [800, 1600]) for (const lang of ['pt', 'en']) {
    usarIdioma(lang);
    const ctx = await b.newContext({ viewport: { width: largura, height: 900 }, locale: lang === 'en' ? 'en-US' : 'pt-BR', reducedMotion: 'reduce' });
    await ctx.addInitScript(MEDIR);
    const p = await ctx.newPage();
    const s = JSON.parse(est(C.ordem.slice(0, C.ordem.indexOf(id)))); s.missoes[id] = { etapas: {}, passo: k + 1, previsoes: {}, erros: [] };
    await p.goto(BASE + '404.html'); await p.evaluate(([s, l]) => { localStorage.setItem('lynx-ai:v1', s); localStorage.setItem('code-fauna-idioma', l); }, [JSON.stringify(s), lang]);
    await p.goto(`${BASE}?s=${Date.now()}#/missao/${id}`); await p.locator('.foco-corpo h1').waitFor(); await p.waitForTimeout(400);
    await semEstouro(p, `computador ${largura} ${lang} revisar`);
    await leitorFonte(p, `computador ${largura} ${lang}`, false);
    await ctx.close();
  }
}
await b.close();
console.log(`sobreposição: ${oks} ok, ${falhas} falha(s)`);
process.exit(falhas ? 1 : 0);
