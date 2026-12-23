/* Conferência de integridade dos dados (só lê, não altera nada).
   Como quase tudo fica numa tabela genérica do banco, o próprio banco não impede, por exemplo,
   uma matrícula apontando para um aluno que foi apagado. Esta conferência procura esses casos. */
(function () {
  const S = () => ICM.store;
  const A = () => ICM.auth;

  // [coleção, campo, coleção de destino, rótulo, condição opcional]
  const LIGACOES = [
    ['matriculas', 'aluno_id', 'alunos', 'Matrícula em turma sem o aluno'],
    ['matriculas', 'turma_id', 'turmas', 'Matrícula em turma que não existe'],
    ['aulas', 'turma_id', 'turmas', 'Aula de turma que não existe'],
    ['turmas', 'projeto_id', 'projetos', 'Turma ligada a projeto que não existe'],
    ['turmas', 'professor_id', 'usuarios', 'Turma com professor que não existe'],
    ['emprestimos', 'item_id', 'patrimonio', 'Empréstimo de bem que não existe'],
    ['emprestimos', 'aluno_id', 'alunos', 'Empréstimo para aluno que não existe', e => e.tipo_tomador === 'aluno'],
    ['ocorrencias', 'aluno_id', 'alunos', 'Ocorrência de aluno que não existe'],
    ['mensalidades', 'associado_id', 'associados', 'Mensalidade de associado que não existe'],
    ['solicitacoes_cadastro', 'aluno_id', 'alunos', 'Pedido de família de aluno que não existe'],
    ['solicitacoes_justificativa', 'aluno_id', 'alunos', 'Justificativa de aluno que não existe'],
    ['solicitacoes_justificativa', 'aula_id', 'aulas', 'Justificativa de aula que não existe']
  ];
  // [coleção, campo, rótulo] — valores que não podem se repetir
  const UNICOS = [
    ['alunos', 'matricula', 'Número de matrícula repetido'],
    ['patrimonio', 'tombo', 'Tombo de patrimônio repetido'],
    ['emprestimos', 'numero', 'Número de empréstimo repetido']
  ];
  const LINK = { alunos: id => `#/alunos/${id}`, turmas: id => `#/turmas/${id}`, patrimonio: id => `#/patrimonio/${id}`, matriculas: () => '#/turmas', aulas: () => '#/turmas', emprestimos: () => '#/patrimonio?tab=emprestimos' };

  async function conferir() {
    if (!A().can('backup.exportar')) throw new Error('Somente administradores conferem a integridade dos dados.');
    const cache = {};
    const lista = async c => (cache[c] = cache[c] || await S().list(c).catch(() => []));
    const problemas = [];
    for (const [col, campo, destino, rotulo, cond] of LIGACOES) {
      const regs = await lista(col); if (!regs.length) continue;
      const ids = new Set((await lista(destino)).map(x => x.id));
      regs.filter(r => r[campo] && (!cond || cond(r)) && !ids.has(r[campo]))
        .forEach(r => problemas.push({ tipo: 'ligacao', rotulo, colecao: col, id: r.id, detalhe: `${campo} = ${r[campo]}`, href: (LINK[col] || (() => ''))(r.id) }));
    }
    for (const [col, campo, rotulo] of UNICOS) {
      const vistos = new Map();
      (await lista(col)).forEach(r => { const v = r[campo]; if (!v) return; if (!vistos.has(v)) vistos.set(v, []); vistos.get(v).push(r); });
      vistos.forEach((rs, v) => { if (rs.length > 1) problemas.push({ tipo: 'repetido', rotulo, colecao: col, id: rs.map(r => r.id).join(', '), detalhe: `${v} aparece ${rs.length} vezes`, href: (LINK[col] || (() => ''))(rs[0].id) }); });
    }
    // Chamada com aluno que não existe mais
    const alunosIds = new Set((await lista('alunos')).map(a => a.id));
    (await lista('aulas')).forEach(a => {
      const fora = Object.keys(a.presencas || {}).filter(id => !alunosIds.has(id));
      if (fora.length) problemas.push({ tipo: 'ligacao', rotulo: 'Chamada com aluno que não existe', colecao: 'aulas', id: a.id, detalhe: `${fora.length} aluno(s) em ${a.data || 'aula'}`, href: '#/turmas' });
    });
    // Bem com mais unidades emprestadas do que tem
    const emp = (await lista('emprestimos')).filter(e => e.status === 'ativo');
    (await lista('patrimonio')).forEach(i => {
      const n = emp.filter(e => e.item_id === i.id).reduce((s, e) => s + Number(e.quantidade || 0), 0);
      if (n > Number(i.quantidade || 0)) problemas.push({ tipo: 'quantidade', rotulo: 'Bem com mais unidades emprestadas do que tem', colecao: 'patrimonio', id: i.id, detalhe: `${i.tombo}: ${n} emprestadas de ${i.quantidade}`, href: `#/patrimonio/${i.id}` });
    });
    const total = Object.values(cache).reduce((s, l) => s + l.length, 0);
    return { problemas, conferidos: total, em: new Date().toISOString() };
  }

  ICM.api = ICM.api || {};
  ICM.api.integridade = { conferir, LIGACOES, UNICOS };
})();
