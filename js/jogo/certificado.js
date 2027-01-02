// Lynx.ai: certificado do curso (todas as missões jogáveis), com código de validação e QR pela base comum do hub
// (docs/certificados.md da Code Fauna: sigla LNX, emissão só para quem entrou e concluiu, conferida no banco).
// Sem conta, o certificado aparece sem código, com o aviso de que só o emitido pela conta é validável.
import { t, tx, L, getLang, nomeMundo } from './i18n.js';
import { h, anunciar, limpar } from './ui.js';
import * as E from './estado.js';
import { usuario, nomeUsuario, abrirConta, emitirCertificado, carregarAjudanteCert } from './conta.js';
import { calcularConquistas, selo } from './conquistas.js';
import { provaEl } from './provas.js';

// O curso fecha com todas as missões e, se o conteúdo tiver projeto final, com ele aprovado (missoes['projeto-final'])
export const cursoCompleto = C => C.ordem.length >= (C.total_previsto || 0) && C.ordem.every(id => E.estado().missoes[id]?.concluida) && (!C.projeto || !!E.estado().missoes[C.projeto.id]?.concluida);
const CARGA_HORAS = 16;
// a data nunca deixa o dia sozinho: "26 December 2026" prende o dia ao mês; "26 de dezembro de 2026" prende o dia ao "de" e o ano ao "de"
const dataCert = ms => dataLonga(ms).replace(/^(\d+) /, '$1\u00a0').replace(/ (\S+)$/, getLang() === 'en' ? ' $1' : '\u00a0$1');
const dataLonga = ms => new Intl.DateTimeFormat(getLang() === 'en' ? 'en-GB' : 'pt-BR', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(ms));

const MOTIVOS = {
  precisa_entrar: () => L('Entre com a sua conta Code Fauna para emitir o certificado com código de validação.', 'Sign in with your Code Fauna account to issue the certificate with a verification code.'),
  curso_incompleto: e => { const n = Math.max(1, (e.minimo || 0) - (e.feitos || 0)); return L(`A conta ainda mostra ${n} ${n === 1 ? 'missão' : 'missões'} por concluir. Se você acabou de terminar, espere alguns segundos e tente de novo.`, `Your account still shows ${n} ${n === 1 ? 'mission' : 'missions'} left. If you just finished, wait a few seconds and try again.`); },
  nome_invalido: () => L('O nome precisa ter de 2 a 80 caracteres.', 'The name must be 2 to 80 characters long.'),
  rede: () => L('Não deu para emitir agora. Tente de novo em instantes.', 'Could not issue it right now. Try again in a moment.'),
};

