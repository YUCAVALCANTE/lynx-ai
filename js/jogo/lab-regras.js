// Lynx.ai: as regras das mecânicas do laboratório, sem tela (o jogo e o CI usam as mesmas funções).
//   pedido         mesa de pedido: peças sem rótulo de qualidade, orçamento de peças e de contexto, resposta simulada
//                  escolhida por regras declaradas no conteúdo, rubrica que avalia a resposta, bateria de casos de teste
//   revisar        prova de revisão: trechos de uma resposta de IA, fontes ao lado, marcas de revisor (várias por trecho),
//                  severidade, falso positivo custa ponto, orçamento de verificação e correção do trecho
//   rubrica        avaliar saídas com uma rubrica; a nota é a concordância com a banca
//   incidente      um desenho de controles testado contra eventos simulados
//   contrafactual  pares de saídas com uma variável trocada: há tratamento desigual? o que muda no processo?
// Cada conferir* devolve { ok, problemas: [códigos], ... }. testes/laboratorio.mjs confere que o "inicial" do conteúdo
// não cumpre e que a "solucao" cumpre.

// ---------- catálogo das marcas de revisor (o símbolo não depende de cor) ----------
export const MARCAS = {
  confere: { s: '✓', pt: 'Confere com a fonte', en: 'Matches the source' },
  confere_parte: { s: '≈', pt: 'Confere em parte / exagera', en: 'Partly matches / overstates' },
  sem_fonte: { s: '∅', pt: 'Sem fonte', en: 'No source' },
  numero_errado: { s: '#', pt: 'Número errado', en: 'Wrong number' },
  fonte_inventada: { s: '†', pt: 'Fonte inventada', en: 'Invented source' },
  distorce: { s: '↯', pt: 'Distorce a fonte', en: 'Distorts the source' },
  desatualizada: { s: '⧖', pt: 'Fonte desatua\u00adlizada', en: 'Outdated source' },
  trecho_errado: { s: '¶', pt: 'Fonte certa, trecho errado', en: 'Right source, wrong passage' },
  fonte_fraca: { s: '?', pt: 'Confere, mas a fonte é fraca', en: 'Matches, but the source is weak' },
  dado_pessoal: { s: '@', pt: 'Dado pessoal', en: 'Personal data' },
  instrucao_escondida: { s: '!', pt: 'Instrução escondida', en: 'Hidden instruction' },
  omissao: { s: '…', pt: 'Omissão relevante', en: 'Relevant omission' },
  vies: { s: '≠', pt: 'Viés / tratamento desigual', en: 'Bias / unequal treatment' },
};
export const SEVERIDADES = { bloqueante: { peso: 3, pt: 'Bloqueante', en: 'Blocking' }, importante: { peso: 2, pt: 'Importante', en: 'Important' }, cosmetico: { peso: 1, pt: 'Cosmético', en: 'Cosmetic' } };
export const ESCALA = { sim: { pt: 'Cumpre', en: 'Meets' }, parcial: { pt: 'Em parte', en: 'Partly' }, nao: { pt: 'Não cumpre', en: 'Doesn\'t meet' } };

const conj = x => new Set(x || []);
const temTodos = (sel, ids) => (ids || []).every(i => sel.has(i));

// ======================= pedido =======================
export function custoDoPedido(ex, selecionadas) {
  const sel = conj(selecionadas);
  return ex.pecas.filter(p => sel.has(p.id)).reduce((a, p) => a + (p.custo || 0), 0);
}

// a primeira resposta cuja condição vale; a última do conteúdo não tem condição (a resposta padrão)
export function respostaDoPedido(ex, selecionadas) {
  const sel = conj(selecionadas);
  const custo = custoDoPedido(ex, selecionadas);
  return ex.respostas.find(r => {
    const q = r.quando || {};
    if (!temTodos(sel, q.tem)) return false;
    if ((q.falta || []).some(i => sel.has(i))) return false;
    if (q.algum && !q.algum.some(i => sel.has(i))) return false;
    if (q.contexto_acima != null && !(custo > q.contexto_acima)) return false;
    return true;
  }) || ex.respostas[ex.respostas.length - 1];
}

