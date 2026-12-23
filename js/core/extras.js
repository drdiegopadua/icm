/* Facilidades do sistema (busca Ctrl+K, ajuda por tela e Desfazer):
   busca Ctrl+K com ações, ajuda "?" por tela, primeiros passos e "Desfazer" nas exclusões. */
(function () {
  const I = (n, s) => ICM.icon(n, s);
  const esc = s => ICM.util.esc(s);
  const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

  // ---------- Ações rápidas da busca ----------
  const ACOES = () => [
    ICM.auth.can('alunos.editar') && { label: 'Nova matrícula', sub: 'Cadastrar aluno', icon: 'userPlus', href: '#/alunos/novo', termos: 'novo aluno matricular cadastrar' },
    { label: 'Fazer chamada', sub: 'Presença pelo celular', icon: 'userCheck', href: '#/chamada', termos: 'presenca frequencia aula' },
    { label: 'Rotina do dia', sub: 'Aulas e pendências de hoje', icon: 'sun', href: '#/rotina', termos: 'hoje' },
    ICM.auth.can('importar.dados') && { label: 'Importar planilha do Excel', sub: 'Alunos, turmas, equipe e mais', icon: 'upload', href: '#/importar', termos: 'excel planilha importar' },
    { label: 'Relatórios e prestação de contas', icon: 'fileText', href: '#/relatorios', termos: 'relatorio pdf financiador' },
    { label: 'Imprimir esta tela', icon: 'fileText', run: () => window.print(), termos: 'imprimir pdf' }
  ].filter(Boolean);

  // Outras palavras que as pessoas usam para procurar cada tela
  const SINONIMOS = {
    '#/usuarios': 'senha login acesso permissao perfil conta usuario cargo bloquear',
    '#/equipe': 'rh recursos humanos professor funcionario colaborador contrato salario ferias ponto',
    '#/assinaturas-equipe': 'assinatura rubrica',
    '#/dados': 'backup copia seguranca lgpd privacidade exportar restaurar',
    '#/config': 'configuracao ajustes instituicao logo cnpj',
    '#/auditoria': 'historico log quem fez alteracoes registro',
    '#/patrimonio': 'bem bens instrumento emprestimo inventario tombo devolucao manutencao',
    '#/estoque': 'material consumo almoxarifado',
    '#/financeiro': 'dinheiro despesa receita pagamento conta caixa nota fiscal',
    '#/pedidos-familia': 'aprovar aceitar solicitacao pedido ponto van justificativa falta cadastro',
    '#/chamada': 'presenca falta frequencia',
    '#/avisos': 'whatsapp mensagem comunicado',
    '#/avisos-celular': 'push notificacao app',
    '#/espera': 'fila vaga inscricao matricula app',
    '#/turmas': 'aula horario apostila professor sala',
    '#/relatorios': 'prestacao de contas pdf imprimir financiador mrosc',
    '#/projetos': 'termo de fomento edital financiador',
    '#/eventos': 'viagem apresentacao campeonato transporte van',
    '#/agenda': 'sala espaco reserva',
    '#/social': 'assistente social visita familia vulnerabilidade',
    '#/certificados': 'diploma declaracao',
    '#/documentos': 'estatuto ata cnd certidao'
  };
  function paginas() {
    const nav = (ICM.app && ICM.app.navItens) ? ICM.app.navItens() : [];
    return nav.flatMap(n => n.itens ? n.itens.map(x => ({ label: x.label, sub: x.desc || n.label, icon: x.icon, href: x.href, termos: SINONIMOS[x.href] || '', grupo: 'Ir para' })) : [{ label: n.label, icon: n.icon, href: n.href, termos: SINONIMOS[n.href] || '', grupo: 'Ir para' }]);
  }

  let aberta = null;
  function paleta() {
    if (aberta) return aberta.fechar();
    const fundo = document.createElement('div');
    fundo.className = 'nx4-paleta-fundo';
    fundo.innerHTML = `<div class="nx4-paleta" role="dialog" aria-modal="true" aria-label="Buscar ou fazer algo">
      <div class="nx4-paleta-campo">${I('search', 20)}<input placeholder="Digite um nome, uma página ou o que quer fazer (ex.: nova)" aria-label="Buscar"><kbd>Esc</kbd></div>
      <div class="nx4-paleta-lista"></div>
      <div class="nx4-paleta-rodape"><span><kbd>↑</kbd><kbd>↓</kbd> navegar</span><span><kbd>Enter</kbd> abrir</span><span><kbd>Ctrl K</kbd> abre de qualquer tela</span></div>
    </div>`;
    document.body.appendChild(fundo);
    const inp = fundo.querySelector('input'), lista = fundo.querySelector('.nx4-paleta-lista');
    let itens = [], sel = 0, seq = 0;
    const fechar = () => { fundo.remove(); aberta = null; };
    const ir = c => { fechar(); if (c.run) c.run(); else if (c.href) location.hash = c.href; };
    const pinta = () => {
      lista.innerHTML = itens.length ? itens.map((c, i) => `${c.grupo !== (itens[i - 1] || {}).grupo ? `<p class="nx4-sec">${esc(c.grupo)}</p>` : ''}<button type="button" class="tn-link ${i === sel ? 'active' : ''}" data-i="${i}"><span class="tn-ic">${I(c.icon || 'chevronRight', 18)}</span><span class="grow"><b>${esc(c.label)}</b>${c.sub ? `<small>${esc(c.sub)}</small>` : ''}</span></button>`).join('')
        : `<p class="nx4-vazio">Nada encontrado para “${esc(inp.value)}”. Tente outra palavra.</p>`;
      const a = lista.querySelector(`[data-i="${sel}"]`); if (a) a.scrollIntoView({ block: 'nearest' });
    };
    const atualiza = async () => {
      const q = inp.value.trim(), t = norm(q), meu = ++seq;
      const bate = c => !t || t.split(/\s+/).every(p => norm(`${c.label} ${c.sub || ''} ${c.termos || ''}`).includes(p));
      const a = ACOES().filter(bate).map(c => ({ ...c, grupo: 'Ações rápidas' }));
      const p = paginas().filter(bate);
      itens = t ? [...a, ...p].slice(0, 12) : [...a, ...p.slice(0, 8)];
      sel = 0; pinta();
      if (q.length >= 2 && ICM.api && ICM.api.buscar) {
        try {
          const res = await ICM.api.buscar(q);
          if (meu !== seq) return;
          const r = res.slice(0, 8).map(x => ({ label: x.nome, sub: `${x.tipo}${x.sub ? ' · ' + x.sub : ''}`, icon: 'users', href: x.href, grupo: 'Cadastros' }));
          itens = [...r, ...itens].slice(0, 16); pinta();
        } catch (e) { /* sem resultados */ }
      }
    };
    inp.addEventListener('input', ICM.util.debounce(atualiza, 120));
    inp.addEventListener('keydown', e => {
      if (e.key === 'Escape') fechar();
      else if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(itens.length - 1, sel + 1); pinta(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(0, sel - 1); pinta(); }
      else if (e.key === 'Enter' && itens[sel]) ir(itens[sel]);
    });
    lista.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) ir(itens[+b.dataset.i]); });
    lista.addEventListener('mousemove', e => { const b = e.target.closest('[data-i]'); if (b && +b.dataset.i !== sel) { sel = +b.dataset.i; lista.querySelectorAll('[data-i]').forEach(x => x.classList.toggle('active', +x.dataset.i === sel)); } });
    fundo.addEventListener('mousedown', e => { if (e.target === fundo) fechar(); });
    aberta = { fechar };
    atualiza(); inp.focus();
  }
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && ICM.auth && ICM.auth.user && ICM.auth.user()) { e.preventDefault(); paleta(); }
  });

  // ---------- Ajuda por tela ----------
  const AJUDA = [
    { rota: '/dashboard', titulo: 'Início', passos: ['“Precisa de atenção hoje” mostra o que resolver primeiro. Toque no cartão para ir direto.', 'Troque o período (Este mês, Mês anterior, Ano) para comparar os números.', 'Use “Imprimir resumo” para levar os números à reunião da diretoria.'] },
    { rota: '/alunos', titulo: 'Alunos', passos: ['Busque pelo nome ou filtre por turma e situação.', 'Clique no aluno para ver a ficha, a frequência, os documentos e a família.', 'Para trazer vários de uma vez, use Gestão → Importar planilhas.'], dica: 'Ctrl+K → “nova matrícula” abre o cadastro de qualquer tela.' },
    { rota: '/chamada', titulo: 'Chamada pelo celular', passos: ['Escolha a turma e a data.', 'Toque em P, F ou J para cada aluno, ou leia o QR da carteirinha.', 'Salve com as 3 fotos da aula. Sem internet, a chamada fica guardada e sobe depois.'] },
    { rota: '/rotina', titulo: 'Rotina do dia', passos: ['Veja as aulas de hoje e quem ainda não fez a chamada.', 'Resolva as pendências pelo botão ao lado de cada uma.', 'Os avisos prontos para WhatsApp aparecem aqui também.'] },
    { rota: '/turmas', titulo: 'Turmas', passos: ['Abra a turma para ver alunos, aulas, plano do mês e frequência.', 'Use “Nova turma” e ligue ao projeto certo.', 'A frequência de cada aluno é calculada sozinha a partir das chamadas.'] },
    { rota: '/turma', titulo: 'Turma', passos: ['Veja a lista de alunos e a frequência de cada um.', 'Registre a aula e a chamada do dia.', 'Imprima a lista de presença ou o relatório da turma.'] },
    { rota: '/projetos', titulo: 'Projetos', passos: ['Cadastre o edital ou termo com vigência, metas e orçamento.', 'Ligue as turmas ao projeto para os números entrarem no relatório.', 'Acompanhe as metas e o orçamento executado.'] },
    { rota: '/relatorios', titulo: 'Relatórios', passos: ['Escolha o tipo: turma, projeto, prestação de contas ou anual.', 'Defina o período e confira a prévia.', 'Imprima ou salve em PDF: a logo e o CNPJ da organização saem no cabeçalho.'] },
    { rota: '/financeiro', titulo: 'Financeiro', passos: ['Lance as contas a pagar e a receber ligadas ao projeto.', 'Marque como pago quando o dinheiro sair ou entrar.', 'Use a conciliação para conferir com o extrato do banco.'] },
    { rota: '/importar', titulo: 'Importar planilhas', passos: ['Escolha o que vai importar e baixe o modelo pronto.', 'Preencha no Excel ou ajuste a planilha que você já tem.', 'Envie o arquivo, confira a prévia e só então grave.'] },
    { rota: '/pendencias', titulo: 'Pendências', passos: ['Tudo o que está atrasado aparece aqui, por tipo.', 'Cada item tem o botão que resolve.', 'Quando a lista zera, a organização está em dia.'] },
    { rota: '/avisos', titulo: 'Avisos (WhatsApp)', passos: ['Escolha o modelo de aviso e para quem enviar.', 'O sistema monta a mensagem com o nome de cada família.', 'Toque em enviar: abre o WhatsApp com o texto pronto.'] }
  ];
  function ajudaAqui() {
    const path = (location.hash || '#/').slice(1).split('?')[0] || '/dashboard';
    return AJUDA.slice().sort((a, b) => b.rota.length - a.rota.length).find(a => path === a.rota || path.startsWith(a.rota + '/') || (a.rota === '/dashboard' && path === '/')) || null;
  }
  function ajuda() {
    const a = ajudaAqui();
    if (!a) { ICM.ui.toast('Ainda não há ajuda para esta tela. Use Ctrl+K para buscar o que precisa.', 'info'); return; }
    const fundo = document.createElement('div');
    fundo.className = 'nx4-ajuda-fundo';
    fundo.innerHTML = `<aside class="nx4-ajuda" role="dialog" aria-modal="true" aria-label="Ajuda: ${esc(a.titulo)}">
      <div class="row" style="justify-content:space-between;align-items:flex-start"><div><p class="nx4-sec" style="padding:0">Como usar esta tela</p><h2 class="card-title" style="font-size:20px;margin-top:4px">${esc(a.titulo)}</h2></div><button class="btn btn-icon btn-sm btn-ghost" data-x aria-label="Fechar">${I('x', 18)}</button></div>
      <ol class="nx4-passos">${a.passos.map((p, i) => `<li style="animation-delay:${i * 90}ms"><span>${i + 1}</span><p>${esc(p)}</p></li>`).join('')}</ol>
      ${a.dica ? `<p class="nx4-dica">💡 ${esc(a.dica)}</p>` : ''}
      <p class="small muted" style="margin-top:16px"><kbd>Ctrl K</kbd> em qualquer tela: busque um nome ou digite o que quer fazer.</p>
    </aside>`;
    document.body.appendChild(fundo);
    const fechar = () => { fundo.remove(); document.removeEventListener('keydown', esc1); };
    const esc1 = e => { if (e.key === 'Escape') fechar(); };
    document.addEventListener('keydown', esc1);
    fundo.addEventListener('mousedown', e => { if (e.target === fundo) fechar(); });
    fundo.querySelector('[data-x]').addEventListener('click', fechar);
  }

  // ---------- Primeiros passos (no Início) ----------
  async function primeirosPassos(el) {
    if (!el || !ICM.auth.can('usuarios.gerenciar') || localStorage.getItem('nx-passos-4all') === 'ok') return;
    const conta = async c => { try { return (await ICM.store.list(c)).length; } catch (e) { return 0; } };
    const [projetos, turmas, alunos, aulas, usuarios] = await Promise.all(['projetos', 'turmas', 'alunos', 'aulas', 'usuarios'].map(conta));
    const passos = [
      { t: 'Personalizar com a sua organização', sub: 'Nome, CNPJ e logo saem no menu e nos relatórios.', ok: !!localStorage.getItem('n4a_org_v1'), href: '#/config' },
      { t: 'Cadastrar o primeiro projeto', sub: 'Edital ou termo, com metas e vigência.', ok: projetos > 0, href: '#/projetos' },
      { t: 'Criar as turmas', ok: turmas > 0, href: '#/turmas' },
      { t: 'Trazer os alunos', sub: 'Cadastre ou importe a planilha do Excel.', ok: alunos > 0, href: ICM.auth.can('importar.dados') ? '#/importar' : '#/alunos/novo' },
      { t: 'Fazer a primeira chamada', ok: aulas > 0, href: '#/chamada' },
      { t: 'Convidar a equipe', sub: 'Professores e secretaria com o acesso certo.', ok: usuarios > 1, href: '#/usuarios' }
    ];
    const feitos = passos.filter(p => p.ok).length;
    if (feitos === passos.length) return;
    const pct = Math.round(feitos / passos.length * 100), prox = passos.findIndex(p => !p.ok);
    el.innerHTML = `<div class="card nx4-passos-card no-print mb-4">
      <div class="nx4-passos-topo"><div class="nx4-anel" style="--p:${pct}%"><b>${pct}%</b></div>
        <div class="grow"><div class="card-sub">Primeiros passos · ${feitos} de ${passos.length}</div><div class="card-title">Próximo: ${esc(passos[prox].t)}</div>${passos[prox].sub ? `<div class="card-sub">${esc(passos[prox].sub)}</div>` : ''}</div>
        <button class="btn btn-sm btn-ghost" data-ocultar>Ocultar</button></div>
      <div class="nx4-passos-lista">${passos.map((p, i) => `<a class="nx4-passo ${p.ok ? 'feito' : ''} ${i === prox ? 'agora' : ''}" href="${p.href}"><span class="nx4-check ${p.ok ? 'ok' : ''}">${p.ok ? I('check', 14) : i + 1}</span><span>${esc(p.t)}</span></a>`).join('')}</div>
    </div>`;
    el.querySelector('[data-ocultar]').addEventListener('click', () => { localStorage.setItem('nx-passos-4all', 'ok'); el.innerHTML = ''; });
  }

  // ---------- Desfazer: exclusões simples saem do "Tem certeza?" ----------
  // A exclusão espera 5 segundos com o aviso "Desfazer"; se a pessoa desfizer, nada é apagado.
  const SEMPRE_PERGUNTA = /usu[aá]rio|de vez|todos|backup|anonimizar|demonstra|aparelho|assinatura/i;
  function instalarDesfazer() {
    const original = ICM.ui.confirm;
    ICM.ui.confirm = function (opts = {}) {
      const simples = opts.danger && /^(Excluir|Remover|Apagar)/i.test(opts.title || '') && !SEMPRE_PERGUNTA.test(`${opts.title} ${opts.text}`);
      if (!simples) return original(opts);
      return new Promise(res => {
        const el = document.createElement('div');
        el.className = 'nx4-desfazer no-print'; el.setAttribute('role', 'status');
        el.innerHTML = `<span></span><button type="button">Desfazer</button><i></i>`;
        el.querySelector('span').textContent = `${(opts.title || 'Excluir').replace(/^(Excluir|Remover|Apagar)/i, m => ({ excluir: 'Excluindo', remover: 'Removendo', apagar: 'Apagando' })[m.toLowerCase()])}…`;
        document.body.appendChild(el);
        let feito = false;
        const sai = v => { if (feito) return; feito = true; el.classList.add('saindo'); setTimeout(() => el.remove(), 220); res(v); };
        el.querySelector('button').addEventListener('click', () => { sai(false); ICM.ui.toast('Exclusão desfeita.', 'ok'); });
        setTimeout(() => sai(true), 5000);
      });
    };
  }

  ICM.extras = { paleta, ajuda, primeirosPassos, instalarDesfazer };
  instalarDesfazer();
})();
