// Sobreposição de texto com figuras e carimbos, nas telas que a crítica apontou (r4): o carimbo de certeza do retorno,
// a fita do fim de mundo, os rótulos dos atos no mapa, o cabeçalho e a assinatura do certificado, o placar do parecer,
// o botão da luz UV, o carimbo do incidente e a folha da fonte no celular. Em PT e EN, no computador e no iPhone 13.
// Texto: as caixas das linhas de texto (Range), não a caixa do elemento. Figura (img): só conta o pixel opaco da arte
// dentro da interseção, não o retângulo transparente em volta. Uso: node testes/sobreposicao.mjs http://localhost:8765/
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
async function umaLinha(p, sel, rot) {
  const r = await p.evaluate(sel => [...document.querySelectorAll(sel)].filter(e => e.getBoundingClientRect().width).map(e => [e.textContent.trim(), window.__linhas(e)]), sel);
  ok(r.length > 0, `${rot}: nada em ${sel}`);
  for (const [t, n] of r) ok(n === 1, `${rot}: "${t}" ocupa ${n} linhas`);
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
      }
    }

    // retorno de acerto com "acho que sim": o carimbo numa linha, sem tocar em "Ver as outras opções"
    {
      const m0 = C.ordem[0], ex = C.missoes[m0].etapas[0];
      const s = JSON.parse(est([])); s.missoes[m0] = { etapas: {}, passo: 1, previsoes: {}, erros: [] };
      await ir(JSON.stringify(s), `#/missao/${m0}`);
      await responder(p, ex, true); await p.locator('.certeza label.cz-2').click(); await p.locator('.b-verificar').click(); await p.locator('.retorno.ok').waitFor(); await p.waitForTimeout(300);
      if (disp === 'celular') {
        await umaLinha(p, '.certeza .cz:has(input:checked)', `${pre} retorno: carimbo de certeza`);
        await semCruzar(p, '.ver-outras', '.certeza .cz:has(input:checked)', `${pre} retorno: link × carimbo`);
        await semCruzar(p, '.certeza .cz:has(input:checked)', '.ver-outras', `${pre} retorno: carimbo × link`);
      }
    }

    // incidente aprovado: o título de cada cartão livre do carimbo PASSOU/BARRADO
    // revisar (celular): a folha da fonte embaixo, ~55% da tela, com trecho da galé visível acima
    const labs = {};
    for (const id of C.ordem) C.missoes[id].etapas.forEach((e, k) => { if (LAB.includes(e.tipo) && !labs[e.tipo]) labs[e.tipo] = { id, k }; });
    for (const tipo of ['incidente', 'revisar']) {
      const { id, k } = labs[tipo];
      const s = JSON.parse(est(C.ordem.slice(0, C.ordem.indexOf(id)))); s.missoes[id] = { etapas: {}, passo: k + 1, previsoes: {}, erros: [] };
      await ir(JSON.stringify(s), `#/missao/${id}`);
      if (tipo === 'revisar') {
        await p.locator('.fonte-aba').first().click(); await p.locator('.fonte-leitor:not([hidden])').waitFor(); await p.waitForTimeout(400);
        const r = await p.evaluate(() => {
          const L = document.querySelector('.fonte-leitor').getBoundingClientRect();
          const tr = [...document.querySelectorAll('.trecho-rev:not([hidden]) .trecho-tx')][0].getBoundingClientRect();
          const fecha = document.querySelector('.fonte-leitor .lab-voltar').getBoundingClientRect();
          return { topo: L.top, alt: L.height, baixo: L.bottom, h: innerHeight, tr: [tr.top, tr.bottom], fecha: fecha.bottom - L.top, cls: document.querySelector('.fonte-leitor').className, txt: document.querySelector('.fonte-leitor').textContent };
        });
        if (disp === 'celular') {
          ok(Math.abs(r.baixo - r.h) < 2 && r.alt > r.h * .5 && r.alt < r.h * .6, `${pre} fonte: folha de baixo com ~55% (topo ${Math.round(r.topo)}, altura ${Math.round(r.alt)} de ${r.h})`);
          ok(r.tr[0] >= 0 && r.tr[1] <= r.topo, `${pre} fonte: o trecho 1 visível acima da folha (${r.tr.map(Math.round)} / folha em ${Math.round(r.topo)})`);
        }
        ok(r.fecha < 70, `${pre} fonte: "Fechar a fonte" no cabeçalho da folha (${Math.round(r.fecha)} px do topo)`);
        ok(/\bfl-(timbrado|recorte|fita|ata)\b/.test(r.cls), `${pre} fonte: a folha tem o papel da fonte (${r.cls})`);
        ok(!/\bnull\b|undefined|NaN/.test(r.txt), `${pre} fonte: sem null/undefined no leitor`);
        await p.locator('.fonte-leitor .lab-voltar').click();
        continue;
      }
      await responderLab(p, C.missoes[id].etapas[k], true); await p.locator('.b-verificar').click(); await p.locator('.retorno.ok').waitFor({ timeout: 5000 }).catch(() => {}); await p.waitForTimeout(500);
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
    }

    // projeto: reviravolta (botão UV numa linha) e parecer (placar numa linha)
    {
      await ir(est(C.ordem), '#/projeto');
      await btn().click(); await btn().click();
      for (const d of C.projeto.decisoes) {
        if (d.antes) {
          await p.locator('.foco-corpo h1').waitFor(); await umaLinha(p, '.b-uv', `${pre} reviravolta: botão UV`);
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
    }
    await ctx.close();
  }
}
await b.close();
console.log(`sobreposição: ${oks} ok, ${falhas} falha(s)`);
process.exit(falhas ? 1 : 0);
