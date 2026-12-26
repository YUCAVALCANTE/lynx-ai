// Ajudante dos testes: responde cada tipo de exercício pela interface, usando a resposta certa do conteúdo.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
export const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
export const C = JSON.parse(fs.readFileSync(path.join(RAIZ, 'conteudo/jogo.json'), 'utf8'));
let IDIOMA = 'pt';
// o idioma do texto que a interface mostra (o ordenar compara os textos)
export const usarIdioma = l => { IDIOMA = l; };
const tx = (o, l = IDIOMA) => typeof o === 'string' ? o : o[l];
export const LAB = ['pedido', 'revisar', 'rubrica', 'incidente', 'contrafactual'];
const limpa = s => s.replace(/\*\*/g, '').replace(/\s+/g, ' ').trim();

export async function responder(p, ex, certo = true) {
  const corpo = p.locator('.foco-corpo');
  // no celular, depois de um erro, as opções vêm recolhidas: "Trocar a resposta" abre de novo
  const outras = corpo.locator('.ver-outras');
  if (await outras.count() && await outras.isVisible()) await outras.click();
  if (ex.tipo === 'escolha') {
    const i = ex.opcoes.findIndex(o => o.certa === certo);
    await corpo.locator('.fichas label').nth(i).click();
  } else if (ex.tipo === 'multipla') {
    for (const [i, o] of ex.opcoes.entries()) if (o.certa) await corpo.locator('.fichas label').nth(i).click();
  } else if (ex.tipo === 'classificar') {
    for (const [i, it] of ex.itens.entries()) {
      let k = ex.categorias.findIndex(c => c.id === it.cat);
      if (!certo && i === 0) k = (k + 1) % ex.categorias.length; // erra de propósito o primeiro item
      await corpo.locator('fieldset.item-cl').nth(i).locator('.gaveta-op').nth(k).click();
    }
  } else if (ex.tipo === 'ordenar') {
    const certos = ex.itens.map(o => limpa(tx(o)));
    for (let pos = 0; pos < certos.length; pos++) {
      for (let g = 0; g < 20; g++) {
        const atuais = (await corpo.locator('.ord-item .ft').allTextContents()).map(limpa);
        const onde = atuais.indexOf(certos[pos]);
        if (onde === pos) break;
        await corpo.locator('.ord-item').nth(onde).locator('.ord-btn').first().click();
      }
    }
  } else if (ex.tipo === 'numero') {
    await corpo.locator('input.num-campo').fill(String(ex.resposta).replace('.', ','));
  } else if (LAB.includes(ex.tipo)) await responderLab(p, ex, certo);
  else throw new Error('tipo ' + ex.tipo);
}

export const botao = (p, nome) => p.locator('.piso-botoes .btn', { hasText: nome });

// Joga uma missão inteira; devolve a página na tela de fim
export async function jogarMissao(p, base, id, { aoExercicio } = {}) {
  const mi = C.missoes[id];
  // começa do início da missão (sem retomar de onde parou) e recarrega a página
  await p.evaluate(m => { try { const e = JSON.parse(localStorage.getItem('lynx-ai:v1')); if (e?.missoes?.[m]) { e.missoes[m].passo = 0; localStorage.setItem('lynx-ai:v1', JSON.stringify(e)); } } catch { /* nada */ } }, id).catch(() => {});
  await p.goto(`${base}?m=${id}#/missao/${id}`);
  // a abertura tem duas folhas: o caso e a ideia
  await botao(p, 'Ler a ideia').click();
  await botao(p, 'Começar a missão').click();
  for (const [k, ex] of [...mi.etapas, mi.transf].entries()) {
    await p.locator('.foco-corpo h1').waitFor();
    if (aoExercicio) await aoExercicio(ex, k);
    await responder(p, ex);
    await botao(p, 'Verificar').click();
    await p.locator('.retorno.ok').waitFor({ timeout: 3000 }).catch(async () => {
      throw new Error(`${id} exercício ${k + 1} (${ex.tipo}) não ficou certo: ${await p.locator('.retorno').textContent().catch(() => '')}`);
    });
    await botao(p, 'Seguir').click();
  }
  await botao(p, 'Anotar e concluir').click();
  await p.locator('.fim').waitFor();
}

