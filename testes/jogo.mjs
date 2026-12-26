// Joga o Lynx.ai inteiro pela interface, no Chromium: as missões escritas em ordem (com cada tipo de exercício, inclusive
// os laboratórios: pedido, revisão, rubrica, incidente e contrafactual), erra de propósito para ver o retorno, usa as dicas,
// confere o espelho da edição (12 provas), o mundo, o caderno, os selos, a revisão, "Já sei um pouco", o projeto final
// (fechado, reprovado e aprovado, com a reviravolta e os laboratórios), o certificado, o inglês e o celular. Uso: node testes/jogo.mjs http://localhost:8765/
import { createRequire } from 'module';
import { C, jogarMissao, jogarProjeto, responder, botao, LAB } from './ajudante.mjs';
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
ok(emBreve.length === 0, 'nenhum mundo "em breve": os 12 estão escritos');
await p.goto(`${BASE}#/mundo/2`);
await p.waitForTimeout(200);
ok(!/mundo\/2/.test(p.url()), 'mundo ainda travado não abre pelo endereço');
await p.goto(`${BASE}#/projeto`);
await p.locator('.volume h1').waitFor();
ok((await p.locator('.volume').textContent()).includes(String(C.ordem.length)), 'o projeto final fechado diz quantas missões pede');
ok(await p.locator('.dossie .mat').count() === C.projeto.materiais.length, 'o dossiê fechado mostra os materiais do caso');
ok(await p.locator('.piso-botoes').count() === 0, 'o projeto fechado não abre as decisões');

