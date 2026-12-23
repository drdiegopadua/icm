/* Casos de teste automáticos do ICM Sistema.
   Rodam DENTRO do sistema, no modo demonstração (dados fictícios, num navegador separado):
   nada toca o banco real. Para rodar:  node tests/rodar.mjs
   Cada caso: teste('nome', async () => { ... }) — falha se lançar erro. */
(function () {
  const casos = [];
  const teste = (nome, fn, papel = 'admin') => casos.push({ nome, fn, papel });
  const ok = (cond, msg) => { if (!cond) throw new Error(msg || 'condição falsa'); };
  const igual = (a, b, msg) => { if (a !== b) throw new Error(`${msg || 'valores diferentes'}: esperado ${JSON.stringify(b)}, veio ${JSON.stringify(a)}`); };
  async function falha(fn, re, msg) {
    try { await fn(); } catch (e) { if (re && !re.test(e.message)) throw new Error(`${msg || 'erro diferente'}: "${e.message}"`); return e; }
    throw new Error((msg || 'deveria ter dado erro') + ', mas passou');
  }
  const espera = ms => new Promise(r => setTimeout(r, ms));
  async function ate(cond, ms = 6000, msg = 'tempo esgotado') { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = await cond(); if (v) return v; await espera(80); } throw new Error(msg); }
  const api = () => ICM.api, st = () => ICM.store;
  const hoje = () => ICM.util.today();
  // Abre uma tela e espera ela terminar de desenhar
  async function abrir(hash) { location.hash = hash; await espera(250); await ate(() => !document.querySelector('.page-loading, .skeleton-page'), 8000, `a tela ${hash} não terminou de abrir`); await espera(250); }

  // ---------------- Patrimônio ----------------
  teste('Patrimônio: empréstimo e devolução entram no histórico do bem', async () => {
    const it = (await api().patrimonio.list()).find(i => i.emprestavel && i.disponivel > 0 && i.situacao === 'ativo');
    ok(it, 'nenhum bem disponível no demo');
    const al = (await api().alunos.list({ status: 'ativo' }))[0];
    const e = await api().emprestimos.emprestar({ item_id: it.id, quantidade: 1, tipo_tomador: 'aluno', aluno_id: al.id, data_saida: hoje(), previsao_devolucao: ICM.util.addDays(hoje(), 7), estado_saida: 'bom' });
    let tl = await api().patrimonio.timeline(it.id);
    ok(tl.some(x => x.tipo === 'emprestimo' && x.emprestimo === e.numero), 'empréstimo não apareceu no histórico');
    await api().emprestimos.devolver(e.id, { data_devolucao: hoje(), estado_devolucao: 'bom', obs_devolucao: 'teste' });
    tl = await api().patrimonio.timeline(it.id);
    ok(tl.some(x => x.tipo === 'devolucao' && x.emprestimo === e.numero), 'devolução não apareceu no histórico');
  });
  teste('Patrimônio: não empresta mais do que há disponível', async () => {
    const it = (await api().patrimonio.list()).find(i => i.emprestavel && i.disponivel > 0 && i.situacao === 'ativo');
    const al = (await api().alunos.list({ status: 'ativo' }))[0];
    await falha(() => api().emprestimos.emprestar({ item_id: it.id, quantidade: it.disponivel + 1, tipo_tomador: 'aluno', aluno_id: al.id, data_saida: hoje(), previsao_devolucao: hoje() }), /Disponível/);
  });
  teste('Patrimônio: manutenção entra no histórico e bloqueia empréstimo', async () => {
    const it = (await api().patrimonio.list()).find(i => i.emprestavel && i.disponivel > 0 && i.situacao === 'ativo');
    await api().patrimonio.registrar(it.id, { tipo: 'manutencao', descricao: 'Teste automático', situacao: 'manutencao', local: 'Oficina' });
    const tl = await api().patrimonio.timeline(it.id);
    ok(tl.some(x => x.tipo === 'manutencao' && /Oficina/.test(x.mudancas)), 'manutenção/local não registrados');
    const al = (await api().alunos.list({ status: 'ativo' }))[0];
    await falha(() => api().emprestimos.emprestar({ item_id: it.id, quantidade: 1, tipo_tomador: 'aluno', aluno_id: al.id, data_saida: hoje(), previsao_devolucao: hoje() }), /manutenção/);
    await api().patrimonio.registrar(it.id, { tipo: 'retorno', descricao: 'Voltou', situacao: 'ativo' });
  });
  teste('Patrimônio: tela do bem mostra histórico, botão de imprimir e foto em tela cheia', async () => {
    const it = (await api().patrimonio.list())[0];
    await st().update('patrimonio', it.id, { fotos: [{ id: 'fot_teste', data: hoje(), legenda: 'Foto de teste', autor: 'Teste', src: 'data:image/gif;base64,R0lGODlhAQABAAAAACw=' }] });
    await abrir('#/patrimonio/' + it.id);
    ok(document.querySelector('[data-hist-pr]'), 'sem botão Imprimir histórico');
    ok([...document.querySelectorAll('.tl-title')].some(t => /Foto/.test(t.textContent)), 'foto não entrou no histórico');
    document.querySelector('[data-foto-ver]').click();
    await ate(() => document.querySelector('.foto-cheia'), 2000, 'tela cheia não abriu');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await ate(() => !document.querySelector('.foto-cheia'), 2000, 'Esc não fechou a foto');
  });

  // ---------------- Chamada ----------------
  teste('Chamada: salvar presença e falta justificada com motivo', async () => {
    const t = (await api().turmas.list()).find(x => x.status !== 'encerrada');
    const al = await api().turmas.alunos(t.id); ok(al.length, 'turma sem alunos');
    const pres = Object.fromEntries(al.map((a, i) => [(a.aluno || a).id, i === 0 ? 'J' : 'P']));
    const id0 = Object.keys(pres)[0];
    const r = await api().aulas.save({ turma_id: t.id, data: hoje(), inicio: '08:00', fim: '09:00', status: 'realizada', presencas: pres, justificativas: { [id0]: 'Consulta médica' } });
    const a = await api().aulas.get(r.id);
    igual(a.presencas[id0], 'J', 'presença J'); igual(a.justificativas[id0], 'Consulta médica', 'motivo da justificativa');
    await falha(() => api().aulas.remove(r.id), /realizada/, 'aula realizada não pode ser apagada');
  });

  // ---------------- Pedidos das famílias ----------------
  teste('Pedidos das famílias: aceitar justificativa troca F por J', async () => {
    const t = (await api().turmas.list()).find(x => x.status !== 'encerrada');
    const al = await api().turmas.alunos(t.id); const aid = (al[0].aluno || al[0]).id;
    const aula = await api().aulas.save({ turma_id: t.id, data: ICM.util.addDays(hoje(), -1), inicio: '08:00', fim: '09:00', status: 'realizada', presencas: { [aid]: 'F' } });
    const p = await st().insert('solicitacoes_justificativa', { aluno_id: aid, aula_id: aula.id, turma_id: t.id, data: aula.data, motivo: 'Febre', status: 'pendente', criado_em: new Date().toISOString() });
    await abrir('#/pedidos-familia');
    const b = await ate(() => document.querySelector(`[data-aceitar="${p.id}"]`), 5000, 'pedido não apareceu na tela');
    b.click();
    const conf = await ate(() => document.querySelector('.modal [data-ok]'), 3000, 'confirmação não apareceu');
    conf.click();
    await ate(async () => ((await st().get('aulas', aula.id)).presencas || {})[aid] === 'J', 5000, 'falta não virou J');
    igual((await st().get('solicitacoes_justificativa', p.id)).status, 'aplicada', 'status do pedido');
  });
  teste('Pedidos das famílias: secretaria acessa a tela', async () => {
    await abrir('#/pedidos-familia');
    ok(/Pedidos das famílias/.test(document.body.innerText), 'secretaria não abriu a tela');
  }, 'secretaria');

  // ---------------- Permissões ----------------
  teste('Permissões: professor não cadastra bem nem vê valores do patrimônio', async () => {
    await falha(() => api().patrimonio.save({ nome: 'X', quantidade: 1 }), /permissão/);
    const it = (await api().patrimonio.list())[0];
    ok(!it || !it.valor_unitario, 'professor viu valor do bem');
  }, 'professor');
  teste('Permissões: professor não abre Backup e privacidade', async () => {
    await abrir('#/dados');
    ok(!/Baixar backup completo/.test(document.body.innerText), 'professor viu o backup');
  }, 'professor');

  // ---------------- Integridade e exclusões ----------------
  teste('Integridade: excluir turma não deixa matrículas soltas', async () => {
    const proj = (await api().projetos.list())[0];
    const t = await api().turmas.save({ nome: 'Turma teste exclusão', projeto_id: proj.id, vagas: 10, dias: [1], inicio: '08:00', fim: '09:00' });
    const al = (await api().alunos.list({ status: 'ativo' }))[0];
    await api().turmas.incluirAluno(t.id, al.id, hoje());
    await api().turmas.remove(t.id);
    const soltas = await st().list('matriculas', m => m.turma_id === t.id);
    igual(soltas.length, 0, 'matrículas soltas');
  });
  teste('Integridade: não exclui aluno com empréstimo em aberto', async () => {
    const e = (await api().emprestimos.list({ status: 'ativo' })).find(x => x.tipo_tomador === 'aluno');
    ok(e, 'demo sem empréstimo ativo de aluno');
    await falha(() => api().alunos.excluir(e.aluno_id, 'teste automático'), /empréstimo/);
  });
  teste('Integridade: conferência roda e não acha problemas nos dados de demonstração', async () => {
    const r = await api().integridade.conferir();
    ok(r.conferidos > 100, 'conferiu poucos registros');
    if (r.problemas.length) throw new Error(r.problemas.slice(0, 5).map(p => `${p.rotulo} (${p.colecao} ${p.id}: ${p.detalhe})`).join('; '));
  });

  // ---------------- Backup ----------------
  teste('Backup: o backup completo inclui financeiro, pedidos e contratos', async () => {
    await st().insert('solicitacoes_cadastro', { aluno_id: 'x', campos: {}, status: 'recusada' });
    const snap = await api().backup.snapshot({ comArquivos: false });
    ['alunos', 'fin_lancamentos', 'solicitacoes_cadastro', 'solicitacoes_justificativa', 'contratos_assinatura', 'ouvidoria', 'compras'].forEach(c => ok(Array.isArray(snap[c]), `backup sem "${c}"`));
    ok(snap.fin_lancamentos.length > 0, 'financeiro vazio no backup');
  });
  teste('Backup: testar um backup sem restaurar confere os números', async () => {
    const snap = await api().backup.snapshot({ comArquivos: false });
    const f = new File([JSON.stringify(snap)], 'teste.json', { type: 'application/json' });
    const r = await api().backup.testar(f);
    const al = r.linhas.find(l => l.c === 'alunos');
    igual(al.backup, al.agora, 'alunos no backup x hoje');
    igual(r.problemas.length, 0, 'problemas no backup recém-gerado: ' + r.problemas.join(' | '));
    await falha(() => api().backup.testar(new File(['{quebrado'], 'x.json')), /corrompido/);
  });

  // ---------------- Interface ----------------
  teste('Interface: busca acha "RH" e "senha"', async () => {
    ICM.extras.paleta();
    const inp = await ate(() => document.querySelector('.nx4-paleta input'));
    const busca = async q => { inp.value = q; inp.dispatchEvent(new Event('input')); await espera(400); return document.querySelector('.nx4-paleta-lista').innerText; };
    ok(/Equipe/.test(await busca('rh')), 'busca "rh" não achou Equipe');
    ok(/Usuários/.test(await busca('senha')), 'busca "senha" não achou Usuários');
    inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
  });
  teste('Interface: lista de empréstimos usa menu "⋯" e vira cartão no celular', async () => {
    await abrir('#/patrimonio?tab=emprestimos');
    await ate(() => document.querySelector('[data-mais-acoes]'), 5000, 'sem menu ⋯');
    document.querySelector('[data-mais-acoes]').click();
    ok(document.querySelector('.mais-acoes.aberto [data-termo]'), 'menu ⋯ não abriu com o Termo');
    document.body.click();
    await espera(200);
    await ate(() => document.querySelector('table.tabela-cartao td[data-label]'), 3000, 'tabela sem rótulos para o celular: ' + [...document.querySelectorAll('table')].map(t => t.className + '/' + t.querySelectorAll('tbody tr').length + '/' + t.querySelectorAll('tbody tr[data-rot]').length).join(','));
  });
  teste('Interface: aviso de erro fica na tela pelo menos 6 segundos e fecha no X', async () => {
    ICM.ui.toast('Erro de teste', 'danger');
    await espera(5500);
    const t = [...document.querySelectorAll('.toast.danger')].find(x => /Erro de teste/.test(x.textContent));
    ok(t && !t.classList.contains('out'), 'o aviso sumiu cedo demais');
    t.querySelector('.toast-x').click();
    await espera(400);
    ok(!document.body.contains(t), 'o X não fechou o aviso');
  });

  // ---------------- Todas as telas abrem sem erro ----------------
  for (const papel of ['admin', 'secretaria', 'professor']) {
    teste(`Todas as telas do menu abrem sem erro (${papel})`, async () => {
      const hrefs = [...new Set(ICM.app.navItens().flatMap(n => n.itens ? n.itens.map(x => x.href) : [n.href]).filter(Boolean))];
      ok(hrefs.length > 3, 'menu vazio');
      const ruins = [];
      for (const h of hrefs) {
        window.__erros = [];
        await abrir(h);
        await espera(300);
        const txt = document.querySelector('#view, main, .page') ? (document.querySelector('#view, main, .page').innerText || '') : '';
        if (window.__erros.length) ruins.push(`${h}: ${window.__erros[0]}`);
        else if (/Erro inesperado|is not defined|Cannot read prop|undefined is not/i.test(txt)) ruins.push(`${h}: erro na tela`);
      }
      if (ruins.length) throw new Error(ruins.join(' | '));
    }, papel);
  }

  window.__ICM_TESTES = { casos, ate, espera };
})();