// marca (ou desmarca) uma caixa até ela ficar como queremos
async function deixar(loc, quero) {
  const inp = loc.locator('input');
  if ((await inp.isChecked()) !== quero) await loc.click();
}

// a ficha pautada: o carimbo (valor) vai para a mão e bate na margem do critério (id)
async function bater(ficha, cid, valor) {
  const mao = ficha.locator(`.carimbeira label[data-v="${valor}"]`);
  if (!(await mao.locator('input').isChecked())) await mao.click();
  await ficha.locator(`.fl-margem[data-crit="${cid}"]`).click();
}

// as abas da bancada (uma etapa por folha) e o botão principal do piso
const aba = (p, i) => p.locator('.foco-corpo .lab-aba').nth(i);
async function irAba(p, i) { const b = aba(p, i); if ((await b.getAttribute('aria-current')) !== 'step') await b.click(); }
async function ultimaAba(p) { const n = await p.locator('.foco-corpo .lab-aba').count(); if (n) await irAba(p, n - 1); }

// Laboratório pela interface: com certo = true usa a solução do conteúdo; com certo = false, o estado inicial (que não passa).
// No fim, a bancada fica na última etapa, com o Verificar (ou o Registrar, no projeto) no piso.
export async function responderLab(p, ex, certo = true, { verificar = IDIOMA === 'en' ? 'Check' : 'Verificar' } = {}) {
  const corpo = p.locator('.foco-corpo');
  const alvo = (certo ? ex.solucao : ex.inicial) || {};
  if (ex.tipo === 'pedido' || ex.tipo === 'incidente') {
    const lista = certo ? (ex.tipo === 'pedido' ? alvo.pecas : alvo) : (ex.inicial || []);
    const attr = ex.tipo === 'pedido' ? 'data-peca' : 'data-controle';
    const itens = ex.tipo === 'pedido' ? ex.pecas : ex.controles;
    await irAba(p, 0);
    // peça na gaveta ou no componedor, cartaz na pilha ou no quadro: tocar leva de um lugar para o outro
    for (const it of itens) await deixar(corpo.locator(`label[${attr}="${it.id}"]`), lista.includes(it.id));
    if (lista.length) {
      await p.locator('.piso-botoes .lab-rodar').click();
      if (ex.tipo === 'pedido' && ex.avaliar) {
        await p.locator('.piso-botoes .lab-seguir').click();
        if (certo) {
          // a ficha pautada: pega o carimbo na carimbeira e bate na margem do critério
          for (const [cid, v] of Object.entries(alvo.avaliacao)) await bater(corpo.locator('.rubrica-aval'), cid, v ? 'sim' : 'nao');
        }
      }
    }
  } else if (ex.tipo === 'rubrica') {
    for (const [si, s] of ex.saidas.entries()) {
      const notas = alvo.notas?.[s.id] || {};
      if (!Object.keys(notas).length) continue;
      await irAba(p, si);
      for (const c of ex.criterios) {
        if (!notas[c.id]) continue;
        await bater(corpo.locator('.saida-rub').nth(si), c.id, notas[c.id]);
      }
    }
    await ultimaAba(p);
    if (certo && ex.final) await corpo.locator('.lab-rubrica .pane-final .lab-tiras label[data-op]').nth(alvo.final).click();
  } else if (ex.tipo === 'revisar') {
    // no celular a fonte abre como folha por cima da galé: fecha antes de seguir
    if (certo) for (const fid of alvo.abrir || []) { await corpo.locator(`.fonte-aba[data-fonte="${fid}"]`).click(); await corpo.locator('.fonte-leitor:not([hidden]) .lab-voltar').click(); }
    // a galé vem em folhas de três trechos: vira a folha do trecho antes de tocar nele
    const abrir = async li => {
      if (!(await li.isVisible())) { const i = await li.evaluate(el => [...el.parentElement.children].indexOf(el)); await corpo.locator('.gale-folha').nth(Math.floor(i / 3)).click(); }
      if (!(await li.getAttribute('class')).includes('selecionado')) await li.locator('.trecho-tx').click();
    };
    for (const t of ex.trechos) {
      const quer = alvo.trechos?.[t.id];
      if (!quer) continue;
      const li = corpo.locator(`li[data-trecho="${t.id}"]`);
      await abrir(li);
      for (const m of ex.marcas) await deixar(li.locator(`label.m-${m}`), quer.marcas.includes(m));
      if (quer.severidade) await li.locator(`.cb-sev label[data-v="${quer.severidade}"]`).click();
    }
    // sem tudo marcado, o Verificar fica na última folha da galé
    const folhas = corpo.locator('.gale-folha');
    if (!certo && await folhas.count()) await folhas.last().click();
    if (certo) {
      // fase 1 conferida: a prova pede as correções dos trechos com problema, na margem de cada um
      await p.locator('.piso-botoes .btn', { hasText: verificar }).click();
      await p.locator('.retorno.fase2').waitFor({ timeout: 3000 });
      for (const t of ex.trechos) {
        const quer = alvo.trechos?.[t.id];
        if (quer?.correcao == null) continue;
        const li = corpo.locator(`li[data-trecho="${t.id}"]`);
        await abrir(li);
        await li.locator(`.corr label[data-op="${quer.correcao}"]`).click();
      }
    }
  } else if (ex.tipo === 'contrafactual') {
    for (const [i, par] of ex.pares.entries()) {
      const quer = alvo.pares?.[par.id];
      if (!quer) continue;
      await irAba(p, i);
      const art = corpo.locator(`article[data-par="${par.id}"]`);
      await art.locator('.veredito').locator(`label[data-v="${quer.desigual ? 'sim' : 'nao'}"]`).click();
      if (quer.desigual && quer.lado) await art.locator('.cb-lado').locator(`label[data-v="${quer.lado}"]`).click();
    }
    await ultimaAba(p);
    if (certo && alvo.decisao != null) await corpo.locator('.lab-contra .pane-final .lab-tiras label[data-op]').nth(alvo.decisao).click();
  }
}

