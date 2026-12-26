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

// Laboratório pela interface: com certo = true usa a solução do conteúdo; com certo = false, o estado inicial (que não passa)
export async function responderLab(p, ex, certo = true, { verificar = IDIOMA === 'en' ? 'Check' : 'Verificar' } = {}) {
  const corpo = p.locator('.foco-corpo');
  const alvo = certo ? ex.solucao : ex.inicial;
  if (ex.tipo === 'pedido' || ex.tipo === 'incidente') {
    const lista = certo ? (ex.tipo === 'pedido' ? alvo.pecas : alvo) : (alvo || []);
    const attr = ex.tipo === 'pedido' ? 'data-peca' : 'data-controle';
    const itens = ex.tipo === 'pedido' ? ex.pecas : ex.controles;
    for (const it of itens) await deixar(corpo.locator(`label[${attr}="${it.id}"]`), lista.includes(it.id));
    if (lista.length) {
      await corpo.locator('.lab-rodar').click();
      if (ex.tipo === 'pedido' && ex.avaliar && certo) {
        for (const [cid, v] of Object.entries(alvo.avaliacao)) {
          const k = ex.rubrica.findIndex(c => c.id === cid);
          await corpo.locator('.rubrica-aval .lab-carimbos').nth(k).locator(`label[data-v="${v ? 'sim' : 'nao'}"]`).click();
        }
      }
    }
  } else if (ex.tipo === 'rubrica') {
    for (const [si, s] of ex.saidas.entries()) {
      const notas = alvo.notas?.[s.id] || {};
      for (const [ci, c] of ex.criterios.entries()) {
        if (!notas[c.id]) continue;
        await corpo.locator('.saida-rub').nth(si).locator('.lab-carimbos').nth(ci).locator(`label[data-v="${notas[c.id]}"]`).click();
      }
    }
    if (certo && ex.final) await corpo.locator('.lab-rubrica > .lab-tiras label[data-op]').nth(alvo.final).click();
  } else if (ex.tipo === 'revisar') {
    if (certo) for (const fid of alvo.abrir || []) await corpo.locator('.fonte').nth(ex.fontes.findIndex(f => f.id === fid)).locator('button').click();
    for (const t of ex.trechos) {
      const quer = alvo.trechos?.[t.id];
      if (!quer) continue;
      const li = corpo.locator(`li[data-trecho="${t.id}"]`);
      for (const m of ex.marcas) await deixar(li.locator(`label.m-${m}`), quer.marcas.includes(m));
      if (quer.severidade) await li.locator(`.cb-sev label[data-v="${quer.severidade}"]`).click();
    }
    if (certo) {
      // fase 1 conferida: a prova pede as correções dos trechos com problema
      await p.locator('.piso-botoes .btn', { hasText: verificar }).click();
      await p.locator('.retorno.fase2').waitFor({ timeout: 3000 });
      for (const t of ex.trechos) {
        const quer = alvo.trechos?.[t.id];
        if (quer?.correcao == null) continue;
        await corpo.locator(`li[data-trecho="${t.id}"] .corr label[data-op="${quer.correcao}"]`).click();
      }
    }
  } else if (ex.tipo === 'contrafactual') {
    for (const [i, par] of ex.pares.entries()) {
      const quer = alvo.pares?.[par.id];
      if (!quer) continue;
      const art = corpo.locator(`article[data-par="${par.id}"]`);
      await art.locator(`label[data-v="${quer.desigual ? 'sim' : 'nao'}"]`).first().click();
      if (quer.desigual && quer.lado) await art.locator(`label[data-v="${quer.lado}"]`).click();
    }
    if (certo && alvo.decisao != null) await corpo.locator('.lab-contra > .lab-tiras label[data-op]').nth(alvo.decisao).click();
  }
}

// Projeto final pela interface. certo = true: a melhor opção de cada escolha e a solução de cada laboratório;
// certo = false: a primeira opção crítica que houver (ou a pior), com os laboratórios certos. Devolve a página no parecer.
export async function jogarProjeto(p, base, { certo = true, lang = 'pt', texto } = {}) {
  const P = C.projeto;
  const R = lang === 'en' ? { comecar: 'Start the project', testar: 'Test the workflow', verificar: 'Record the proof' } : { comecar: 'Começar o projeto', testar: 'Testar o fluxo', verificar: 'Registrar a prova' };
  await p.goto(`${base}?p=${Date.now()}#/projeto`);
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
