// Joga o Lynx.ai inteiro pela interface, no Chromium: as missões escritas em ordem (com cada tipo de exercício, inclusive
// os laboratórios: pedido, revisão, rubrica, incidente e contrafactual), erra de propósito para ver o retorno, usa as dicas,
// confere o espelho da edição (12 provas; as não escritas "em breve"), o mundo, o caderno, os selos, a revisão,
// "Já sei um pouco", o projeto final (ainda fechado), o certificado e o celular. Uso: node testes/jogo.mjs http://localhost:8765/
import { createRequire } from 'module';
import { C, jogarMissao, responder, botao, LAB } from './ajudante.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const BASE = (process.argv[2] || 'http://localhost:8765/').replace(/\/?$/, '/');
const CHAVE = 'lynx-ai:v1';
let falhas = 0, oks = 0;
const ok = (c, m) => { if (c) oks++; else { falhas++; console.log('  FALHOU:', m); } };
const escritos = C.mundos.filter(m => m.missoes.length);
const emBreve = C.mundos.filter(m => m.emBreve);

const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, locale: 'pt-BR' });
const p = await ctx.newPage();
const erros = [];
p.on('pageerror', e => erros.push(e.message));
p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text())) erros.push(m.text()); });

// início: capa com a Lynx e o espelho da edição
await p.goto(BASE);
await p.locator('.capa h1').waitFor();
ok(await p.locator('.capa .bicho-lynx').count() === 1, 'a Lynx viva na capa');
ok(await p.locator('.prova-pos[data-mundo]').count() === 12, 'espelho com 12 provas');
ok(await p.locator('.prova-pos.estado-disponivel').count() === 1, 'só a primeira prova aberta no começo');
ok(await p.locator('.prova-pos.estado-embreve').count() === emBreve.length, `${emBreve.length} provas "em breve"`);
ok(await p.locator('.prova-pos.estado-embreve a').count() === 0, 'prova "em breve" não é link');
ok(await p.locator('.luz-pc .luz-fita').count() === 1, 'caminho de luz desenhado');
ok(await p.locator('.voltar-cf[href="/code-fauna/"]').count() === 1, 'botão de voltar à Code Fauna no topo');
ok(await p.locator('a[href="/code-fauna/privacidade/"]').count() === 1, 'link de privacidade no rodapé');
await p.goto(`${BASE}#/mundo/2`);
await p.waitForTimeout(200);
ok(!/mundo\/2/.test(p.url()), 'mundo "em breve" não abre pelo endereço');
await p.goto(`${BASE}#/projeto`);
await p.locator('.volume h1').waitFor();
ok((await p.locator('.volume').textContent()).includes(String(C.total_previsto)), 'o projeto final fechado diz quantas missões pede');