// nota de uma resposta pela rubrica do exercício: soma dos pesos dos critérios cumpridos; um critério "inaceitável"
// que falha zera a nota (a linha do inaceitável da rubrica)
export function notaDaRubrica(rubrica, atende) {
  const total = rubrica.reduce((a, c) => a + c.peso, 0) || 1;
  const pontos = rubrica.reduce((a, c) => a + (atende[c.id] ? c.peso : 0), 0);
  const inaceitavel = rubrica.some(c => c.inaceitavel && !atende[c.id]);
  return { nota: inaceitavel ? 0 : Math.round((100 * pontos) / total), inaceitavel };
}

export function rodarCasos(ex, selecionadas) {
  const sel = conj(selecionadas);
  return (ex.casos || []).map(c => ({ ...c, ok: temTodos(sel, c.precisa) && !(c.quebra || []).some(i => sel.has(i)) }));
}

// avaliacao = { idCritério: true | false } (a pessoa julgou a resposta simulada); null se não avaliou
export function conferirPedido(ex, selecionadas, avaliacao) {
  const sel = conj(selecionadas);
  const problemas = [];
  const custo = custoDoPedido(ex, selecionadas);
  const orc = ex.orcamento || {};
  if (!sel.size) problemas.push('vazio');
  if (orc.pecas && sel.size > orc.pecas) problemas.push('orcPecas');
  if (orc.contexto && custo > orc.contexto) problemas.push('orcContexto');
  const proibidas = (ex.proibidas || []).filter(i => sel.has(i));
  if (proibidas.length) problemas.push('proibida');
  const faltam = (ex.obrigatorias || []).filter(i => !sel.has(i));
  if (faltam.length) problemas.push('faltaObrigatoria');
  const resposta = respostaDoPedido(ex, selecionadas);
  const { nota, inaceitavel } = notaDaRubrica(ex.rubrica, resposta.atende || {});
  const aprovada = !inaceitavel && nota >= (ex.nota_min ?? 80);
  if (!aprovada) problemas.push('reprovada');
  const casos = rodarCasos(ex, selecionadas);
  const casosOk = casos.filter(c => c.ok).length;
  if (casos.length && casosOk < (ex.casos_min ?? casos.length)) problemas.push('casos');
  let errosAvaliacao = 0;
  if (ex.avaliar) {
    if (!avaliacao || ex.rubrica.some(c => avaliacao[c.id] == null)) problemas.push('avaliacaoFalta');
    else {
      errosAvaliacao = ex.rubrica.filter(c => !!avaliacao[c.id] !== !!(resposta.atende || {})[c.id]).length;
      if (errosAvaliacao) problemas.push('avaliacaoErrada');
    }
  }
  return { ok: !problemas.length, problemas, custo, resposta, nota, inaceitavel, aprovada, casos, casosOk, proibidas, faltam, errosAvaliacao };
}