// Projeto final pela interface. certo = true: a melhor opção de cada escolha e a solução de cada laboratório;
// certo = false: a primeira opção crítica que houver (ou a pior), com os laboratórios certos. Devolve a página no parecer.
export async function jogarProjeto(p, base, { certo = true, lang = 'pt', texto } = {}) {
  const P = C.projeto;
  const R = lang === 'en' ? { comecar: 'Start the project', testar: 'Test the workflow', verificar: 'Record the proof' } : { comecar: 'Começar o projeto', testar: 'Testar o fluxo', verificar: 'Registrar a prova' };
  await p.goto(`${base}?p=${Date.now()}#/projeto`);
  await p.locator('.piso-botoes .b-folha').click();
  await botao(p, R.comecar).click();
  for (const d of P.decisoes) {
    if (d.antes) { await p.locator('.foco-corpo h1').waitFor(); await botao(p, R.testar).click(); }
    await p.locator('.foco-corpo h1').waitFor();
    if (d.lab) await responderLab(p, d.lab, true, { verificar: R.verificar });
    else {
      const pts = d.opcoes.map(o => o.pontos);
      let k = certo ? pts.indexOf(Math.max(...pts)) : d.opcoes.findIndex(o => o.critica);
      if (k < 0) k = pts.indexOf(Math.min(...pts));
      await p.locator('.foco-corpo .fichas label').nth(k).click();
      if (d.texto_min) await p.locator('.foco-corpo textarea.lim-texto').fill(texto || 'O conjunto de teste não cobre crises novas; nesse caso a editora confere a edição inteira contra a fonte.');
    }
    await p.locator('.piso-botoes .b-registrar').click();
  }
  await p.locator('.nota-placa').waitFor({ timeout: 5000 });
}
