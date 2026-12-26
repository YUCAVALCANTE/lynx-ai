// Auditoria de acessibilidade do jogo: axe-core (WCAG 2.0, 2.1 e 2.2, A e AA, mais boas práticas) em todas as telas,
// no computador (1280 × 900), no iPhone 13 e em 320 px, em português e em inglês (com e sem movimento), com as telas do projeto final; também confere rolagem lateral,
// alvos de toque de pelo menos 24 px, foco visível e o modo sem movimento. O jogo só entra com zero problemas.
// Uso: node testes/acessibilidade.mjs http://localhost:8765/
import fs from 'fs';
import { createRequire } from 'module';
import { C, responder, responderLab, botao, LAB, usarIdioma } from './ajudante.mjs';
const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
const AXE = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const BASE = (process.argv[2] || 'http://localhost:8765/').replace(/\/?$/, '/');

// progresso semeado: tudo concluído há dois dias (a revisão tem fichas e todas as telas abrem)
const dia = 86400000;
const SEMENTE = { v: 1, ajustes: { textoMaior: false, contraste: false, animacoes: null, sons: false, metricas: true }, licoes: {}, dias: [], meta: { porSemana: 3 },
  revisao: {}, revisoes: [], antesVisto: true, diagnostico: false, xp: 400,
  missoes: Object.fromEntries(C.ordem.map(id => [id, { etapas: { 0: { pista: 0, demo: false } }, transf: null, concluida: true, concluidaEm: Date.now() - 2 * dia, passo: 0, previsoes: {}, erros: [] }])) };

// uma missão por tipo de exercício, para auditar cada tela de pergunta
const alvos = [];
for (const tipo of ['escolha', 'multipla', 'classificar', 'ordenar', 'numero', 'pedido', 'revisar', 'rubrica', 'incidente', 'contrafactual']) {
  for (const id of C.ordem) {
    const k = C.missoes[id].etapas.findIndex(e => e.tipo === tipo);
    if (k >= 0) { alvos.push({ tipo, id, k }); break; }
  }
}

let problemas = 0;
async function auditar(p, nome) {
  await p.waitForTimeout(250);
  await p.addScriptTag({ content: AXE });
  const r = await p.evaluate(() => axe.run({ runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] }));
  const extra = await p.evaluate(() => {
    const out = [];
    if (document.documentElement.scrollWidth > innerWidth + 1) out.push(`rolagem lateral (${document.documentElement.scrollWidth}px)`);
    document.querySelectorAll('a, button, select, input:not(.visualmente-oculto), label.ficha, label.gaveta-op, label.peca, label.cz, label.carimbo-op, label.marca-op, summary').forEach(el => {
      const q = el.getBoundingClientRect(), cs = getComputedStyle(el);
      if (!q.width || !q.height || cs.visibility === 'hidden' || el.closest('p, li.cap-tit, dd, .cert-verifique')) return;
      if (q.width < 24 || q.height < 24) out.push(`alvo pequeno (${Math.round(q.width)}×${Math.round(q.height)}): ${(el.textContent || el.getAttribute('aria-label') || el.className).trim().slice(0, 40)}`);
    });
    return out;
  });
  for (const v of r.violations) { problemas++; console.log(`✗ ${nome}: ${v.id} (${v.impact}) → ${v.nodes.slice(0, 3).map(n => n.target.join(' ')).join(' | ')}`); }
  for (const x of extra) { problemas++; console.log(`✗ ${nome}: ${x}`); }
  if (!r.violations.length && !extra.length) console.log(`✓ ${nome}`);
}