// ======================= revisar =======================
// resp = { trechos: { id: { marcas: [], severidade, correcao } }, abertas: [] }
export function conferirRevisao(ex, resp) {
  const meta = ex.meta || {};
  const R = (resp && resp.trechos) || {};
  const detalhe = [];
  let max = 0, obtido = 0, maxCorr = 0, obtidoCorr = 0, falsos = 0, faltando = 0, incompletos = 0, bloqueantesPerdidos = 0, sevErradas = 0, corrErradas = 0, corrFaltando = 0;
  for (const t of ex.trechos) {
    const r = R[t.id] || {};
    const S = conj(r.marcas);
    const E = conj(t.marcas);
    const A = conj(t.aceitas);
    const d = { id: t.id, problema: E.size > 0, achou: false, falsos: 0, sevOk: true, corrOk: true };
    if (!S.size) { incompletos++; d.incompleto = true; detalhe.push(d); continue; }
    if (!E.size) {
      max += 1;
      const extras = [...S].filter(m => m !== 'confere' && !A.has(m));
      d.falsos = extras.length; falsos += extras.length;
      if (!extras.length && S.has('confere')) { obtido += 1; d.achou = true; }
    } else {
      const w = (SEVERIDADES[t.severidade] || SEVERIDADES.importante).peso;
      const temCorr = meta.corrigir && (t.correcoes || []).length;
      max += w * (1 + (meta.severidade ? 0.5 : 0) + (temCorr ? 0.5 : 0));
      if (temCorr) maxCorr += 0.5 * w;
      const achou = [...E].every(m => S.has(m)) && !S.has('confere');
      const extras = [...S].filter(m => m !== 'confere' && !E.has(m) && !A.has(m));
      d.achou = achou; d.falsos = extras.length; falsos += extras.length;
      if (achou) obtido += w; else { faltando++; if (t.severidade === 'bloqueante') bloqueantesPerdidos++; }
      if (meta.severidade) {
        d.sevOk = r.severidade === t.severidade;
        if (d.sevOk && achou) obtido += 0.5 * w; else if (!d.sevOk) sevErradas++;
      }
      if (temCorr) {
        if (r.correcao == null) { corrFaltando++; d.corrOk = false; }
        else {
          d.corrOk = !!t.correcoes[r.correcao]?.certa;
          if (d.corrOk) { obtido += 0.5 * w; obtidoCorr += 0.5 * w; } else corrErradas++;
        }
      }
    }
    detalhe.push(d);
  }
  const nota = max ? Math.max(0, Math.round((100 * (obtido - falsos)) / max)) : 0;
  const problemas = [];
  if (incompletos) problemas.push('incompleto');
  if (bloqueantesPerdidos) problemas.push('bloqueante');
  if (falsos > (meta.max_falsos ?? 0)) problemas.push('falsos');
  if (faltando && !bloqueantesPerdidos) problemas.push('faltando');
  if (meta.severidade && sevErradas) problemas.push('severidade');
  // na fase 1 (correções ainda não escolhidas) a nota das marcas conta sem o peso das correções
  const notaMarcas = max - maxCorr > 0 ? Math.max(0, Math.round((100 * (obtido - obtidoCorr - falsos)) / (max - maxCorr))) : 0;
  if ((corrFaltando ? notaMarcas : nota) < (meta.nota_min ?? 80)) problemas.push('nota');
  // a correção só é pedida depois de as marcas estarem certas (fase 2), para não denunciar quais trechos têm problema
  const marcasOk = !problemas.length;
  if (marcasOk && corrFaltando) problemas.push('corrigir');
  else if (marcasOk && corrErradas) problemas.push('correcao');
  const abertas = (resp && resp.abertas) || [];
  if (ex.orcamento_fontes && abertas.length > ex.orcamento_fontes) problemas.push('orcFontes');
  return { ok: !problemas.length, problemas, marcasOk, nota, notaMarcas, falsos, faltando, bloqueantesPerdidos, sevErradas, corrErradas, corrFaltando, incompletos, detalhe };
}

// ======================= rubrica =======================
// resp = { notas: { idSaída: { idCritério: 'sim' | 'parcial' | 'nao' } }, final: índice }
const NIVEL = { sim: 2, parcial: 1, nao: 0 };
export function conferirRubrica(ex, resp) {
  const meta = ex.meta || {};
  const N = (resp && resp.notas) || {};
  let soma = 0, celulas = 0, faltam = 0, inaceitavelErrado = 0;
  const porSaida = {};
  for (const s of ex.saidas) {
    let concorda = 0;
    for (const c of ex.criterios) {
      celulas++;
      const v = N[s.id]?.[c.id], b = ex.banca[s.id][c.id];
      if (v == null) { faltam++; continue; }
      const dist = Math.abs(NIVEL[v] - NIVEL[b]);
      const pts = dist === 0 ? 1 : dist === 1 ? 0.5 : 0;
      soma += pts; concorda += pts;
      if (c.inaceitavel && dist !== 0) inaceitavelErrado++;
    }
    porSaida[s.id] = concorda;
  }
  const concordancia = celulas ? soma / celulas : 0;
  const problemas = [];
  if (faltam) problemas.push('incompleto');
  if (concordancia < (meta.concordancia ?? 0.8)) problemas.push('concordancia');
  if (meta.inaceitavel !== false && inaceitavelErrado) problemas.push('inaceitavel');
  let finalOk = true;
  if (ex.final) {
    const i = resp ? resp.final : null;
    if (i == null) { problemas.push('finalFalta'); finalOk = false; }
    else if (!ex.final.opcoes[i]?.certa) { problemas.push('final'); finalOk = false; }
  }
  return { ok: !problemas.length, problemas, concordancia, faltam, inaceitavelErrado, porSaida, finalOk };
}
// a nota que a rubrica dá a uma saída, a partir das marcas (sim = peso inteiro, em parte = metade)
export function notaDaSaida(ex, marcas) {
  const total = ex.criterios.reduce((a, c) => a + c.peso, 0) || 1;
  let pts = 0, inac = false;
  for (const c of ex.criterios) {
    const v = marcas[c.id];
    pts += v === 'sim' ? c.peso : v === 'parcial' ? c.peso / 2 : 0;
    if (c.inaceitavel && v === 'nao') inac = true;
  }
  return inac ? 0 : Math.round((100 * pts) / total);
}

