/* Shell do aplicativo: tema, menu no topo (com menus suspensos), busca, rotas */
(function () {
  const I = (n, s) => ICM.icon(n, s);
  const { esc } = ICM.util;
  const root = document.getElementById('root');

  // ---------- Tema ----------
  function applyTheme(t) {
    document.documentElement.dataset.theme = t;
    try { localStorage.setItem('icm_theme', t); } catch (e) { /* ignore */ }
    document.querySelectorAll('[data-theme-toggle]').forEach(b => { b.innerHTML = I(t === 'dark' ? 'sun' : 'moon', 22); });
  }
  let saved = null; try { saved = localStorage.getItem('icm_theme'); } catch (e) { /* ignore */ }
  applyTheme(saved || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  // Troca de tema: a nova cor se espalha num círculo a partir do botão (transição nativa do navegador)
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-theme-toggle]'); if (!b) return;
    const novo = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    if (typeof document.startViewTransition !== 'function' || document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches) return applyTheme(novo);
    const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    const h = document.documentElement;
    h.style.setProperty('--tx', x + 'px'); h.style.setProperty('--ty', y + 'px');
    h.style.setProperty('--tr', Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 'px');
    h.classList.add('tema-trocando');
    const t = document.startViewTransition(() => applyTheme(novo));
    t.ready.catch(() => { });
    t.finished.catch(() => { }).finally(() => h.classList.remove('tema-trocando'));
    setTimeout(() => h.classList.remove('tema-trocando'), 1500);
  });

  // Cartões: luz que acompanha o mouse e leve inclinação 3D (só com mouse; cartões pequenos)
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    let alvo = null;
    const soltar = () => { if (alvo) { alvo.classList.remove('luz'); alvo.style.removeProperty('--rx'); alvo.style.removeProperty('--ry'); alvo = null; } };
    document.addEventListener('pointermove', e => {
      const c = e.target.closest && e.target.closest('.card.hoverable, .at-item, .report-card');
      if (c !== alvo) soltar();
      if (!c || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const r = c.getBoundingClientRect();
      alvo = c; c.classList.add('luz');
      const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      c.style.setProperty('--mx', (px * 100).toFixed(1) + '%'); c.style.setProperty('--my', (py * 100).toFixed(1) + '%');
      if (r.width <= 520) { c.style.setProperty('--rx', ((.5 - py) * 6).toFixed(2) + 'deg'); c.style.setProperty('--ry', ((px - .5) * 6).toFixed(2) + 'deg'); }
    }, { passive: true });
    document.addEventListener('pointerleave', soltar);
    window.addEventListener('blur', soltar);
  }

  // ---------- Rotas ----------
  const routes = [
    { re: /^\/?$/, page: 'dashboard' },
    { re: /^\/dashboard$/, page: 'dashboard' },
    { re: /^\/alunos$/, page: 'alunos' },
    { re: /^\/alunos\/novo$/, page: 'alunoForm' },
    { re: /^\/alunos\/([\w-]+)\/editar$/, page: 'alunoForm', keys: ['id'] },
    { re: /^\/alunos\/([\w-]+)$/, page: 'alunoDetalhe', keys: ['id'] },
    { re: /^\/projetos$/, page: 'projetos' },
    { re: /^\/projetos\/([\w-]+)$/, page: 'projetoDetalhe', keys: ['id'] },
    { re: /^\/turmas$/, page: 'turmasLista' },
    { re: /^\/impacto$/, page: 'impacto', perm: 'projetos.editar' },
    { re: /^\/conselho$/, page: 'conselho', perm: 'governanca.ver' },
    { re: /^\/turmas\/([\w-]+)$/, page: 'turma', keys: ['id'] },
    { re: /^\/eventos$/, page: 'eventos' },
    { re: /^\/eventos\/([\w-]+)$/, page: 'eventoDetalhe', keys: ['id'] },
    { re: /^\/relatorios$/, page: 'relatorios' },
    { re: /^\/verificar\/([\w-]+)$/, page: 'verificarApp', keys: ['codigo'] },
    { re: /^\/rotina$/, page: 'rotina' },
    { re: /^\/pendencias$/, page: 'pendencias' },
    { re: /^\/chamada$/, page: 'chamada' },
    { re: /^\/aniversariantes$/, page: 'aniversariantes' },
    { re: /^\/documentos$/, page: 'documentos', perm: 'docinst.ver' },
    { re: /^\/governanca$/, page: 'governanca', perm: 'governanca.ver' },
    { re: /^\/importar$/, page: 'importar', perm: 'importar.dados' },
    { re: /^\/dados$/, page: 'dados', perm: 'backup.exportar' },
    { re: /^\/estoque$/, page: 'estoque' },
    { re: /^\/equipe$/, page: 'equipe', perm: 'equipe.gerir' },
    { re: /^\/equipe\/([\w-]+)$/, page: 'colaborador', keys: ['id'], perm: 'equipe.gerir' },
    { re: /^\/avisos$/, page: 'avisos' },
    { re: /^\/avisos-celular$/, page: 'avisosPush' },
    { re: /^\/ouvidoria-admin$/, page: 'ouvidoriaAdmin' },
    { re: /^\/autorizacoes$/, page: 'autorizacoesAdmin' },
    { re: /^\/pedidos-familia$/, page: 'pedidosFamilia' },
    { re: /^\/espera$/, page: 'espera' },
    { re: /^\/reunioes$/, page: 'reunioes' },
    { re: /^\/reunioes\/([\w-]+)$/, page: 'reuniao', keys: ['id'] },
    { re: /^\/voluntarios$/, page: 'voluntarios' },
    { re: /^\/voluntarios\/([\w-]+)$/, page: 'voluntario', keys: ['id'] },
    { re: /^\/certificados$/, page: 'certificados' },
    { re: /^\/doadores$/, page: 'doadores', perm: 'doadores.gerir' },
    { re: /^\/doadores\/([\w-]+)$/, page: 'doador', keys: ['id'], perm: 'doadores.gerir' },
    { re: /^\/associados$/, page: 'associados', perm: 'associados.gerir' },
    { re: /^\/associados\/([\w-]+)$/, page: 'associado', keys: ['id'], perm: 'associados.gerir' },
    { re: /^\/pesquisas$/, page: 'pesquisas' },
    { re: /^\/pesquisas\/([\w-]+)$/, page: 'pesquisa', keys: ['id'] },
    { re: /^\/agenda$/, page: 'agenda' },
    { re: /^\/calendario-letivo$/, page: 'calendarioLetivo' },
    { re: /^\/patrimonio$/, page: 'patrimonio' },
    { re: /^\/patrimonio\/([\w-]+)$/, page: 'patrimonioItem', keys: ['id'] },
    { re: /^\/usuarios$/, page: 'usuarios', perm: 'usuarios.gerenciar' },
    { re: /^\/config$/, page: 'config' },
    { re: /^\/auditoria$/, page: 'auditoria', perm: 'auditoria.ver' },
    { re: /^\/financeiro$/, page: 'financeiro', perm: 'financeiro.ver' },
    { re: /^\/bolsistas$/, page: 'bolsistas', perm: 'bolsas.gerir' },
    { re: /^\/bolsistas\/([\w-]+)$/, page: 'bolsista', keys: ['id'], perm: 'bolsas.gerir' },
    { re: /^\/compras$/, page: 'compras' },
    { re: /^\/campanhas$/, page: 'campanhas', perm: 'campanhas.gerir' },
    { re: /^\/social$/, page: 'social', perm: 'social.gerir' },
    { re: /^\/grade-semanal$/, page: 'gradeSemanal' },
    { re: /^\/mapa-atendidos$/, page: 'mapaAtendidos', perm: 'alunos.sensivel' },
    { re: /^\/cadastros$/, page: 'cadastros', perm: 'alunos.editar' },
    { re: /^\/minha-assinatura$/, page: 'minhaAssinatura' },
    { re: /^\/gestao-pedagogica$/, page: 'gestaoPedagogica', perm: 'pedagogico.gestao' },
    { re: /^\/assinaturas-equipe$/, page: 'assinaturasEquipe', perm: 'equipe.assinaturas' },
    { re: /^\/mapa-atendidos\/relatorio$/, page: 'mapaRelatorio', perm: 'alunos.sensivel' },
    { re: /^\/chat$/, page: 'chat' },
    { re: /^\/chat\/([\w-]+)$/, page: 'chat', keys: ['id'] }
  ];

  // Menu no topo: links diretos + grupos que abrem em menu suspenso
  const NAV = () => [
    { href: '#/dashboard', icon: 'home', label: 'Início', match: /^\/(dashboard)?$/ },
    { label: 'Alunos', icon: 'users', itens: [
      { href: '#/alunos', icon: 'users', label: 'Alunos', desc: 'Matrícula, ficha e histórico', match: /^\/alunos/ },
      { href: '#/pedidos-familia', icon: 'clipboard', label: 'Pedidos das famílias', desc: 'Ponto da van, cadastro e faltas para aceitar', match: /^\/pedidos-familia/, count: 'pedidos' },
      { href: '#/chamada', icon: 'userCheck', label: 'Chamada (celular)', desc: 'Presença rápida pelo QR da carteirinha', match: /^\/chamada/ },
      ICM.auth.can('espera.gerir') && { href: '#/espera', icon: 'list', label: 'Lista de espera', desc: 'Triagem e vagas', match: /^\/espera/ },
      ICM.auth.can('social.gerir') && { href: '#/social', icon: 'heartPulse', label: 'Acompanhamento social', desc: 'PIA, encaminhamentos à rede e evolução', match: /^\/social/ },
      { href: '#/aniversariantes', icon: 'star', label: 'Aniversariantes', match: /^\/aniversariantes/ }
    ] },
    { label: 'Pedagógico', icon: 'folder', itens: [
      ICM.auth.can('pedagogico.gestao') && { href: '#/gestao-pedagogica', icon: 'chart', label: 'Gestão pedagógica', desc: 'Conferência dos professores, frequência, visitas e cronograma', match: /^\/gestao-pedagogica/ },
      { href: '#/pendencias', icon: 'alert', label: 'Pendências', desc: 'Tudo o que está atrasado, com o botão que resolve', match: /^\/pendencias/ },
      { href: '#/rotina', icon: 'sun', label: 'Rotina do dia', desc: 'Aulas, pendências e avisos de hoje', match: /^\/rotina/ },
      { href: '#/turmas', icon: 'layers', label: 'Turmas', desc: 'Aulas, plano do mês, chamada e frequência', match: /^\/turmas/ },
      { href: '#/grade-semanal', icon: 'calendar', label: 'Agenda da semana', desc: 'Todas as turmas e seus horários', match: /^\/grade-semanal/ },
      ICM.auth.can('alunos.sensivel') && { href: '#/mapa-atendidos', icon: 'pin', label: 'Localização dos atendidos', desc: 'Mapa de onde moram os alunos, por matrícula', match: /^\/mapa-atendidos/ },
      { href: '#/eventos', icon: 'star', label: 'Eventos e ações', desc: 'Apresentações, campeonatos e participantes', match: /^\/eventos/ },
      { href: '#/agenda', icon: 'calendar', label: 'Agenda de espaços', match: /^\/agenda/ },
      { href: '#/calendario-letivo', icon: 'calendar', label: 'Calendário letivo', desc: 'Feriados e recessos (vão para o app)', match: /^\/calendario-letivo/ }
    ] },
    { label: 'Comunidade', icon: 'heart', itens: [
      { href: '#/avisos', icon: 'bell', label: 'Avisos (WhatsApp)', match: /^\/avisos/ },
      { href: '#/avisos-celular', icon: 'bell', label: 'Avisos no celular', match: /^\/avisos-celular/ },
      { href: '#/ouvidoria-admin', icon: 'chat', label: 'Ouvidoria', match: /^\/ouvidoria-admin/ },
      { href: '#/autorizacoes', icon: 'shield', label: 'Autorizações das famílias', match: /^\/autorizacoes/ },
      { href: '#/reunioes', icon: 'users', label: 'Reuniões de pais', match: /^\/reunioes/ },
      { href: '#/voluntarios', icon: 'heart', label: 'Voluntários', match: /^\/voluntarios/ },
      ICM.auth.can('associados.gerir') && { href: '#/associados', icon: 'key', label: 'Associados', match: /^\/associados/, count: 'inadimplentes' },
      ICM.auth.can('doadores.gerir') && { href: '#/doadores', icon: 'dollar', label: 'Doadores e parceiros', match: /^\/doadores/ },
      ICM.auth.can('campanhas.gerir') && { href: '#/campanhas', icon: 'heart', label: 'Campanhas e doação online', desc: 'Página de doação com Pix', match: /^\/campanhas/ },
      { href: '#/pesquisas', icon: 'pie', label: 'Pesquisas', match: /^\/pesquisas/ }
    ] },
    { label: 'Documentos', icon: 'fileText', itens: [
      { href: '#/relatorios', icon: 'fileText', label: 'Relatórios', desc: 'Turma, projeto, prestação de contas e anual', match: /^\/relatorios/, count: 'alertas' },
      { href: '#/certificados', icon: 'award', label: 'Certificados', match: /^\/certificados/ },
      ICM.auth.can('docinst.ver') && { href: '#/documentos', icon: 'shield', label: 'Docs da instituição', match: /^\/documentos/, count: 'docs' },
      ICM.auth.can('governanca.ver') && { href: '#/governanca', icon: 'users', label: 'Governança', desc: 'Diretoria, conselhos, atas e estatuto', match: /^\/governanca/, count: 'gov' }
    ] },
    { label: 'Gestão', icon: 'building', itens: [
      { href: '#/projetos', icon: 'folder', label: 'Projetos', desc: 'Editais e termos, metas, vigência, orçamento e app', match: /^\/projetos/ },
      ICM.auth.can('projetos.editar') && { href: '#/impacto', icon: 'target', label: 'Indicadores de impacto', desc: 'Matriz de indicadores, ODS e relatório de impacto', match: /^\/impacto/ },
      ICM.auth.can('governanca.ver') && { href: '#/conselho', icon: 'chart', label: 'Painel do conselho', desc: 'Evolução trimestral: atendidos, frequência, evasão e custo por aluno', match: /^\/conselho/ },
      ICM.auth.can('financeiro.ver') && { href: '#/financeiro', icon: 'dollar', label: 'Financeiro', desc: 'Pagar e receber, orçamento por projeto, conciliação', match: /^\/financeiro/ },
      ICM.auth.can('bolsas.gerir') && { href: '#/bolsistas', icon: 'award', label: 'Bolsistas e monitores', desc: 'Bolsistas, monitores e jovens aprendizes: requisitos e folha', match: /^\/bolsistas/ },
      { href: '#/compras', icon: 'clipboard', label: 'Compras', desc: 'Pedidos, 3 orçamentos e aprovação', match: /^\/compras/ },
      { href: '#/patrimonio', icon: 'building', label: 'Patrimônio', match: /^\/patrimonio/, count: 'atrasos' },
      { href: '#/estoque', icon: 'layers', label: 'Estoque de consumo', match: /^\/estoque/ },
      ICM.auth.can('equipe.assinaturas') && { href: '#/assinaturas-equipe', icon: 'edit', label: 'Assinaturas da equipe', desc: 'Assinaturas que saem nos relatórios e atas', match: /^\/assinaturas-equipe/ },
      ICM.auth.can('equipe.gerir') && { href: '#/equipe', icon: 'users', label: 'Equipe (RH)', desc: 'Professores e colaboradores', match: /^\/equipe/ },
      ICM.auth.can('usuarios.gerenciar') && { href: '#/usuarios', icon: 'key', label: 'Usuários e acessos', match: /^\/usuarios/ },
      ICM.auth.can('auditoria.ver') && { href: '#/auditoria', icon: 'shield', label: 'Auditoria', match: /^\/auditoria/ },
      ICM.auth.can('importar.dados') && { href: '#/importar', icon: 'upload', label: 'Importar planilhas', desc: 'Alunos, turmas, equipe e mais a partir do Excel', match: /^\/importar/ },
      ICM.auth.can('backup.exportar') && { href: '#/dados', icon: 'download', label: 'Backup e privacidade', match: /^\/dados/, count: 'espaco' },
      { href: '#/config', icon: 'settings', label: 'Configurações', match: /^\/config/ }
    ] },
    { href: '#/chat', icon: 'chat', label: 'Chat', match: /^\/chat/, count: 'chat' }
  ].map(n => n.itens ? { ...n, itens: n.itens.filter(Boolean).filter(x => permitidoProf(x.href)).map(x => ({ ...x, secao: SECOES[x.href] || '' })) } : n)
    .filter(n => n.itens ? n.itens.length : permitidoProf(n.href));
  // Professor: só o que é pertinente às próprias turmas (o banco também limita os dados — supabase/icm_v12)
  const PROF_PAGINAS = new Set(['dashboard', 'alunos', 'alunoDetalhe', 'turmasLista', 'turma', 'projetos', 'projetoDetalhe', 'eventos', 'eventoDetalhe',
    'relatorios', 'verificarApp', 'rotina', 'pendencias', 'chamada', 'aniversariantes', 'avisos', 'reunioes', 'reuniao', 'calendarioLetivo', 'gradeSemanal',
    'compras', 'config', 'minhaAssinatura', 'chat']);
  const ehProf = () => { const u = ICM.auth.user(); return !!u && u.papel === 'professor'; };
  const paginaDe = href => { const p = String(href || '').replace(/^#/, '').split('?')[0]; const r = routes.find(x => x.re.test(p)); return r ? r.page : ''; };
  // Páginas que se abrem para o professor quando a direção libera a permissão só para ele (Usuários e acessos → Permissões)
  const PERM_PAGINAS = {
    'voluntarios.gerir': ['voluntarios', 'voluntario'], 'estoque.ver': ['estoque'], 'patrimonio.editar': ['patrimonio', 'patrimonioItem'],
    'patrimonio.emprestar': ['patrimonio', 'patrimonioItem'], 'espera.gerir': ['espera'], 'certificados.emitir': ['certificados'],
    'pesquisas.gerir': ['pesquisas', 'pesquisa'], 'agenda.reservar': ['agenda'], 'alunos.editar': ['alunoForm', 'cadastros']
  };
  const paginaProfOk = page => PROF_PAGINAS.has(page) || (routes.find(r => r.page === page && r.perm && ICM.auth.can(r.perm)))
    || Object.entries(PERM_PAGINAS).some(([p, ps]) => ps.includes(page) && ICM.auth.can(p));
  // Telas que somem quando a pessoa não tem nenhuma destas permissões (ex.: bloqueadas só para ela)
  const PAGINA_REQ = { compras: ['compras.solicitar', 'compras.cotar', 'compras.aprovar'], avisos: ['avisos.enviar'], avisosPush: ['avisos.modelos'], ouvidoriaAdmin: ['avisos.modelos'], autorizacoesAdmin: ['avisos.modelos'], pedidosFamilia: ['alunos.editar'],
    estoque: ['estoque.ver'], espera: ['espera.gerir'], agenda: ['agenda.reservar', 'agenda.gerir'],
    alunoForm: ['alunos.editar'], certificados: ['certificados.emitir'] };
  const reqOk = page => !PAGINA_REQ[page] || PAGINA_REQ[page].some(p => ICM.auth.can(p));
  const permitidoProf = href => { const pg = paginaDe(href); return reqOk(pg) && (!ehProf() || paginaProfOk(pg)); };
  // Menus grandes abrem em colunas por assunto
  const SECOES = {
    '#/gestao-pedagogica': 'Acompanhamento', '#/pendencias': 'Acompanhamento', '#/rotina': 'Acompanhamento',
    '#/turmas': 'Turmas e alunos', '#/projetos': 'Projetos e recursos', '#/impacto': 'Projetos e recursos', '#/grade-semanal': 'Turmas e alunos', '#/mapa-atendidos': 'Turmas e alunos',
    '#/eventos': 'Eventos e calendário', '#/agenda': 'Eventos e calendário', '#/calendario-letivo': 'Eventos e calendário',
    '#/conselho': 'Projetos e recursos', '#/financeiro': 'Projetos e recursos', '#/bolsistas': 'Pessoas e acessos', '#/compras': 'Administrativo', '#/patrimonio': 'Administrativo', '#/estoque': 'Administrativo',
    '#/equipe': 'Pessoas e acessos', '#/assinaturas-equipe': 'Pessoas e acessos', '#/usuarios': 'Pessoas e acessos',
    '#/auditoria': 'Sistema', '#/importar': 'Sistema', '#/dados': 'Sistema', '#/config': 'Sistema'
  };

  let alertCount = 0, atrasoCount = 0, inadCount = 0, pedidosCount = 0, docsCount = 0, chatCount = 0, govCount = 0, espacoCount = 0;
  // Contadores do menu: guarda o último valor visto para dar um "pulinho" só quando o número sobe
  const ultimaCont = {}; let contPronto = false;
  const CHAVES_CONT = ['alertas', 'atrasos', 'inadimplentes', 'pedidos', 'docs', 'chat', 'gov', 'espaco'];
  const guardarCont = () => CHAVES_CONT.forEach(k => { ultimaCont[k] = contagem(k); });
  const subiu = c => contPronto && contagem(c) > (ultimaCont[c] || 0);
  const contagem = c => ({ alertas: alertCount, atrasos: atrasoCount, inadimplentes: inadCount, pedidos: pedidosCount, docs: docsCount, chat: chatCount, gov: govCount, espaco: espacoCount }[c] || 0);
  const DICA = { pedidos: 'Pedidos das famílias para aceitar', espaco: 'Espaço do Supabase acima de 70%', alertas: 'Alunos em alerta de faltas', atrasos: 'Empréstimos atrasados', inadimplentes: 'Associados inadimplentes', docs: 'Documentos vencidos ou vencendo', gov: 'Mandatos vencendo ou encerrados', chat: 'Mensagens não lidas' };

  function shell(user) {
    root.innerHTML = `
      <div class="bg-orbs"><div class="aurora"></div><div class="orb ring o1"></div><div class="orb o3"></div></div>
      <div class="app app-topo">
        <header class="topnav glass">
          <a class="brand" href="#/dashboard" aria-label="Início — Instituto Cultural das Montanhas">${ICM.logoCompleta(42)}<span class="brand-txt">Gestão</span></a>
          <nav class="tn-menu" aria-label="Menu principal"></nav>
          <div class="tn-acoes">
            <div class="search tn-busca input-icon">${I('search', 18)}<input class="input" type="search" placeholder="Buscar (Ctrl K)" aria-label="Busca global (Ctrl K)" readonly></div>
            <button class="btn btn-icon btn-sm btn-ghost" data-ajuda aria-label="Ajuda desta tela" title="Ajuda desta tela">${I('info', 18)}</button>
            <button class="btn btn-icon btn-sm btn-ghost" data-theme-toggle aria-label="Alternar tema">${I(document.documentElement.dataset.theme === 'dark' ? 'sun' : 'moon', 18)}</button>
            <div class="tn-user">
              <button class="tn-user-btn" data-user aria-haspopup="true" aria-expanded="false" aria-label="Minha conta">${ICM.util.avatar(user.nome, user.foto, 'sm')}</button>
              <div class="tn-drop tn-drop-user" role="menu">
                <div class="tn-quem">${ICM.util.avatar(user.nome, user.foto, 'sm')}<div><b>${esc(user.nome)}</b><div class="xs muted">${esc(ICM.C.PAPEIS[user.papel].nome)}</div></div></div>
                <a class="tn-link" href="#/minha-assinatura">${I('edit', 18)}<span>Minha assinatura</span></a>
                <a class="tn-link" href="#/config">${I('settings', 18)}<span>Configurações</span></a>
                <button class="tn-link" data-logout>${I('logout', 18)}<span>Sair</span></button>
              </div>
            </div>
            <button class="btn btn-icon btn-sm menu-btn" data-menu aria-label="Abrir menu" aria-expanded="false">${I('menu', 18)}</button>
          </div>
        </header>
        <main class="main">
          <div class="subbar">
            <button class="btn btn-sm back-btn" data-back hidden title="Voltar (Alt + ←)">${I('arrowLeft', 16)} Voltar</button>
            <div class="crumbs"></div>
          </div>
          <div id="view"></div>
        </main>
      </div>`;

    const fecharMenus = (exceto) => root.querySelectorAll('.tn-grupo.aberto, .tn-user.aberto').forEach(g => {
      if (g === exceto) return;
      g.classList.remove('aberto');
      const b = g.querySelector('[aria-expanded]'); if (b) b.setAttribute('aria-expanded', 'false');
    });
    root.querySelector('.topnav').addEventListener('click', e => {
      const gb = e.target.closest('.tn-grupo-btn, [data-user]');
      if (gb) {
        const g = gb.parentElement; const abrir = !g.classList.contains('aberto');
        fecharMenus(g); g.classList.toggle('aberto', abrir); gb.setAttribute('aria-expanded', String(abrir));
        const dr = g.querySelector('.tn-mega');
        if (dr && abrir) { dr.style.marginLeft = '0px'; const r = dr.getBoundingClientRect(); const sobra = Math.max(0, r.right - (innerWidth - 12)) - Math.max(0, 12 - r.left); if (sobra) dr.style.marginLeft = `${-sobra}px`; }
        return;
      }
      if (e.target.closest('.tn-drop a, .tn-menu > a')) { fecharMenus(); root.querySelector('.app').classList.remove('mobile-open'); }
    });
    document.addEventListener('click', e => { if (!e.target.closest('.topnav')) fecharMenus(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') fecharMenus(); });

    root.querySelector('[data-logout]').addEventListener('click', async () => {
      fecharMenus();
      if (await ICM.ui.confirm({ title: 'Sair do sistema', text: 'Deseja encerrar sua sessão?', ok: 'Sair' })) { await ICM.api.audit('logout', 'usuarios', user.id, 'Saída do sistema'); ICM.auth.logout(); }
    });
    root.querySelector('[data-menu]').addEventListener('click', e => {
      const app = root.querySelector('.app'); app.classList.toggle('mobile-open');
      e.currentTarget.setAttribute('aria-expanded', String(app.classList.contains('mobile-open')));
    });
    root.querySelector('[data-back]').addEventListener('click', voltar);
    setupSearch();
  }

  function renderNav(path) {
    const nav = root.querySelector('.tn-menu');
    const aberto = nav.querySelector('.tn-grupo.aberto .tn-grupo-btn');
    const abertoLbl = aberto ? aberto.dataset.lbl : null;
    const badge = c => contagem(c) ? `<span class="count${subiu(c) ? ' pula' : ''}" title="${esc(DICA[c])}">${contagem(c)}</span>` : '';
    nav.innerHTML = NAV().map(n => {
      if (!n.itens) return `<a class="tn-item ${n.match.test(path) ? 'active' : ''}" href="${n.href}">${I(n.icon, 18)}<span>${esc(n.label)}</span>${n.count && contagem(n.count) ? (n.count === 'chat' ? `<span class="tn-cont${subiu(n.count) ? ' pula' : ''}" title="${esc(DICA[n.count])}">${contagem(n.count) > 99 ? '99+' : contagem(n.count)}</span>` : `<span class="tn-ponto${subiu(n.count) ? ' pula' : ''}" title="${esc(DICA[n.count])}"></span>`) : ''}</a>`;
      if (!n.itens.length) return '';
      const ativo = n.itens.some(x => x.match.test(path));
      const pend = n.itens.some(x => x.count && contagem(x.count));
      const pendSobe = n.itens.some(x => x.count && subiu(x.count));
      const ab = abertoLbl === n.label;
      const secs = [...new Set(n.itens.map(x => x.secao).filter(Boolean))];
      const mega = n.itens.length > 6 && secs.length > 1 && n.itens.every(x => x.secao);
      const link = (x, compacto) => `<a class="tn-link ${x.match.test(path) ? 'active' : ''}" href="${x.href}" role="menuitem"${compacto && x.desc ? ` title="${esc(x.desc)}"` : ''}><span class="tn-ic">${I(x.icon, compacto ? 16 : 18)}</span><span class="grow"><b>${esc(x.label)}</b>${x.desc && !compacto ? `<small>${esc(x.desc)}</small>` : ''}</span>${x.count ? badge(x.count) : ''}</a>`;
      return `<div class="tn-grupo ${ab ? 'aberto' : ''}">
        <button class="tn-item tn-grupo-btn ${ativo ? 'active' : ''}" data-lbl="${esc(n.label)}" aria-haspopup="true" aria-expanded="${ab}">${I(n.icon, 18)}<span>${esc(n.label)}</span><span class="tn-seta">${I('chevronDown', 14)}</span>${pend ? `<span class="tn-ponto${pendSobe ? ' pula' : ''}"></span>` : ''}</button>
        ${mega ? `<div class="tn-drop tn-mega" role="menu">${secs.map(sc => `<div class="tn-col"><div class="tn-sec">${esc(sc)}</div>${n.itens.filter(x => x.secao === sc).map(x => link(x, true)).join('')}</div>`).join('')}</div>` : `<div class="tn-drop" role="menu">${n.itens.map(x => link(x, false)).join('')}</div>`}
      </div>`;
    }).join('');
    if (contPronto) guardarCont();
    moverMarcador(nav);
  }

  // Marcador do menu: uma "pílula" que desliza até o item da tela atual
  let marcadorAntes = null;
  function moverMarcador(nav) {
    nav.querySelectorAll(':scope > .tn-marcador').forEach(x => x.remove());
    const ativo = nav.querySelector(':scope > .tn-item.active, :scope > .tn-grupo > .tn-grupo-btn.active');
    if (!ativo || getComputedStyle(nav).flexDirection === 'column') { marcadorAntes = null; nav.classList.remove('com-marcador'); return; }
    const m = document.createElement('span'); m.className = 'tn-marcador'; m.setAttribute('aria-hidden', 'true');
    nav.prepend(m); nav.classList.add('com-marcador');
    const rn = nav.getBoundingClientRect(), ra = ativo.getBoundingClientRect();
    const alvo = { x: ra.left - rn.left + nav.scrollLeft, y: ra.top - rn.top, w: ra.width, h: ra.height };
    const pos = p => { m.style.width = p.w + 'px'; m.style.height = p.h + 'px'; m.style.transform = `translate(${p.x}px, ${p.y}px)`; };
    const de = marcadorAntes; marcadorAntes = alvo;
    if (!de || (de.x === alvo.x && de.w === alvo.w) || matchMedia('(prefers-reduced-motion: reduce)').matches) { pos(alvo); return; }
    pos(de); m.getBoundingClientRect(); m.classList.add('anda'); pos(alvo);
  }
  let marcadorResize = 0;
  window.addEventListener('resize', () => { clearTimeout(marcadorResize); marcadorResize = setTimeout(() => { const nav = root.querySelector('.tn-menu'); if (nav) { marcadorAntes = null; moverMarcador(nav); } }, 150); });

  // Voltar: vai para a tela "mãe" da trilha (ex.: aluno → lista de alunos); se não houver, volta no histórico
  let parentHref = null;
  function voltar() {
    if (parentHref) location.hash = parentHref;
    else if (history.length > 1) history.back();
    else location.hash = '#/dashboard';
  }

  function setCrumbs(items) {
    const el = root.querySelector('.crumbs'); if (!el) return;
    const parent = items.length > 1 ? items[items.length - 2] : null;
    parentHref = parent && parent[1] ? parent[1] : null;
    const bb = root.querySelector('[data-back]');
    if (bb) bb.hidden = items.length < 2;
    el.innerHTML = items.map((c, i) => i === items.length - 1 ? `<span class="cur">${esc(c[0])}</span>` : `<a href="${c[1]}">${esc(c[0])}</a>${I('chevronRight', 14)}`).join('');
    document.title = `${chatCount ? `(${chatCount}) ` : ''}${items[items.length - 1][0]} · ICM Sistema`;
  }

  function setupSearch() {
    const inp = root.querySelector('.search input'); const wrap = root.querySelector('.search');
    // A busca abre a janela Ctrl+K (nomes, páginas e ações num lugar só)
    const abre = e => { e.preventDefault(); inp.blur(); ICM.extras.paleta(); };
    inp.addEventListener('mousedown', abre); inp.addEventListener('focus', abre);
    const aj = root.querySelector('[data-ajuda]'); if (aj) aj.addEventListener('click', () => ICM.extras.ajuda());
    let box = null, hl = -1;
    const closeBox = () => { box && box.remove(); box = null; hl = -1; };
    inp.addEventListener('input', ICM.util.debounce(async () => {
      const res = await ICM.api.buscar(inp.value.trim());
      closeBox();
      if (!inp.value.trim()) return;
      box = document.createElement('div'); box.className = 'search-results';
      box.innerHTML = res.length ? res.map(r => `<a href="${r.href}"><span class="badge neutral">${esc(r.tipo)}</span><span class="grow truncate"><b>${esc(r.nome)}</b> <span class="muted small">${esc(r.sub)}</span></span>${I('chevronRight', 16)}</a>`).join('') : `<div class="empty small">Nada encontrado</div>`;
      wrap.appendChild(box);
      box.addEventListener('click', () => { inp.value = ''; closeBox(); });
    }, 200));
    inp.addEventListener('keydown', e => {
      if (!box) return; const links = [...box.querySelectorAll('a')];
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); hl = (hl + (e.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length; links.forEach((l, i) => l.classList.toggle('hl', i === hl)); }
      if (e.key === 'Enter' && links[Math.max(0, hl)]) { location.hash = links[Math.max(0, hl)].getAttribute('href'); inp.value = ''; closeBox(); }
      if (e.key === 'Escape') { inp.value = ''; closeBox(); }
    });
    document.addEventListener('click', e => { if (!wrap.contains(e.target)) closeBox(); });
  }

  async function route() {
    const path = (location.hash || '#/').slice(1).split('?')[0];
    const query = new URLSearchParams((location.hash.split('?')[1]) || '');
    const view = document.getElementById('view');
    if (!view) return;
    root.querySelector('.app').classList.remove('mobile-open');
    root.querySelectorAll('.tn-grupo.aberto, .tn-user.aberto').forEach(g => g.classList.remove('aberto'));
    renderNav(path);
    let match = null, params = {};
    for (const r of routes) { const m = path.match(r.re); if (m) { match = r; (r.keys || []).forEach((k, i) => params[k] = m[i + 1]); break; } }
    window.scrollTo({ top: 0 });
    if (!match) { view.innerHTML = `<div class="page">${ICM.ui.empty('Página não encontrada', 'alert')}</div>`; return; }
    if (!reqOk(match.page) || (ehProf() && !paginaProfOk(match.page))) { view.innerHTML = `<div class="page">${ICM.ui.empty(ehProf() && reqOk(match.page) ? 'Acesso restrito: o perfil de professor vê só o que é das próprias turmas.' : 'Acesso restrito: esta função não está liberada para o seu usuário. Fale com a direção.', 'lock')}</div>`; return; }
    if (match.perm && !ICM.auth.can(match.perm)) { view.innerHTML = `<div class="page">${ICM.ui.empty('Acesso restrito ao seu perfil.', 'lock')}</div>`; return; }
    const desenhar = async () => {
      view.innerHTML = `<div class="page"><div class="card" style="height:120px;background:linear-gradient(90deg,var(--surface) 0,var(--surface-2) 50%,var(--surface) 100%);background-size:800px 100%;animation:shimmer 1.2s linear infinite"></div></div>`;
      try {
        await ICM.pages[match.page](view, params, query);
        ICM.ui.countUp(view);
      } catch (e) {
        console.error(e);
        view.innerHTML = `<div class="page">${ICM.ui.empty(e.code === 403 ? e.message : 'Não foi possível carregar esta página.', e.code === 403 ? 'lock' : 'alert')}</div>`;
      }
    };
    // Troca de tela com deslize (transição nativa do navegador). Só quando muda de tela: redesenhar a mesma
    // tela depois de salvar fica sem animação. Se a tela demora a carregar, o deslize segue com o "carregando".
    const outraTela = path !== telaAtual; telaAtual = path;
    if (!outraTela || !VT || document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches) return desenhar();
    if (transicao) try { transicao.skipTransition(); } catch (e) { /* */ }
    let fim; const terminou = new Promise(r => { fim = r; });
    const t = document.startViewTransition(() => { const p = desenhar(); p.then(fim); return Promise.race([p, new Promise(r => setTimeout(r, 450))]); });
    transicao = t;
    t.ready.catch(() => { });
    t.finished.catch(() => { }).finally(() => { if (transicao === t) transicao = null; });
    await terminou;
  }
  const VT = typeof document.startViewTransition === 'function';
  let transicao = null, telaAtual = null;
  if (VT) document.documentElement.classList.add('vt');

  async function refreshAlerts() {
    try { alertCount = (await ICM.api.assiduidade.alertas()).length; } catch (e) { alertCount = 0; }
    try { atrasoCount = (await ICM.api.emprestimos.list({ status: 'atrasado' })).length; } catch (e) { atrasoCount = 0; }
    try { docsCount = ICM.auth.can('docinst.ver') ? (await ICM.api.docsInst.list()).filter(d => d.status.nivel === 'danger').length : 0; } catch (e) { docsCount = 0; }
    try { pedidosCount = ICM.auth.can('alunos.editar') ? (await Promise.all(['solicitacoes_cadastro', 'solicitacoes_justificativa'].map(c => ICM.store.list(c, x => x.status === 'pendente').catch(() => [])))).flat().length : 0; } catch (e) { pedidosCount = 0; }
    try { inadCount = ICM.auth.can('associados.gerir') ? (await ICM.api.associados.list()).filter(a => a.status === 'ativo' && !a.em_dia).length : 0; } catch (e) { inadCount = 0; }
    // Espaço do Supabase: mede no máximo 1 vez por hora por aba (só o administrador)
    try {
      if (ICM.auth.can('backup.exportar') && ICM.api.espaco && ICM.api.espaco.disponivel()) {
        let c = null; try { c = JSON.parse(sessionStorage.getItem('icm_espaco') || 'null'); } catch (e) { /* */ }
        if (!c || Date.now() - c.em > 3600000) { const m = await ICM.api.espaco.medir(); c = { em: Date.now(), pct: Math.max(m.pctBanco, m.pctArquivos) }; sessionStorage.setItem('icm_espaco', JSON.stringify(c)); }
        espacoCount = c.pct >= 70 ? 1 : 0;
      } else espacoCount = 0;
    } catch (e) { espacoCount = 0; }
    try { govCount = ICM.auth.can('governanca.ver') ? (await ICM.api.governanca.mandatos()).filter(m => m.status === 'a_vencer').length : 0; } catch (e) { govCount = 0; }
    try { chatCount = await ICM.api.chat.naoLidas(); } catch (e) { chatCount = 0; }
    const path = (location.hash || '#/').slice(1).split('?')[0];
    if (root.querySelector('.tn-menu')) renderNav(path);
    if (!contPronto) { guardarCont(); contPronto = true; }
  }

  // Pedidos das famílias: confere a cada minuto (aba visível) se chegou pedido novo, sem refazer todos os alertas
  async function conferirPedidos() {
    if (!ICM.auth.can('alunos.editar')) return;
    try {
      const n = (await Promise.all(['solicitacoes_cadastro', 'solicitacoes_justificativa'].map(c => ICM.store.list(c, x => x.status === 'pendente').catch(() => [])))).flat().length;
      if (n !== pedidosCount) { pedidosCount = n; const path = (location.hash || '#/').slice(1).split('?')[0]; if (root.querySelector('.tn-menu')) renderNav(path); }
    } catch (e) { /* sem rede: tenta no próximo minuto */ }
  }

  async function start(user) {
    if (ICM.listas) await ICM.listas.carregar();
    shell(user);
    window.addEventListener('hashchange', route);
    await route();
    refreshAlerts();
    refreshChat();
    // Com o banco: mensagem nova chega na hora (tempo real); a verificação a cada 10 s continua como reserva
    if (ICM.store.aoMudar) ICM.store.aoMudar('chat_mensagens', () => { refreshChat(); document.dispatchEvent(new CustomEvent('icm:chat')); });
    setInterval(() => { if (!document.hidden) refreshChat(); }, 10000);
    setInterval(() => { if (!document.hidden) conferirPedidos(); }, 60000);
    // Posts novos do blog → chat (quem tem permissão de grupos do chat verifica ao abrir e a cada 15 min)
    const verBlog = () => ICM.blog && ICM.blog.sincronizar().then(n => { if (n) refreshChat(); }).catch(() => { });
    verBlog();
    setInterval(() => { if (!document.hidden) verBlog(); }, 900000);
    ICM.pages._rotinaAutomatica().catch(() => { });
    if (ICM.geo) ICM.geo.iniciar();   // localiza endereços novos para o mapa dos atendidos
  }

  // Mensagens novas do chat: número no menu, no título da aba e aviso clicável
  let chatAvisada = null, chatPrimeira = true;
  async function refreshChat() {
    try {
      const n = await ICM.api.chat.novidades(); chatCount = n.total;
      if (n.ultima && n.ultima.id !== chatAvisada) {
        if (!chatPrimeira && !/^#\/chat/.test(location.hash)) avisarMensagem(n.ultima);
        chatAvisada = n.ultima.id;
      }
      chatPrimeira = false;
    } catch (e) { chatCount = 0; }
    document.title = (chatCount ? `(${chatCount}) ` : '') + document.title.replace(/^\(\d+\)\s*/, '');
    const path = (location.hash || '#/').slice(1).split('?')[0];
    if (root.querySelector('.tn-menu')) renderNav(path);
  }

  function avisarMensagem(m) {
    let box = document.querySelector('.toasts');
    if (!box) { box = document.createElement('div'); box.className = 'toasts'; box.setAttribute('role', 'status'); document.body.appendChild(box); }
    const t = document.createElement('button');
    t.type = 'button'; t.className = 'toast info toast-chat';
    t.innerHTML = `<div class="ic">${I('chat', 18)}</div><div><b>${esc(m.autor)}${m.conversa ? ' · ' + esc(m.conversa) : ''}</b><div class="small">${esc(String(m.texto).slice(0, 90))}${String(m.texto).length > 90 ? '…' : ''}</div></div>`;
    const sair = () => { t.classList.add('out'); setTimeout(() => t.remove(), 300); };
    t.addEventListener('click', () => { location.hash = '#/chat/' + m.cid; sair(); });
    box.appendChild(t); setTimeout(sair, 8000);
  }

  ICM.app = { ehProf, setCrumbs, refreshAlerts, refreshChat, go: h => { location.hash = h; }, reload: route, navItens: () => NAV() };

  // ---------- Inicialização ----------
  (async function boot() {
    // App instalável e com funcionamento offline (exige HTTPS ou localhost)
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => { });
    await ICM.store.init();
    // Verificação pública de certificado (QR Code) — não exige login
    const pub = (location.hash || '').match(/^#\/verificar\/([\w-]+)/);
    const fam = (location.hash || '').match(/^#\/(portal|assinar\/([\w-]+))/);
    if (fam) { window.addEventListener('hashchange', () => location.reload()); return fam[2] ? ICM.pages.assinar(root, fam[2]) : ICM.pages.portal(root); }
    // Portal do voluntário (inscrição, escala, horas e certificado)
    if (/^#\/voluntario\/?$/.test(location.hash || '')) { window.addEventListener('hashchange', () => location.reload()); return ICM.pages.voluntarioPortal(root); }
    // Página pública de doação (campanhas + Pix)
    const doar = (location.hash || '').match(/^#\/doar(?:\/([\w-]+))?$/);
    if (doar) { window.addEventListener('hashchange', () => location.reload()); return ICM.pages.doar(root, doar[1]); }
    if (pub) { await ICM.pages.verificar(root, pub[1]); window.addEventListener('hashchange', () => location.reload(), { once: true }); return; }
    const user = await ICM.auth.restore();
    if (user) start(user);
    else ICM.pages.login(root, start);
  })();
})();