// páginas estáticas: a ementa, o índice das aulas, um mundo e uma aula de missão (com o resumo em inglês) e a 404
const PAGINAS = [['ementa/', 'ementa'], ['aulas/', 'índice das aulas'], ['aulas/01/', 'aula do mundo 1'], [`aulas/${fs.readdirSync(new URL('../aulas/', import.meta.url)).find(d => /^[a-z]/.test(d))}/`, 'aula de uma missão'], ['404.html', 'página 404']];
const b = await chromium.launch();
const telas = [['computador', { viewport: { width: 1280, height: 900 } }], ['iPhone 13', devices['iPhone 13']], ['320 px', { viewport: { width: 320, height: 640 } }]];
for (const [rot, disp] of telas) {
  for (const [mov, lang] of [['reduce', 'pt'], ['reduce', 'en'], ['no-preference', 'pt']]) {
    const B = lang === 'en' ? { ajustes: 'Settings', verificar: 'Check', seguir: 'Continue', dica: 'Get a hint', comecar: 'Start the project', testar: 'Test the workflow', registrarLab: 'Record the proof' }
      : { ajustes: 'Ajustes', verificar: 'Verificar', seguir: 'Seguir', dica: 'Pedir dica', comecar: 'Começar o projeto', testar: 'Testar o fluxo', registrarLab: 'Registrar a prova' };
    usarIdioma(lang);
    const ctx = await b.newContext({ ...disp, bypassCSP: true, locale: lang === 'en' ? 'en-US' : 'pt-BR', reducedMotion: mov });
    // a 404 usa caminhos absolutos (/lynx-ai/...), como no GitHub Pages; aqui o servidor serve o repositório na raiz
    await ctx.route(/\/lynx-ai\//, r => r.continue({ url: r.request().url().replace('/lynx-ai/', '/') }));
    const p = await ctx.newPage();
    await p.addInitScript(s => { if (!localStorage.getItem('lynx-ai:v1')) localStorage.setItem('lynx-ai:v1', s); }, JSON.stringify(SEMENTE));
    const n = t => `${rot}${mov === 'reduce' ? ' (sem movimento)' : ''} · ${lang.toUpperCase()} · ${t}`;
    let vez = 0;
    const ir = async hash => { const m = hash.match(/missao\/(\w+)/); if (m) await p.evaluate(id => { const e = JSON.parse(localStorage.getItem('lynx-ai:v1')); if (e?.missoes?.[id]) { e.missoes[id].passo = 0; localStorage.setItem('lynx-ai:v1', JSON.stringify(e)); } }, m[1]).catch(() => {}); await p.goto(`${BASE}?a=${++vez}${hash}`); await p.locator('main h1, .foco-corpo h1').first().waitFor(); };
    await ir('#/'); await auditar(p, n('início'));
    await p.locator(`.topo-acoes button[aria-label="${B.ajustes}"]`).click(); await p.locator('dialog.ajustes').waitFor(); await auditar(p, n('ajustes')); await p.keyboard.press('Escape');
    await ir('#/mundo/1'); await auditar(p, n('mundo aberto'));
    await ir('#/diario'); await auditar(p, n('diário'));
    await ir('#/conquistas'); await auditar(p, n('selos'));
    await ir('#/certificado'); await auditar(p, n('certificado'));
    await ir('#/revisao'); await auditar(p, n('revisão'));
    await ir('#/diagnostico'); await auditar(p, n('já sei um pouco'));
    await ir('#/projeto'); await auditar(p, n('projeto final: abertura'));
    if (mov === 'reduce') {
      // o projeto inteiro: escolha, aviso, laboratórios, reviravolta, revista, limitação com texto e parecer
      const P = C.projeto;
      await p.locator('.piso-botoes .b-folha').click(); await auditar(p, n('projeto final: abertura, folha 2'));
      await botao(p, B.comecar).click();
      for (const [k, d] of P.decisoes.entries()) {
        if (d.antes) { await p.locator('.foco-corpo h1').waitFor(); await auditar(p, n('projeto: reviravolta')); await p.locator('.b-uv').click(); await auditar(p, n('projeto: reviravolta com a luz UV')); await botao(p, B.testar).click(); }
        await p.locator('.foco-corpo h1').waitFor();
        if (k === 0) { await p.locator('.piso-botoes .b-registrar').click(); await auditar(p, n('projeto: decisão (aviso)')); }
        if (d.lab) { await auditar(p, n(`projeto: laboratório (${d.lab.tipo})`)); await responderLab(p, d.lab, true, { verificar: B.registrarLab }); }
        else {
          const pts = d.opcoes.map(o => o.pontos);
          await p.locator('.foco-corpo .fichas label').nth(pts.indexOf(Math.max(...pts))).click();
          if (d.texto_min) { await p.locator('textarea.lim-texto').fill(lang === 'en' ? 'The test set misses brand-new crises; then the editor checks everything against the source.' : 'O conjunto de teste não cobre crises novas; então a editora confere tudo contra a fonte.'); await auditar(p, n('projeto: limitação')); }
          else if (d.revisa) await auditar(p, n('projeto: decisão revista'));
        }
        await p.locator('.piso-botoes .b-registrar').click();
      }
      await p.locator('.nota-placa').waitFor(); await auditar(p, n('projeto: parecer aprovado'));
      await ir('#/certificado'); await auditar(p, n('certificado emitido no aparelho'));
    }
    // começo do jogo (nada feito): o espelho com a primeira prova "em revisão"
    await p.evaluate(() => { const e = JSON.parse(localStorage.getItem('lynx-ai:v1')); e.missoes = {}; localStorage.setItem('lynx-ai:v1', JSON.stringify(e)); });
    await ir('#/'); await auditar(p, n('início, sem progresso'));
    await ir('#/projeto'); await auditar(p, n('projeto final fechado'));
    await p.evaluate(s => localStorage.setItem('lynx-ai:v1', s), JSON.stringify(SEMENTE));
    if (mov === 'reduce' || rot === 'computador') {
      // páginas estáticas: ementa, aulas e 404 (leitura sem JavaScript, SEO)
      // (só na rodada sem movimento: a ementa revela as seções com animação, e o teste dela, testes/ementa.mjs, cobre as duas)
      if (mov === 'reduce' && lang === 'pt') for (const [cam, nome] of PAGINAS) {
        await p.goto(BASE + cam); await p.locator('h1').first().waitFor(); await auditar(p, n(nome));
      }
      await ir(`#/missao/${C.ordem[0]}`); await auditar(p, n('abertura da missão'));
      await p.locator('.piso-botoes .btn').last().click(); await auditar(p, n('abertura da missão, folha 2 (a ideia)'));
      for (const a of alvos) {
        const mi = C.missoes[a.id];
        await ir(`#/missao/${a.id}`);
        await p.locator('.piso-botoes .btn').last().click(); await p.locator('.piso-botoes .btn').last().click();
        for (let k = 0; k < a.k; k++) { await responder(p, mi.etapas[k]); await botao(p, B.verificar).click(); await p.locator('.retorno.ok').waitFor({ timeout: 4000 }).catch(() => { throw new Error(`${a.id} etapa ${k + 1}`); }); await botao(p, B.seguir).click(); }
        await auditar(p, n(`pergunta (${a.tipo})`));
        // o "aviso": no laboratório, o estado inicial do conteúdo (que não passa); nas outras, verificar sem responder
        if (LAB.includes(a.tipo)) await responder(p, mi.etapas[a.k], false);
        await botao(p, B.verificar).click(); await auditar(p, n(`${LAB.includes(a.tipo) ? 'erro' : 'aviso'} (${a.tipo})`));
        await botao(p, B.dica).click();
        await responder(p, mi.etapas[a.k]); await botao(p, B.verificar).click(); await p.locator('.retorno.ok').waitFor();
        await auditar(p, n(`acerto (${a.tipo})`));
      }
      // erro, regra para o diário e fim
      await ir(`#/missao/${C.ordem[0]}`); await p.locator('.piso-botoes .btn').last().click(); await p.locator('.piso-botoes .btn').last().click();
      await responder(p, C.missoes[C.ordem[0]].etapas[0], false); await botao(p, B.verificar).click(); await auditar(p, n('erro'));
    }
    await ctx.close();
  }
}
await b.close();
console.log(problemas ? `\n${problemas} problema(s).` : '\nNenhum problema encontrado.');
process.exit(problemas ? 1 : 0);
