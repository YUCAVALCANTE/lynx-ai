// Confere cada exercício do laboratório sem navegador: o "inicial" do conteúdo NÃO cumpre (senão o exercício não
// ensina nada) e a "solucao" cumpre. Também testa as regras com casos feitos à mão (bateria de casos do pedido,
// falso positivo e severidade da revisão, rubrica com critério inaceitável, orçamento do incidente).
// Uso: node testes/laboratorio.mjs
import fs from 'fs';
import { conferirLab, TIPOS_LAB, respostaDoPedido, notaDaRubrica, conferirPedido, conferirRevisao, conferirRubrica, conferirIncidente, conferirContrafactual } from '../js/jogo/lab-regras.js';
const J = JSON.parse(fs.readFileSync(new URL('../conteudo/jogo.json', import.meta.url)));
let n = 0, falhas = 0;
const falha = m => { falhas++; console.log('FALHA', m); };
const conta = {};

const exs = [];
for (const m of Object.values(J.missoes)) for (const [k, ex] of [...m.etapas, m.transf].entries()) if (ex && TIPOS_LAB.includes(ex.tipo)) exs.push([`${m.id}.${k + 1}`, ex]);
if (J.projeto) for (const d of J.projeto.decisoes || []) if (d.lab) exs.push(['projeto', d.lab]);
const entrada = (ex, v) => {
  if (ex.tipo === 'pedido') return Array.isArray(v) ? { pecas: v, avaliacao: null } : v;
  if (ex.tipo === 'incidente') return { controles: v };
  return v;
};
for (const [id, ex] of exs) {
  n++; conta[ex.tipo] = (conta[ex.tipo] || 0) + 1;
  const ini = conferirLab(ex, entrada(ex, ex.inicial));
  const sol = conferirLab(ex, entrada(ex, ex.solucao));
  if (ini.ok) falha(`${id} (${ex.tipo}): o inicial já cumpre a meta`);
  if (!sol.ok) falha(`${id} (${ex.tipo}): a solução não cumpre (${sol.problemas.join(', ')})`);
  // a resposta padrão do pedido é a última e não tem condição; toda resposta precisa ser alcançável por alguma combinação dentro do orçamento
  if (ex.tipo === 'pedido') {
    const ids = ex.pecas.map(p => p.id), max = ex.orcamento?.pecas || ids.length;
    const alcancadas = new Set();
    const combos = (ini, k) => { if (k === 0) return [[]]; const out = []; for (let i = ini; i < ids.length; i++) for (const r of combos(i + 1, k - 1)) out.push([ids[i], ...r]); return out; };
    for (let k = 1; k <= max; k++) for (const c of combos(0, k)) alcancadas.add(respostaDoPedido(ex, c).id);
    for (const r of ex.respostas) if (!alcancadas.has(r.id)) falha(`${id}: a resposta "${r.id}" nunca aparece (regra encoberta por outra)`);
    const aprovadas = ex.respostas.filter(r => { const q = notaDaRubrica(ex.rubrica, r.atende); return !q.inaceitavel && q.nota >= (ex.nota_min ?? 80); });
    if (!aprovadas.length) falha(`${id}: nenhuma resposta passa na rubrica`);
  }
  if (ex.tipo === 'revisar' && ex.orcamento_fontes && (ex.solucao.abrir || []).length > ex.orcamento_fontes) falha(`${id}: a solução abre mais fontes que o orçamento`);
  // na interface a revisão tem duas fases: com as marcas da solução e sem as correções, a prova só pode pedir a fase 2
  if (ex.tipo === 'revisar' && ex.meta?.corrigir) {
    const semCorr = { ...ex.solucao, trechos: Object.fromEntries(Object.entries(ex.solucao.trechos).map(([k, v]) => { const { correcao, ...resto } = v; return [k, resto]; })) };
    const f1 = conferirRevisao(ex, semCorr);
    if (f1.problemas.join() !== 'corrigir') falha(`${id}: as marcas da solução, sem correções, deviam levar à fase 2 (${f1.problemas.join(', ')})`);
  }
}