// primeira missão: errar, pedir dica, depois acertar
const m1 = C.missoes[C.ordem[0]];
await p.goto(`${BASE}#/missao/${C.ordem[0]}`);
await botao(p, 'Começar a missão').click();
ok(await p.locator('.foco .voltar-cf').count() === 1, '"‹ Code Fauna" também na tela da missão');
await botao(p, 'Verificar').click();
ok(await p.locator('.retorno.aviso').count() === 1, 'verificar sem escolher avisa');
await responder(p, m1.etapas[0], false);
await botao(p, 'Verificar').click();
ok(await p.locator('.retorno.nao').count() === 1, 'resposta errada mostra o retorno de erro');
ok((await p.locator('.balao').textContent()).length > 10, 'a Lynx dá a primeira dica sozinha depois do erro');
await p.locator('.piso-botoes .btn').first().click();
await p.locator('.piso-botoes .btn').first().click();
ok(await p.locator('.balao .balao-tit').count() === 1, 'a última dica mostra o raciocínio');
await p.locator('.foco-fechar').click();
ok(await p.locator('dialog.sair-dialogo[open]').count() === 1, 'o ✕ no meio da missão pede confirmação');
await p.locator('dialog.sair-dialogo button', { hasText: 'Continuar na missão' }).click();
ok(await p.locator('dialog.sair-dialogo[open]').count() === 0 && /#\/missao\//.test(p.url()), 'continuar fecha o diálogo e fica na missão');

// todas as missões, em ordem
const tipos = new Set();
for (const id of C.ordem) {
  await jogarMissao(p, BASE, id, { aoExercicio: ex => tipos.add(ex.tipo) });
  ok(await p.locator('.fim h1').textContent() === 'Missão concluída', `${id} concluída`);
}
ok(LAB.every(t => tipos.has(t)), `os cinco laboratórios jogados (${[...tipos].join(', ')})`);
const st = await p.evaluate(c => JSON.parse(localStorage.getItem(c)), CHAVE);
ok(C.ordem.every(id => st.missoes[id]?.concluida), `progresso salvo com as ${C.ordem.length} missões`);
ok(st.xp >= 100, `XP acumulado (${st.xp})`);

// cada laboratório: o estado inicial do conteúdo não passa
for (const id of C.ordem) {
  const mi = C.missoes[id];
  for (const [k, ex] of mi.etapas.entries()) {
    if (!LAB.includes(ex.tipo) || !ex.inicial) continue;
    await p.evaluate(([c, m, passo]) => { const e = JSON.parse(localStorage.getItem(c) || 'null'); if (!e) return; e.missoes[m] = { ...(e.missoes[m] || {}), etapas: {}, passo, previsoes: {}, erros: [] }; localStorage.setItem(c, JSON.stringify(e)); }, [CHAVE, id, k + 1]);
    await p.goto(`${BASE}?l=${id}${k}#/missao/${id}`);
    await p.reload();
    await p.locator('.foco-corpo h1').waitFor();
    await responder(p, ex, false);
    await botao(p, 'Verificar').click();
    ok(await p.locator('.retorno.nao, .retorno.aviso').count() === 1 && await p.locator('.retorno.ok').count() === 0, `${id} ${ex.tipo}: o estado inicial não passa`);
  }
}

// espelho com o mundo 1 carimbado, mundo, caderno, selos
await p.goto(BASE);
await p.locator('.capa h1').waitFor();
ok(await p.locator('.prova-pos.estado-concluida').count() === escritos.length, 'as provas escritas carimbadas OK');
await p.goto(`${BASE}#/mundo/1`);
await p.locator('.mundo-pagina h1').waitFor();
ok(await p.locator('.cap.concluida').count() === 3, 'mundo 1 com as 3 missões concluídas');
await p.goto(`${BASE}#/diario`);
ok(await p.locator('.diario li').count() === C.ordem.length, 'caderno com as regras de todas as missões feitas');
await p.goto(`${BASE}#/conquistas`);
ok(await p.locator('.selos li.ganho').count() >= 1, 'selo da primeira prova ganho');
await p.goto(`${BASE}#/certificado`);
await p.locator('.pagina-cert h1').waitFor();
ok(await p.locator('.certificado').count() === 0 && (await p.locator('.pagina-cert').textContent()).includes(String(C.total_previsto)), 'certificado só com o curso inteiro');

// revisão (fichas vencidas: volta a data de conclusão em 2 dias)
await p.evaluate(c => { const e = JSON.parse(localStorage.getItem(c)); for (const m of Object.values(e.missoes)) m.concluidaEm -= 2 * 86400000; localStorage.setItem(c, JSON.stringify(e)); }, CHAVE);
await p.goto(`${BASE}#/revisao`); await p.reload();
await p.locator('.foco-corpo h1').waitFor();
ok(await p.locator('.foco-corpo .fichas label').count() >= 3, 'revisão mostra uma ficha');

// "Já sei um pouco" num navegador limpo, no celular, libera o ato 1
const ctx2 = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'pt-BR', isMobile: true, hasTouch: true });
const q = await ctx2.newPage();
q.on('pageerror', e => erros.push(e.message));
await q.goto(`${BASE}#/diagnostico/1`);
const ato1 = C.mundos.filter(m => m.ato === 1 && m.missoes.length);
for (const k of [0, 1, 2, 3]) {
  const mw = ato1[k % ato1.length];
  const id = mw.missoes[(k + Math.floor(k / ato1.length)) % mw.missoes.length];
  const ex = C.missoes[id].revisao[0];
  await q.locator('.foco-corpo .fichas label').nth(ex.opcoes.findIndex(o => o.certa)).click();
  await q.locator('.piso-botoes .btn').click();
}
await q.locator('.foco-corpo h1', { hasText: '4 de 4' }).waitFor();
await q.goto(BASE);
await q.locator('.capa h1').waitFor();
ok(await q.locator('.prova-pos[data-mundo="1"] a').count() === 1, 'diagnóstico deixa o mundo 1 aberto');
ok(await q.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'celular sem rolagem lateral na capa');
await q.goto(`${BASE}#/missao/${C.ordem[0]}`);
await q.locator('.foco-corpo h1').waitFor();
ok(await q.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'celular sem rolagem lateral na missão');
ok(await q.evaluate(() => document.documentElement.lang) === 'pt-BR', 'lang="pt-BR" no html');

ok(!erros.length, 'sem erros de JavaScript: ' + erros.join(' | '));
await b.close();
console.log(`jogo: ${oks} verificações certas, ${falhas} falhas`);
process.exit(falhas ? 1 : 0);
