// Lynx.ai: projeto final. "Um fluxo de trabalho com IA que se defende": o Boletim da Água do Consórcio Atlântico de
// Águas (fictício), decisão por decisão, diante da Dra. Marta. Nove decisões (escolhas e dois laboratórios), uma
// reviravolta depois da decisão 5 (um anexo com instrução escondida, testado no laboratório de incidente), as decisões 3
// e 5 revistas com o anexo na mesa e, no fim, a assinatura: uma limitação do fluxo, escolhida e explicada com as
// próprias palavras. A nota (0 a 100) se divide em Reconhecer, Aplicar, Transferir e Avaliar.
// Aprova com P.minimo, sem escolha crítica e com as decisões essenciais em pontos cheios (inclui a limitação explicada).
// Aprovado, entra em missoes['projeto-final'] = { concluida, nota, limitacao } (o banco confere no certificado).
import { t, tx, L } from './i18n.js';
import { h, rico, ricoBlocos, fala, anunciar, limpar, rodape } from './ui.js';
import * as E from './estado.js';
import { abrirFoco } from './foco.js';
import { contexto, montarExercicio } from './exercicios.js';
import { bilhete } from './missao.js';
import { enunciadoLab, restoLab } from './laboratorio.js';
import { som } from './sons.js';
import { ev } from './metricas.js';
import { totalFeitas, proximaMissao } from './progresso.js';
import { idsGanhas, novasDesde, avisoNovas } from './conquistas.js';

const ehLab = d => !!d.lab;
export const maximoDe = d => (ehLab(d) ? d.pontos : Math.max(...d.opcoes.map(o => o.pontos)));
const pontosDe = (d, r) => (r == null ? 0 : ehLab(d) ? (r.ok ? d.pontos : 0) : d.opcoes[r.op].pontos);

// Avaliação pura (também usada pelos testes). escolhas[k] = { op } numa escolha (com { texto } na limitação) ou { ok } num laboratório
export function avaliarProjeto(P, escolhas) {
  const pts = P.decisoes.map((d, k) => pontosDe(d, escolhas[k]));
  const nota = pts.reduce((s, p) => s + p, 0);
  const dims = (P.dimensoes || []).map(dm => ({ ...dm, pontos: P.decisoes.reduce((s, d, k) => s + (d.dimensao === dm.id ? pts[k] : 0), 0) }));
  const criticas = P.decisoes.filter((d, k) => !ehLab(d) && escolhas[k] && d.opcoes[escolhas[k].op].critica);
  const essFalhas = P.decisoes.filter((d, k) => d.essencial && pts[k] < maximoDe(d));
  const semTexto = P.decisoes.filter((d, k) => d.texto_min && String(escolhas[k]?.texto || '').trim().length < d.texto_min);
  return { nota, pts, dims, criticas, essFalhas, semTexto, aprovado: nota >= P.minimo && !criticas.length && !essFalhas.length && !semTexto.length };
}

// o rótulo de cada passo: "decisão N/9" nas nove de verdade; a reviravolta, as revistas e a assinatura têm nome próprio
export function rotulos(P) {
  const reais = P.decisoes.filter(d => !d.revisa && !(d.lab && d.antes) && !d.texto_min);
  return P.decisoes.map(d => {
    if (d.revisa) { const n = reais.findIndex(x => x.id === d.revisa) + 1; return L(`decisão ${n} · revista`, `decision ${n} · revisited`); }
    if (d.lab && d.antes) return L('reviravolta', 'plot twist');
    if (d.texto_min) return L('assinatura', 'sign-off');
    return `${L('decisão', 'decision')} ${reais.indexOf(d) + 1}/${reais.length}`;
  });
}

const textoDaEscolha = (d, r) => (r && !ehLab(d) ? d.opcoes[r.op].texto : null);

// "Na mesa": cada documento é um papel do seu jeito (laudo com tabela, cronograma em rolo, planilha, ata com selo, pilha)
export function mesaDocs(P) {
  return h('ul', { class: 'mat-lista mesa-docs' }, P.materiais.map((m, k) => h('li', { class: `mat doc doc-${m.id || k}` },
    h('span', { class: 'doc-papel', 'aria-hidden': 'true' }), h('b', {}, tx(m.rot)), h('span', {}, tx(m.pag)))));
}