// primeira missão: errar, pedir dica, depois acertar
const m1 = C.missoes[C.ordem[0]];
await p.goto(`${BASE}#/missao/${C.ordem[0]}`);
ok(await p.locator('.piso-mascote .bicho-lynx').count() === 1 && await p.locator('.lado-base .bicho-lynx').count() === 1, 'a Lynx na coluna do lado e no piso (celular)');
await botao(p, 'Ler a ideia').click();
await botao(p, 'Começar a missão').click();
ok(await p.locator('.foco .voltar-cf').count() === 1, '"‹ Code Fauna" também na tela da missão');
await botao(p, 'Verificar').click();
ok(await p.locator('.retorno.aviso').count() === 1, 'verificar sem escolher avisa');
await responder(p, m1.etapas[0], false);
await botao(p, 'Verificar').click();
ok(await p.locator('.retorno.nao').count() === 1, 'resposta errada mostra o retorno de erro');
ok((await p.locator('.lado-base .balao').textContent()).length > 10, 'a Lynx dá a primeira dica sozinha depois do erro');
await p.locator('.piso-botoes .btn').first().click();
await p.locator('.piso-botoes .btn').first().click();
ok(await p.locator('.lado-base .balao .balao-tit').count() === 1, 'a última dica mostra o raciocínio');
await p.locator('.foco-fechar').click();
ok(await p.locator('dialog.sair-dialogo[open]').count() === 1, 'o ✕ no meio da missão pede confirmação');
await p.locator('dialog.sair-dialogo button', { hasText: 'Continuar na missão' }).click();
ok(await p.locator('dialog.sair-dialogo[open]').count() === 0 && /#\/missao\//.test(p.url()), 'continuar fecha o diálogo e fica na missão');

// todas as missões, em ordem
const tipos = new Set();
for (const id of C.ordem) {
  await jogarMissao(p, BASE, id, { aoExercicio: ex => tipos.add(ex.tipo) });
  const fimH1 = await p.locator('.fim h1').textContent();
  const fechou = C.mundos.find(w => w.missoes.includes(id)).missoes.at(-1) === id;
  ok(fechou ? /^Mundo \d{2} fechado$/.test(fimH1) && await p.locator('.cerimonia .cer-prova').count() >= 1 : fimH1 === 'Missão concluída', `${id} concluída (${fimH1})`);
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

// projeto final: aberto com as missões feitas; reprova com uma escolha crítica, aprova com o fluxo inteiro
await jogarProjeto(p, BASE, { certo: false });
ok(await p.locator('.nota-placa.nao').count() === 1, 'escolha crítica reprova o projeto');
ok(await p.locator('.parecer > li').count() === C.projeto.decisoes.length, 'o parecer comenta cada passo');
ok(await p.locator('.parecer > li.critica').count() >= 1, 'o parecer marca a escolha crítica');
ok(await p.locator('.piso-botoes a[href="#/certificado"]').count() === 0, 'reprovado: sem botão de certificado');
// a reviravolta aparece depois da decisão 5, com o anexo
await p.goto(`${BASE}?r=1#/projeto`);
ok(await p.locator('.lado-base .bicho-marta').count() === 1 && await p.locator('.lado-base .bicho-lynx').count() === 1, 'no projeto, a Marta e a Lynx juntas');
ok(await p.locator('.mesa-docs .doc').count() === C.projeto.materiais.length, 'os documentos na mesa, um papel para cada');
await p.locator('.piso-botoes .b-folha').click();
await botao(p, 'Começar o projeto').click();
ok((await p.locator('.foco-corpo .kicker').textContent()).includes('decisão 1/9'), 'nove decisões numeradas');
ok((await p.locator('.foco-barra .fb-rot').textContent()).includes('decisão 1/9'), 'a régua do projeto diz "decisão 1/9"');
await botao(p, 'Registrar a decisão').click();
ok(await p.locator('.retorno.aviso').count() === 1, 'registrar sem escolher avisa');
await jogarProjeto(p, BASE, { certo: true });
const nota = Number(await p.locator('.nota-num b').textContent());
ok(await p.locator('.nota-placa.ok').count() === 1 && nota >= C.projeto.minimo, `projeto aprovado (nota ${nota})`);
ok(await p.locator('.dims-nota .dim').count() === 4, 'nota nas quatro dimensões da rubrica');
ok(await p.locator('.lim-sua').count() === 1, 'a limitação escrita aparece no parecer');
const st2 = await p.evaluate(c => JSON.parse(localStorage.getItem(c)), CHAVE);
ok(st2.missoes['projeto-final']?.concluida && st2.missoes['projeto-final'].nota === nota && st2.missoes['projeto-final'].limitacao?.length >= 40, 'projeto salvo com nota e limitação');
await p.goto(`${BASE}#/certificado`);
await p.locator('.pagina-cert h1').waitFor();
ok(await p.locator('.certificado').count() === 1, 'certificado aparece depois do projeto aprovado');
ok((await p.locator('.certificado').textContent()).includes(String(nota)), 'o certificado traz a nota do projeto');

// inglês: ?lang=en, guardado em code-fauna-idioma; o botão de idioma volta para o português
await p.goto(`${BASE}?lang=en#/`);
await p.locator('.capa h1').waitFor();
ok(await p.evaluate(() => document.documentElement.lang) === 'en', 'lang="en" com ?lang=en');
await p.goto(BASE);
await p.locator('.capa h1').waitFor();
ok(await p.evaluate(() => document.documentElement.lang) === 'pt-BR', '?lang= vale só para aquela visita');
await p.locator('.b-idioma').click();
await p.locator('.capa h1').waitFor();
ok(await p.evaluate(() => localStorage.getItem('code-fauna-idioma')) === 'en' && await p.evaluate(() => document.documentElement.lang) === 'en', 'o botão de idioma troca e guarda na chave comum');
ok(!/Missão|missões|Começar/.test(await p.locator('main, #app').first().textContent()), 'capa em inglês sem português');
await p.evaluate(([c, m]) => { const e = JSON.parse(localStorage.getItem(c)); e.missoes[m].passo = 0; localStorage.setItem(c, JSON.stringify(e)); }, [CHAVE, C.ordem[0]]);
await p.goto(`${BASE}?en=1#/missao/${C.ordem[0]}`);
await botao(p, 'Read the idea').click();
await botao(p, 'Start the mission').click();
{ const e = C.missoes[C.ordem[0]].etapas[0].enunciado; const h1 = (await p.locator('.foco-corpo h1').textContent()).trim(); ok(h1.slice(0, 20) === e.en.replace(/[*`=]/g, '').slice(0, 20) && h1 !== e.pt, 'missão em inglês'); }
await p.locator('.foco-fechar').click().catch(() => {});
await p.locator('dialog.sair-dialogo[open] .btn.couro').click().catch(() => {});
await jogarProjeto(p, BASE, { certo: true, lang: 'en', texto: 'The test set misses brand-new crises; then the editor checks the whole issue against the source.' });
ok((await p.locator('.foco-corpo h1').textContent()).includes('signed off'), 'projeto em inglês aprovado');
await p.goto(`${BASE}#/`);
await p.locator('.b-idioma').click();
await p.locator('.capa h1').waitFor();
ok(await p.evaluate(() => document.documentElement.lang) === 'pt-BR', 'botão de idioma volta ao português');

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