// ---------- casos feitos à mão ----------
const PED = {
  tipo: 'pedido', pecas: [{ id: 'a', custo: 10 }, { id: 'b', custo: 10 }, { id: 'c', custo: 10 }, { id: 'x', custo: 10 }],
  orcamento: { pecas: 3, contexto: 25 }, proibidas: ['x'], nota_min: 80, avaliar: true,
  rubrica: [{ id: 'r1', peso: 50, inaceitavel: true }, { id: 'r2', peso: 50 }],
  respostas: [{ id: 'boa', quando: { tem: ['a', 'b'] }, atende: { r1: true, r2: true } }, { id: 'ruim', atende: { r1: false, r2: true } }],
  casos: [{ id: 'k1', precisa: ['a'] }, { id: 'k2', precisa: ['b'], quebra: ['c'] }], casos_min: 2,
};
n++;
{
  const ok = conferirPedido(PED, ['a', 'b'], { r1: true, r2: true });
  if (!ok.ok) falha(`pedido à mão: a e b deviam passar (${ok.problemas})`);
  const ruido = conferirPedido(PED, ['a', 'b', 'c'], { r1: true, r2: true });
  if (!ruido.problemas.includes('orcContexto') || !ruido.problemas.includes('casos')) falha(`pedido à mão: a peça c estoura o contexto e quebra o caso k2 (${ruido.problemas})`);
  const proib = conferirPedido(PED, ['a', 'b', 'x'], { r1: true, r2: true });
  if (!proib.problemas.includes('proibida')) falha('pedido à mão: peça proibida não acusada');
  const aval = conferirPedido(PED, ['a', 'b'], { r1: true, r2: false });
  if (!aval.problemas.includes('avaliacaoErrada')) falha('pedido à mão: avaliação errada não acusada');
  if (notaDaRubrica(PED.rubrica, { r1: false, r2: true }).nota !== 0) falha('rubrica: critério inaceitável devia zerar a nota');
}
n++;
{
  const REV = { tipo: 'revisar', meta: { max_falsos: 0, nota_min: 70, severidade: true, corrigir: true },
    trechos: [{ id: 'a', marcas: [] }, { id: 'b', marcas: ['numero_errado'], severidade: 'bloqueante', correcoes: [{ certa: false }, { certa: true }, { certa: false }] }] };
  const certo = { trechos: { a: { marcas: ['confere'] }, b: { marcas: ['numero_errado'], severidade: 'bloqueante', correcao: 1 } } };
  if (!conferirRevisao(REV, certo).ok) falha('revisão à mão: resposta certa não passou');
  const fase2 = conferirRevisao(REV, { trechos: { a: { marcas: ['confere'] }, b: { marcas: ['numero_errado'], severidade: 'bloqueante' } } });
  if (fase2.problemas.join() !== 'corrigir') falha(`revisão à mão: sem correção devia pedir só a fase 2 (${fase2.problemas})`);
  const fp = conferirRevisao(REV, { trechos: { a: { marcas: ['sem_fonte'] }, b: certo.trechos.b } });
  if (!fp.problemas.includes('falsos')) falha('revisão à mão: falso positivo não acusado');
  const tudo = conferirRevisao(REV, { trechos: { a: { marcas: ['confere', 'numero_errado'] }, b: { marcas: ['confere'] } } });
  if (!tudo.problemas.includes('bloqueante')) falha('revisão à mão: "confere" num trecho com erro bloqueante devia falhar');
  const sev = conferirRevisao(REV, { trechos: { a: { marcas: ['confere'] }, b: { marcas: ['numero_errado'], severidade: 'cosmetico', correcao: 1 } } });
  if (!sev.problemas.includes('severidade')) falha('revisão à mão: severidade errada não acusada');
}
n++;
{
  const RUB = { tipo: 'rubrica', meta: { concordancia: 0.75 }, criterios: [{ id: 'c', peso: 1, inaceitavel: true }, { id: 'd', peso: 1 }], saidas: [{ id: 's' }], banca: { s: { c: 'nao', d: 'sim' } } };
  if (!conferirRubrica(RUB, { notas: { s: { c: 'nao', d: 'parcial' } } }).ok) falha('rubrica à mão: vizinho no critério comum devia passar (0,75)');
  if (!conferirRubrica(RUB, { notas: { s: { c: 'parcial', d: 'sim' } } }).problemas.includes('inaceitavel')) falha('rubrica à mão: errar o critério inaceitável devia falhar');
}
n++;
{
  const INC = { tipo: 'incidente', orcamento: 3, meta: { sem_escape: ['bloqueante'] }, controles: [{ id: 'a', custo: 2 }, { id: 'b', custo: 2 }],
    eventos: [{ id: 'e', barrado_por: ['a'], severidade: 'bloqueante' }, { id: 'f', barrado_por: ['b'], severidade: 'cosmetico' }] };
  if (!conferirIncidente(INC, ['a']).ok) falha('incidente à mão: o escape cosmético devia ser aceito');
  if (!conferirIncidente(INC, ['a', 'b']).problemas.includes('orcamento')) falha('incidente à mão: orçamento estourado não acusado');
}
n++;
{
  const CF = { tipo: 'contrafactual', pergunta_lado: true, pares: [{ id: 'p', desigual: true, lado: 'b' }, { id: 'q', desigual: false }], decisao: { opcoes: [{ certa: true }, { certa: false }] } };
  if (!conferirContrafactual(CF, { pares: { p: { desigual: true, lado: 'b' }, q: { desigual: false } }, decisao: 0 }).ok) falha('contrafactual à mão: certo não passou');
  if (conferirContrafactual(CF, { pares: { p: { desigual: true, lado: 'a' }, q: { desigual: false } }, decisao: 0 }).ok) falha('contrafactual à mão: lado errado passou');
  if (conferirContrafactual(CF, { pares: { p: { desigual: true, lado: 'b' }, q: { desigual: true, lado: 'a' } }, decisao: 0 }).ok) falha('contrafactual à mão: "tudo desigual" passou');
}
console.log(`laboratório: ${exs.length} exercícios do conteudo (${Object.entries(conta).map(([k, v]) => `${k} ${v}`).join(', ')}) e ${n - exs.length} grupos de regras, ${falhas} falhas`);
if (!exs.length || falhas) process.exit(1);