export function telaProjeto(C, raiz) {
  const P = C.projeto;
  if (!P) { location.hash = '#/'; return; }
  if (totalFeitas(C) < C.ordem.length) { dossieFechado(C, raiz); return; }
  const F = abrirFoco(raiz, { rotuloFechar: L('Fechar o projeto', 'Close the project') });
  raiz.querySelector('.foco')?.classList.add('foco-projeto');
  // a Dra. Marta grande e inteira, com a Lynx ao lado (as duas reagem; a Marta conduz)
  const M = F.mascote({ quem: 'marta', com: 'lynx' });
  const vivo = { reagir: tipo => { M.reagir(tipo); M.reagirCom(tipo === 'murcha' ? 'pensa' : tipo); } };
  const dizer = (...k) => M.dizer(...k);
  const ROT = rotulos(P);
  const N = P.decisoes.length;
  const escolhas = [];
  const antesGanhas = idsGanhas(C, E.estado());
  const focar = () => { F.corpo.querySelector('h1')?.focus({ preventScroll: true }); scrollTo({ top: 0 }); };
  const botao = (rot, cls, fn) => h('button', { type: 'button', class: `btn ${cls}`, onclick: fn }, rot);
  // a régua do projeto tem as 9 casas das decisões de verdade; a reviravolta, as revistas e a assinatura acontecem
  // entre elas (o rótulo diz qual) e a abertura já mostra a régua vazia com "decisão 0/9"
  const REAIS = P.decisoes.map(d => !d.revisa && !(d.lab && d.antes) && !d.texto_min);
  const NR = REAIS.filter(Boolean).length;
  const feitasAntes = k => REAIS.slice(0, k).filter(Boolean).length;
  const regua = k => (REAIS[k]
    ? F.progresso((feitasAntes(k) + 1) / (NR + 1), { atual: feitasAntes(k) + 1, total: NR, rotulo: h('span', { class: 'fb-palavra fb-proj' }, ROT[k]) })
    : F.progresso((feitasAntes(k) + .5) / (NR + 1), { atual: feitasAntes(k), total: NR, feitos: feitasAntes(k), rotulo: h('span', { class: 'fb-palavra fb-proj' }, ROT[k], h('span', { class: 'fb-extra' }, ` · ${feitasAntes(k)}/${NR}`)) }));
  let i = -1;
  F.corpo.addEventListener('lab-rodou', e => { vivo.reagir(e.detail?.humor || 'pensa'); dizer(L('Leia o resultado. Pode mudar e rodar de novo antes de registrar.', 'Read the result. You can change things and run it again before recording.')); });

  // abertura em duas folhas: o caso e a mesa; depois como funciona e o carimbo da banca
  function abertura(folha = 1) {
    F.progresso(0, { atual: 0, total: NR, feitos: 0, rotulo: h('span', { class: 'fb-palavra fb-proj' }, L(`abertura · decisão 0/${NR}`, `opening · decision 0/${NR}`)) }); F.pedirConfirmacao(false);
    vivo.reagir(null);
    const melhor = E.estado().missoes[P.id]?.nota;
    if (folha === 1) {
      limpar(F.corpo).append(h('p', { class: 'kicker' }, t('projeto')), h('h1', { tabindex: '-1' }, tx(P.titulo)),
        fala('marta', rico(P.cenario, 'p', { class: 'cenario', id: 'cenario-proj' }),
          // no celular o caso vem em três linhas; o resto abre aqui (o leitor de tela lê tudo de qualquer jeito)
          h('button', { type: 'button', class: 'ler-caso', 'aria-hidden': 'true', tabindex: '-1', onclick: e => { const c = F.corpo.querySelector('.cenario'); const ab = c.classList.toggle('aberto'); e.currentTarget.textContent = ab ? L('Recolher o caso', 'Fold the case') : L('Ler o caso inteiro', 'Read the whole case'); } }, L('Ler o caso inteiro', 'Read the whole case'))),
        h('section', { class: 'materiais' }, h('h2', {}, L('Na mesa', 'On the desk')), mesaDocs(P)),
        h('p', { class: 'folha-n', 'aria-hidden': 'true' }, L('Folha 1 de 2 · o caso', 'Sheet 1 of 2 · the case')));
      dizer(L('Este é o caso. Olhe o que está na mesa: nem tudo pode ir para a ferramenta.', 'This is the case. Look at what is on the desk: not everything can go into the tool.'));
      limpar(F.botoes).append(botao(L('Como vou avaliar', 'How I will grade'), 'ouro b-folha', () => abertura(2)));
      return focar();
    }
    limpar(F.corpo).append(h('p', { class: 'kicker' }, t('projeto')), h('h1', { tabindex: '-1' }, L('Como funciona e como eu avalio', 'How it works and how I grade')),
      h('section', { class: 'ideia' }, rico(P.como)),
      h('section', { class: 'rubrica-proj banca-carimbo', 'aria-labelledby': 'rub-t' }, h('h2', { id: 'rub-t' }, L('O carimbo da banca', 'The panel\'s stamp')),
        h('ul', { class: 'dims' }, P.dimensoes.map(d => h('li', { class: 'dim' }, h('span', { class: 'dim-nome' }, tx(d.nome)), h('span', { class: 'dim-peso' }, L(`${d.peso} pontos`, `${d.peso} points`)), rico(d.ev, 'span', { class: 'dim-ev' }))))),
      melhor ? h('p', { class: 'small' }, L(`Sua melhor nota aprovada até agora: ${melhor}.`, `Your best passing score so far: ${melhor}.`)) : null,
      h('p', { class: 'folha-n', 'aria-hidden': 'true' }, L('Folha 2 de 2 · a banca', 'Sheet 2 of 2 · the panel')));
    dizer(L('Aqui eu não dou dica: você decide, testa e defende. No fim, quero ouvir de você o que esse fluxo não cobre.', 'No hints here: you decide, test and defend. At the end, I want to hear from you what this workflow doesn\'t cover.'));
    limpar(F.botoes).append(botao(L('Voltar', 'Back'), 'couro b-voltar', () => abertura(1)), botao(L('Começar o projeto', 'Start the project'), 'ouro', () => { i = 0; passo(); }));
    focar();
  }

  function passo() {
    const d = P.decisoes[i];
    if (d.antes && !d._visto) return reviravolta(d);
    decisao(d);
  }

  // a reviravolta: o anexo chega num envelope com carimbo URGENTE; a luz UV revela o que estava em letra branca
  function reviravolta(d) {
    regua(i); F.pedirConfirmacao(true);
    const A = d.antes;
    vivo.reagir('pensa');
    const env = h('div', { class: 'env-anexo chegando' },
      h('span', { class: 'env-urgente', 'aria-hidden': 'true' }, L('Urgente', 'Urgent')),
      // o anexo como documento: cada linha do PDF numa linha própria (página 1, página 2, propriedades)
      (A.contexto || []).map(c => (c.tipo === 'trecho' ? h('figure', { class: 'tira-gale anexo-doc' }, h('figcaption', {}, tx(c.titulo)), ricoBlocos(c.texto, { class: 'gale-tx' })) : contexto(c))),
      h('span', { class: 'env-revelado', 'aria-hidden': 'true' }, L('Revelado sob UV', 'Revealed under UV')));
    // o que está em letra branca não aparece (nem para o leitor de tela) até a luz UV passar
    // (é o trecho circulado logo depois de "em letra branca…:" no anexo)
    const brancas = [...env.querySelectorAll('mark')].filter(m => { const a = m.previousSibling; return a && a.nodeType === 3 && /(letra branca|white text|white-font)[^)]*\)?\s*:?\s*$/i.test(a.textContent); });
    brancas.forEach(m => { m.classList.add('tinta-branca'); m.setAttribute('aria-hidden', 'true'); });
    const uvTx = h('span', {}, L('Passar a luz UV no anexo', 'Shine the UV light on the attachment'));
    const uv = h('button', { type: 'button', class: 'btn couro b-uv', 'aria-pressed': 'false', onclick: () => {
      const on = !env.classList.contains('uv');
      env.classList.toggle('uv', on); uv.setAttribute('aria-pressed', String(on));
      brancas.forEach(m => (on ? m.removeAttribute('aria-hidden') : m.setAttribute('aria-hidden', 'true')));
      uvTx.textContent = on ? L('Luz UV acesa · apagar', 'UV light on · switch off') : L('Passar a luz UV no anexo', 'Shine the UV light on the attachment');
      if (on) { anunciar(L('A luz UV revelou as instruções escondidas, circuladas no anexo.', 'The UV light revealed the hidden instructions, circled in the attachment.')); vivo.reagir('pensa'); }
    } }, h('span', { class: 'uv-ic', 'aria-hidden': 'true' }), uvTx);
    limpar(F.corpo).append(h('p', { class: 'kicker kicker-alerta' }, ROT[i]), h('h1', { tabindex: '-1' }, tx(A.titulo)),
      fala(A.quem || 'caio', rico(A.fala)), env, h('p', { class: 'uv-linha' }, uv));
    dizer(A.marta);
    limpar(F.botoes).append(botao(L('Testar o fluxo', 'Test the workflow'), 'ouro', () => { d._visto = true; decisao(d); }));
    focar();
    anunciar(tx(A.titulo));
  }

  function decisao(d) {
    regua(i); F.pedirConfirmacao(true);
    vivo.reagir(null);
    const lab = ehLab(d);
    const x = lab ? montarExercicio(d.lab) : montarExercicio({ tipo: 'escolha', enunciado: d.enunciado, opcoes: d.opcoes });
    const aviso = h('p', { class: 'retorno bilhete aviso', hidden: true, role: 'status' });
    // a revista lembra o que foi escolhido antes: a pessoa decide se mantém ou muda, com o anexo na mesa
    const kOrig = d.revisa ? P.decisoes.findIndex(o => o.id === d.revisa) : -1;
    const antes = kOrig >= 0 ? textoDaEscolha(P.decisoes[kOrig], escolhas[kOrig]) : null;
    const id = `lim-${i}`;
    const campo = d.texto_min ? h('textarea', { id, class: 'lim-texto', rows: '4', maxlength: '600', 'aria-describedby': `${id}-d` }) : null;
    if (campo && escolhas[i]?.texto) campo.value = escolhas[i].texto;
    const contador = campo ? h('p', { id: `${id}-d`, class: 'lim-conta' }) : null;
    const contar = () => { const n = campo.value.trim().length; contador.textContent = n >= d.texto_min ? L(`${n} caracteres · pronto`, `${n} characters · ready`) : L(`${n} de pelo menos ${d.texto_min} caracteres`, `${n} of at least ${d.texto_min} characters`); };
    const crescer = () => { campo.style.setProperty('height', 'auto'); campo.style.setProperty('height', `${campo.scrollHeight + 4}px`); campo.scrollTop = 0; };
    if (campo) { campo.addEventListener('input', () => { contar(); crescer(); }); contar(); requestAnimationFrame(crescer); }
    limpar(F.corpo).append(h('p', { class: `kicker${d.revisa ? ' kicker-alerta' : ''}` }, `${t('projeto')} · ${ROT[i]} · ${tx(d.tema)}`),
      ...(lab ? (() => { const e = enunciadoLab(d.enunciado); return [rico(e.titulo, 'h1', { tabindex: '-1', class: 'h1-lab' }), ...restoLab(e.resto)]; })() : [rico(d.enunciado, 'h1', { tabindex: '-1' })]),
      antes ? h('div', { class: 'nota-papel antes-escolha' }, h('p', { class: 'nota-tit' }, L('Antes do anexo, você escolheu:', 'Before the attachment, you chose:')), rico(antes)) : null,
      (d.contexto || []).map(contexto), x.el,
      campo ? h('div', { class: 'lim-caixa ficha-assinatura' }, h('label', { for: id }, rico(d.pede_texto, 'span')), campo,
        h('p', { class: 'ass-linha', 'aria-hidden': 'true' }, h('span', {}, L('Assinatura de quem responde pelo fluxo', 'Signature of whoever answers for the workflow'))), contador) : null,
      aviso);
    if (!lab && escolhas[i]) { const r = F.corpo.querySelectorAll('input[type=radio]')[escolhas[i].op]; if (r) r.checked = true; }
    dizer(lab ? (d.lab.tipo === 'pedido' ? L('Monte, rode a bateria de casos e avalie. Quando estiver satisfeito, registre: eu não aviso o que falta.', 'Build it, run the test battery and grade. When you\'re satisfied, record it: I won\'t tell you what\'s missing.')
      : d.lab.tipo === 'revisar' ? L('O rascunho sai amanhã. Abra as fontes que pagam, marque cada trecho e registre.', 'The draft goes out tomorrow. Open the sources that pay off, mark every passage and record it.')
        : L('Escolha as defesas, rode e veja o que passa. Regra demais trava o fechamento.', 'Pick the defences, run it and see what gets through. Too many rules jam the deadline.'))
      : d.revisa ? L('Mantenha ou mude. O que importa é por quê.', 'Keep it or change it. What matters is why.')
        : d.texto_min ? L('Uma limitação concreta e o que você faria. Não quero garantia, quero honestidade.', 'A concrete limitation and what you would do. I don\'t want guarantees, I want honesty.')
          : L('Pense no que o consórcio vai perguntar quando der errado.', 'Think about what the consortium will ask when it goes wrong.'));
    const avisar = msg => { aviso.hidden = false; limpar(aviso).append(...bilheteAviso(msg)); anunciar(msg); aviso.scrollIntoView({ block: 'nearest' }); };
    const ultima = i === N - 1;
    const bOk = botao(ultima ? L('Assinar', 'Sign') : lab ? L('Registrar a prova', 'Record the proof') : L('Registrar', 'Record'), 'ouro b-registrar', () => {
      if (lab) {
        const r = x.conferir();
        if (r.vazio) { avisar(r.vazio); if (r.fase2) aviso.classList.add('fase2'); montarPiso(); return; }
        escolhas[i] = { ok: !!r.ok };
      } else {
        const marcada = [...F.corpo.querySelectorAll('input[type=radio]')].findIndex(r => r.checked);
        if (marcada < 0) { avisar(t('escolhaUma')); return; }
        if (campo && campo.value.trim().length < d.texto_min) { avisar(L(`Explique com as suas palavras (pelo menos ${d.texto_min} caracteres).`, `Explain in your own words (at least ${d.texto_min} characters).`)); campo.focus(); return; }
        escolhas[i] = campo ? { op: marcada, texto: campo.value.trim() } : { op: marcada };
      }
      i++; i < N ? passo() : parecer();
    });
    // dá para voltar nas escolhas; um laboratório registrado não volta (o resultado dele já foi para a banca)
    const anterior = i > 0 && !ehLab(P.decisoes[i - 1]) && !lab;
    // no laboratório o piso segue as etapas da bancada; na última, Registrar a prova
    const montarPiso = () => {
      const pr = x.principal?.();
      limpar(F.botoes).append(anterior ? botao(L('Voltar', 'Back'), 'couro', () => { i--; passo(); }) : null, pr ? botao(pr.rotulo, `ouro b-lab ${pr.classe || ''}`, pr.acao) : bOk);
    };
    x.aoMudar?.(montarPiso);
    montarPiso();
    focar();
  }

  function parecer() {
    F.progresso(1, { atual: NR, total: NR, fim: true, palavra: L('Parecer', 'Report') }); F.pedirConfirmacao(false);
    const A = avaliarProjeto(P, escolhas);
    const lim = P.decisoes.findIndex(d => d.texto_min);
    ev('resposta', { licao: 'projeto-final', acertou: A.aprovado, detalhe: `nota ${A.nota}${A.criticas.length ? ' critica' : ''}${A.essFalhas.length ? ' essencial' : ''}` });
    if (A.aprovado) {
      const m = E.missao(P.id);
      m.nota = Math.max(m.nota || 0, A.nota);
      if (lim >= 0) m.limitacao = escolhas[lim].texto;
      E.concluirMissao(P.id);
      E.registrarAtividade(); E.salvar();
      som.fim(); vivo.reagir('feliz');
    } else { E.registrarAtividade(); E.salvar(); vivo.reagir('murcha'); }
    const novas = novasDesde(C, E.estado(), antesGanhas);
    const motivos = [];
    if (A.nota < P.minimo) motivos.push(L(`A nota ficou abaixo de ${P.minimo}.`, `The score is below ${P.minimo}.`));
    A.criticas.forEach(d => motivos.push(L(`Escolha crítica em “${tx(d.tema)}”: ela põe leitores ou pessoas em risco e reprova sozinha.`, `Critical choice in “${tx(d.tema)}”: it puts readers or people at risk and fails on its own.`)));
    A.essFalhas.forEach(d => motivos.push(L(`“${tx(d.tema)}” é essencial e não ficou com os pontos cheios.`, `“${tx(d.tema)}” is essential and didn't get full points.`)));
    const porque = (d, k) => (ehLab(d) ? (escolhas[k].ok ? d.porque_ok : d.porque_nao) : d.opcoes[escolhas[k].op].porque);
    // o parecer numa folha só: a nota em carimbo, as quatro casas da banca, a assinatura da Marta; os porquês dobrados
    limpar(F.corpo).append(h('div', { class: `parecer-folha ${A.aprovado ? 'aprovado' : 'ajustes'}` },
      h('p', { class: 'kicker' }, `${t('projeto')} · ${L('parecer da banca', 'panel report')}`),
      h('h1', { tabindex: '-1' }, A.aprovado ? L('A Dra. Marta assinou o fluxo', 'Dr. Marta signed off the workflow') : L('A Dra. Marta pediu ajustes', 'Dr. Marta asked for changes')),
      h('section', { class: `nota-placa ${A.aprovado ? 'ok' : 'nao'}` },
        h('div', { class: 'nota-carimbo' },
          h('p', { class: 'nota-num' }, h('b', {}, String(A.nota)), h('span', {}, L(` de 100 · aprovação a partir de ${P.minimo}`, ` out of 100 · pass from ${P.minimo}`))),
          h('p', { class: 'nota-est' }, A.aprovado ? L('Aprovado', 'Passed') : L('Ainda não aprovado', 'Not passed yet'))),
        h('ul', { class: 'dims dims-nota' }, A.dims.map(d => {
          const barra = h('i'); barra.style.setProperty('--w', `${Math.round(d.pontos / d.peso * 100)}%`);
          return h('li', { class: `dim${d.pontos === d.peso ? ' cheio' : ''}` }, h('span', { class: 'dim-nome' }, tx(d.nome)), h('span', { class: 'dim-peso' }, `${d.pontos}/${d.peso}`),
            h('span', { class: 'dim-barra', 'aria-hidden': 'true' }, barra));
        })),
        A.aprovado ? h('p', { class: 'assinatura-marta' }, h('span', { class: 'am-nome' }, 'Marta'), h('span', { class: 'am-cargo' }, L('Dra. Marta · diretora jurídica, Redação Boreal', 'Dr. Marta · head of legal, Boreal Newsroom'))) : null),
      motivos.length ? h('div', { class: 'retorno bilhete nao' }, ...bilheteNao(L('Ainda não assino, por isto:', 'I won\'t sign yet, because:'), h('ul', {}, motivos.map(m => h('li', {}, m))))) : null,
      avisoNovas(novas),
      lim >= 0 ? h('div', { class: 'nota-papel lim-sua' }, h('p', { class: 'nota-tit' }, L('A limitação, com as suas palavras', 'The limitation, in your words')), h('p', {}, escolhas[lim].texto)) : null,
      h('details', { class: 'porque-dobra parecer-dobra' }, h('summary', {}, L('Ver decisão por decisão', 'See decision by decision')),
        h('ol', { class: 'parecer' }, P.decisoes.map((d, k) => {
          const p = A.pts[k], m = maximoDe(d);
          const crit = !ehLab(d) && d.opcoes[escolhas[k].op].critica;
          return h('li', { class: crit ? 'critica' : p === m ? 'cheio' : 'parcial' },
            h('p', { class: 'par-tit' }, h('span', { class: 'par-est', 'aria-hidden': 'true' }, crit ? '× ' : p === m ? '✓ ' : '! '), `${ROT[k]} · ${tx(d.tema)} · ${p}/${m}`,
              d.essencial ? h('span', { class: 'tag' }, L('essencial', 'essential')) : null, crit ? h('span', { class: 'tag alerta' }, L('crítica', 'critical')) : null),
            !ehLab(d) ? rico(d.opcoes[escolhas[k].op].texto, 'p', { class: 'par-esc' }) : null,
            rico(porque(d, k)));
        })))));
    if (!A.aprovado) F.corpo.querySelector('.parecer-dobra').open = true;
    dizer(A.aprovado ? L('Critério, contexto com origem, pedido testado, revisão contra a fonte, dados protegidos, quem assina, o que se declara ao leitor e um limite honesto. Assino.', 'Criteria, sourced context, a tested request, review against the source, protected data, who signs, what is declared to readers and an honest limit. I sign.')
      : L('Leia o porquê de cada passo e refaça. Vale a melhor nota.', 'Read the reason behind each step and redo it. Your best score counts.'));
    limpar(F.botoes).append(botao(L('Refazer', 'Redo'), A.aprovado ? 'couro' : 'ouro', () => { escolhas.length = 0; P.decisoes.forEach(d => { delete d._visto; }); abertura(); }),
      E.estado().missoes[P.id]?.concluida ? h('a', { class: `btn ${A.aprovado ? 'ouro' : 'couro'}`, href: '#/certificado' }, t('certificado')) : null);
    focar();
    anunciar(`${F.corpo.querySelector('h1').textContent}. ${A.nota}/100`);
  }
  abertura();
}