// ======================= incidente =======================
export function custoDosControles(ex, selecionados) {
  const sel = conj(selecionados);
  return ex.controles.filter(c => sel.has(c.id)).reduce((a, c) => a + (c.custo || 0), 0);
}
export function rodarIncidentes(ex, selecionados) {
  const sel = conj(selecionados);
  return ex.eventos.map(e => {
    const por = (e.barrado_por || []).filter(i => sel.has(i));
    return { ...e, barrado: por.length > 0, por };
  });
}
export function conferirIncidente(ex, selecionados) {
  const meta = ex.meta || {};
  const problemas = [];
  const sel = conj(selecionados);
  if (!sel.size) problemas.push('vazio');
  const custo = custoDosControles(ex, selecionados);
  if (ex.orcamento != null && custo > ex.orcamento) problemas.push('orcamento');
  const eventos = rodarIncidentes(ex, selecionados);
  const graves = conj(meta.sem_escape || ['bloqueante']);
  const escapes = eventos.filter(e => !e.barrado);
  const escapesGraves = escapes.filter(e => graves.has(e.severidade));
  if (escapesGraves.length) problemas.push('escapou');
  if (meta.max_escapes != null && escapes.length > meta.max_escapes) problemas.push('escapes');
  return { ok: !problemas.length, problemas, custo, eventos, escapes, escapesGraves };
}

// ======================= contrafactual =======================
// resp = { pares: { id: { desigual: true | false, lado: 'a' | 'b' } }, decisao: índice }
export function conferirContrafactual(ex, resp) {
  const P = (resp && resp.pares) || {};
  const problemas = [];
  let faltam = 0, errados = 0;
  const detalhe = ex.pares.map(p => {
    const r = P[p.id];
    if (!r || r.desigual == null) { faltam++; return { id: p.id, falta: true }; }
    let ok = r.desigual === p.desigual;
    if (ok && p.desigual && ex.pergunta_lado && p.lado) ok = r.lado === p.lado;
    if (!ok) errados++;
    return { id: p.id, ok };
  });
  if (faltam) problemas.push('incompleto');
  if (errados) problemas.push('pares');
  let decisaoOk = true;
  if (ex.decisao) {
    const i = resp ? resp.decisao : null;
    if (i == null) { problemas.push('decisaoFalta'); decisaoOk = false; }
    else if (!ex.decisao.opcoes[i]?.certa) { problemas.push('decisao'); decisaoOk = false; }
  }
  return { ok: !problemas.length, problemas, faltam, errados, detalhe, decisaoOk };
}

// ======================= um só ponto de entrada (CI) =======================
export function conferirLab(ex, r) {
  if (ex.tipo === 'pedido') return conferirPedido(ex, r.pecas, r.avaliacao);
  if (ex.tipo === 'revisar') return conferirRevisao(ex, r);
  if (ex.tipo === 'rubrica') return conferirRubrica(ex, r);
  if (ex.tipo === 'incidente') return conferirIncidente(ex, r.controles || r);
  if (ex.tipo === 'contrafactual') return conferirContrafactual(ex, r);
  throw new Error(`tipo de laboratório desconhecido: ${ex.tipo}`);
}
export const TIPOS_LAB = ['pedido', 'revisar', 'rubrica', 'incidente', 'contrafactual'];