export function telaCertificado(C, raiz) {
  const st = E.estado();
  // o certificado conta as 36 missões do curso, mesmo enquanto parte delas ainda não foi publicada
  const total = Math.max(C.ordem.length, C.total_previsto || 0);
  const publicadas = C.ordem.length;
  const feitas = C.ordem.filter(id => st.missoes[id]?.concluida).length;
  const voltar = h('a', { class: 'voltar', href: '#/' }, '← ', t('voltarEstante'));
  const titulo = L('Certificado', 'Certificate');

  const projetoFalta = C.projeto && !st.missoes[C.projeto.id]?.concluida;
  if (feitas === total && projetoFalta) {
    limpar(raiz).append(h('article', { class: 'pagina-cert envelope' }, voltar,
      h('p', { class: 'sobre' }, 'Lynx.ai'), h('h1', { tabindex: '-1' }, titulo),
      h('p', { class: 'lead' }, L(`Você concluiu as ${total} missões. Falta o projeto final, aprovado com ${C.projeto.minimo}\u00a0de\u00a0100 pontos.`, `You've completed all ${total} missions. The final project is left, passed with ${C.projeto.minimo}\u00a0out\u00a0of\u00a0100 points.`)),
      h('div', { class: 'acoes esq' }, h('a', { class: 'btn ouro', href: '#/projeto' }, L('Fazer o projeto final', 'Do the final project')))));
    return;
  }
  if (feitas < total) {
    limpar(raiz).append(h('article', { class: 'pagina-cert envelope' }, voltar,
      h('p', { class: 'sobre' }, 'Lynx.ai'), h('h1', { tabindex: '-1' }, titulo),
      h('p', { class: 'lead' }, L(`Você concluiu ${feitas} de ${total} missões. O certificado sai quando as ${total} estiverem concluídas${C.projeto ? ' e o projeto final for aprovado' : ''}.`, `You have completed ${feitas} of ${total} missions. The certificate is available once all ${total} are complete${C.projeto ? ' and the final project is passed' : ''}.`)),
      publicadas < total ? h('p', { class: 'small' }, L(`O curso ainda está sendo escrito: ${publicadas} de ${total} missões já estão no espelho; as outras chegam aos poucos.`, `The course is still being written: ${publicadas} of ${total} missions are on the board; the rest arrive bit by bit.`)) : null,
      h('p', { class: 'small' }, L('Com a conta Code Fauna, ele vem com um código e um QR code que qualquer pessoa pode conferir.', 'With a Code Fauna account, it comes with a code and a QR code anyone can verify.')),
      h('div', { class: 'acoes esq' }, h('a', { class: 'btn ouro', href: '#/' }, L('Seguir a jornada', 'Continue the journey')))));
    return;
  }

  const quando = Math.max(...[...C.ordem, ...(C.projeto ? [C.projeto.id] : [])].map(id => st.missoes[id].concluidaEm || Date.now()));
  const notaProjeto = C.projeto ? st.missoes[C.projeto.id]?.nota : null;
  const nomeTxt = h('span', { class: 'cert-nome' });
  const nomeAtual = () => (st.ajustes.nome?.trim() || nomeUsuario() || '').slice(0, 80);
  const pintarNome = () => { nomeTxt.textContent = st.certificado?.nome || nomeAtual() || L('(seu nome)', '(your name)'); };
  const campo = h('input', { id: 'cert-nome', type: 'text', maxlength: '80', autocomplete: 'name', value: nomeAtual() });
  campo.addEventListener('input', () => { E.ajustar('nome', campo.value.slice(0, 80)); if (!st.certificado) pintarNome(); });
  const validacao = h('div', { class: 'cert-validacao', hidden: true });
  const status = h('div', { class: 'cert-status', 'aria-live': 'polite' });
  const carga = h('p', { class: 'cert-carga', hidden: true });

  function mostrarCodigo(cert) {
    limpar(validacao);
    const qr = h('div', { class: 'cert-qr' });
    if (cert.qr) {
      const doc = new DOMParser().parseFromString(cert.qr, 'image/svg+xml');
      if (doc.documentElement?.nodeName === 'svg') qr.append(document.importNode(doc.documentElement, true));
    }
    const url = cert.url || `https://yucavalcante.com/code-fauna/validar/?c=${encodeURIComponent(cert.codigo)}`;
    validacao.append(qr, h('div', {},
      h('p', { class: 'cert-codigo-rot' }, L('Código de validação', 'Verification code')),
      h('p', { class: 'cert-codigo' }, cert.codigo),
      h('p', { class: 'cert-verifique' }, L('Confira a autenticidade em', 'Verify at'), ' ', h('a', { href: url }, 'yucavalcante.com/code-fauna/validar/'))));
    validacao.hidden = false;
    pintarNome();
  }

  const emitir = h('button', { class: 'btn ouro', type: 'button', onclick: async () => {
    emitir.disabled = true;
    limpar(status).append(h('p', {}, L('Emitindo…', 'Issuing…')));
    try {
      const cert = await emitirCertificado(campo.value.trim() || nomeAtual());
      st.certificado = { codigo: cert.codigo, nome: cert.nome, url: cert.url, qr: cert.qr, em: cert.emitido_em };
      E.salvar();
      mostrarCodigo(st.certificado);
      const ok = L('Certificado emitido.', 'Certificate issued.');
      limpar(status).append(h('p', { class: 'ok' }, ok));
      anunciar(`${ok} ${cert.codigo}`);
    } catch (e) {
      limpar(status).append(h('p', { class: 'erro' }, e.texto || (MOTIVOS[e.motivo] || MOTIVOS.rede)(e)),
        e.motivo === 'precisa_entrar' ? h('button', { class: 'btn couro mini', type: 'button', onclick: () => abrirConta() }, L('Entrar', 'Sign in')) : null);
    } finally { emitir.disabled = false; }
  } }, st.certificado?.codigo ? L('Emitir de novo (o código continua o mesmo)', 'Issue again (same code)') : L('Emitir com código', 'Issue with code'));

  // a conta numa faixa discreta: o nome no certificado é uma coisa, entrar na conta (para ganhar o código) é outra
  // a ficha de balcão da Redação: papel picotado, com o furo do arquivo, o nome numa linha de formulário e a conta ao pé
  const blocoEmitir = h('section', { class: 'cert-faixa cert-emitir ficha-balcao', 'aria-label': L('Nome e código de validação', 'Name and verification code') },
    h('p', { class: 'fbc-rot', 'aria-hidden': 'true' }, h('span', {}, L('Ficha de balcão', 'Counter slip')), h('span', {}, L('Certificado · Lynx.ai', 'Certificate · Lynx.ai'))),
    h('p', { class: 'cert-campo' }, h('label', { for: 'cert-nome' }, L('Nome no certificado', 'Name on the certificate')), campo,
      h('small', {}, usuario() ? L('Pode ser diferente do nome da conta. Emitir de novo corrige o nome até 2 vezes, nos 7 dias depois da emissão, e mantém o código.', 'It can differ from the account name. Issuing again fixes the name up to 2 times, within 7 days of issue, and keeps the code.')
        : L('Aparece no certificado na hora. Para imprimir, não precisa de conta.', 'It shows on the certificate right away. No account needed to print.'))),
    h('div', { class: 'cert-conta' },
      usuario()
        ? [h('p', {}, L(`O código de validação é gerado pela sua conta: o banco confere as ${total} missões${C.projeto ? ' e o projeto final' : ''} e cria um código único, com QR code.`, `The verification code comes from your account: the database checks all ${total} missions${C.projeto ? ' and the final project' : ''} and creates a unique code, with a QR code.`)), h('div', { class: 'acoes esq' }, emitir)]
        : [h('p', {}, L('O código de validação sai pela conta Code Fauna. Sem entrar, o certificado imprime sem código.', 'The verification code comes from your Code Fauna account. Without signing in, it prints without a code.')),
          h('div', { class: 'acoes esq' }, h('button', { class: 'btn couro', type: 'button', onclick: () => abrirConta() }, L('Entrar para ter o código', 'Sign in to get the code')))],
      status),
    // imprimir fica na própria ficha, ao pé (a impressão esconde a ficha inteira)
    h('div', { class: 'acoes esq fbc-acoes' }, h('button', { class: 'btn couro', type: 'button', onclick: () => print() }, L('Imprimir ou salvar em PDF', 'Print or save as PDF'))));

  const conquistas = calcularConquistas(C, st).filter(c => c.ganha);
  // a página de capa da Redação Boreal: papel azul-noite, moldura em folha prata e lilás, a Lynx inteira,
  // as 12 provas carimbadas e os selos em discos de folha, cada um com o rótulo na sua faixa
  const certificado = h('section', { class: 'certificado', 'aria-labelledby': 'cert-h' },
    h('div', { class: 'cert-cab' },
      h('div', { class: 'cert-cab-tx' },
        h('p', { class: 'cert-marca' }, L('Code Fauna · Lynx.ai · Redação Boreal', 'Code Fauna · Lynx.ai · Boreal Newsroom')),
        h('h1', { id: 'cert-h', tabindex: '-1' }, L('Certificado de conclusão', 'Certificate of completion'))),
      h('img', { class: 'cert-lynx', src: 'img/lynx-feliz.webp', alt: '', width: 420, height: 500 })),
    h('p', { class: 'cert-texto' }, L('Certificamos que', 'This certifies that'), ' ', nomeTxt, ' ',
      L(`concluiu as ${total} missões dos ${C.mundos.length} mundos de Lynx.ai · Uso crítico de IA no trabalho: entender o que um modelo de linguagem faz e não faz, pedir com objetivo e critérios, dar contexto e fontes, verificar números e afirmações, proteger dados pessoais, escolher ferramentas, supervisionar automações e montar um fluxo que outra pessoa audita${C.projeto ? ', e teve aprovado o projeto final, um fluxo de trabalho com IA que se defende' : ''}.`,
        `completed all ${total} missions across the ${C.mundos.length} worlds of Lynx.ai · Critical use of AI at work: understanding what a language model does and doesn't do, asking with a goal and criteria, giving context and sources, checking numbers and claims, protecting personal data, choosing tools, supervising automations and building a workflow someone else can audit${C.projeto ? ', and passed the final project, an AI workflow that defends itself' : ''}.`)),
    h('ul', { class: 'cert-provas', 'aria-label': L(`As ${C.mundos.length} provas carimbadas`, `All ${C.mundos.length} proofs stamped`) }, C.mundos.map(m => h('li', {}, provaEl(m, 'concluida', C, { classe: 'prova-mini' }), h('span', { class: 'visualmente-oculto' }, `${String(m.numero).padStart(2, '0')} ${nomeMundo(m.numero)}`)))),
    notaProjeto ? h('p', { class: 'cert-projeto' }, L(`Projeto final aprovado com ${notaProjeto}\u00a0de\u00a0100 pela banca da Redação Boreal.`, `Final project passed with ${notaProjeto}\u00a0out\u00a0of\u00a0100 by the Boreal Newsroom panel.`)) : null,
    conquistas.length ? h('ul', { class: 'cert-selos', 'aria-label': L('Selos', 'Badges') }, conquistas.map(c => h('li', { class: 'cert-selo' }, h('span', { class: 'cs-disco' }, selo(c, true)), h('span', { class: 'cs-rot' }, L(c.nome.pt, c.nome.en))))) : null,
    h('div', { class: 'cert-pe' },
      h('div', { class: 'cert-pe-esq' }, carga, h('p', { class: 'cert-data' }, dataCert(quando))),
      h('p', { class: 'assinatura-marta' }, h('span', { class: 'am-nome' }, 'Marta'), h('span', { class: 'am-cargo' }, L('Dra. Marta · diretora jurídica, Redação Boreal', 'Dr. Marta · head of legal, Boreal Newsroom')))),
    validacao,
    h('p', { class: 'cert-nota' }, L('Lynx.ai é um jogo gratuito e de código aberto da Code Fauna. Este certificado registra a conclusão das atividades; não é um diploma nem acreditação profissional.', 'Lynx.ai is a free, open-source Code Fauna game. This certificate records completion of the activities; it is not a diploma or professional accreditation.')));

  pintarNome();
  if (st.certificado?.codigo) mostrarCodigo(st.certificado);
  // carga horária: a mesma tabela de todos os jogos, no ajudante do hub (só aparece se ele responder);
  // enquanto a tabela do hub não tiver o 'ai', vale a carga do curso (36 missões + projeto final, cerca de 16 h)
  carregarAjudanteCert().then(CF => {
    const hrs = CF ? (CF.cargaHoraria?.('ai') || CARGA_HORAS) : null;
    if (hrs) { carga.textContent = L(`Carga horária: ${hrs} h`, `Workload: ${hrs} h`); carga.hidden = false; }
  }).catch(() => {});

  limpar(raiz).append(h('article', { class: 'pagina-cert pronto' }, voltar,
    certificado, blocoEmitir));
}