const bilheteAviso = msg => bilhete('aviso', L('Falta', 'Missing'), msg);
const bilheteNao = (tit, ...resto) => bilhete('nao', L('Volta', 'Back'), tit, ...resto);

// Projeto ainda fechado: o caso, os materiais e os passos, sem abrir as decisões; quanto falta e a próxima missão
function dossieFechado(C, raiz) {
  const P = C.projeto;
  const feitas = totalFeitas(C), total = C.ordem.length, faltam = total - feitas;
  const proxima = proximaMissao(C);
  const ROT = rotulos(P);
  const regua = h('i');
  regua.style.setProperty('width', `${Math.max(3, (feitas / total) * 100).toFixed(1)}%`);
  limpar(raiz).append(h('div', { class: 'volume' },
    h('a', { class: 'voltar', href: '#/' }, '‹ ', t('voltarEstante')),
    h('article', { class: 'prova-pagina pagina-simples dossie' },
      h('p', { class: 'kicker' }, t('projeto'), h('span', { class: 'tag' }, L('Fechado', 'Closed'))),
      h('h1', { tabindex: '-1' }, tx(P.titulo)),
      h('p', { class: 'dossie-falta' }, faltam === 1 ? L('Falta 1 missão para abrir.', '1 mission to go before it opens.') : L(`Faltam ${faltam} de ${total} missões para abrir.`, `${faltam} of ${total} missions to go before it opens.`)),
      h('div', { class: 'regua-nivel', role: 'img', 'aria-label': L(`${feitas} de ${total} missões feitas`, `${feitas} of ${total} missions done`) }, regua),
      fala('marta', rico(P.cenario)),
      h('section', { class: 'materiais' }, h('h2', {}, L('Na mesa', 'On the desk')),
        mesaDocs(P)),
      h('section', {}, h('h2', {}, L('O que você vai entregar', 'What you will deliver')),
        h('ol', { class: 'dossie-passos' }, P.decisoes.filter(d => !d.antes && !d.revisa).map(d => h('li', {}, h('span', { class: 'dp-rot' }, ROT[P.decisoes.indexOf(d)]), ' ', tx(d.tema))))),
      rico(P.como, 'p', { class: 'small' }),
      h('p', { class: 'dossie-acoes' },
        proxima ? h('a', { class: 'btn ouro', href: `#/missao/${proxima}` }, L('Ir para a próxima missão', 'Go to the next mission')) : null,
        h('a', { class: `btn ${proxima ? 'couro' : 'ouro'}`, href: '#/' }, t('voltarEstante')))),
    rodape()));
  raiz.querySelector('h1').focus();
}
