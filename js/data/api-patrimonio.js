/* Patrimônio e empréstimos: inventário, histórico do bem, termos, devoluções.
   (Separado de api.js para o arquivo central de regras ficar menor; usa os mesmos ajudantes de ICM.api._h.) */
(function () {
  const S = () => ICM.store;
  const A = () => ICM.auth;
  const u = () => ICM.util;
  const H = () => ICM.api._h;
  const need = p => H().need(p);
  const me = () => H().me();
  const isProf = () => H().isProf();
  const audit = (...a) => H().audit(...a);
  const alunosVisiveisIds = () => H().alunosVisiveisIds();

  // ---------- Patrimônio ----------
  function stripValor(i) { return A().can('patrimonio.valores') ? i : { ...i, valor_unitario: null, nota_fiscal: '', fornecedor: '' }; }
  // Nome do tipo de evento no histórico do bem (inclui os tipos criados no "+")
  const TIPOS_EVENTO_PAT = { entrada: 'Entrada no inventário', edicao: 'Dados alterados', extravio: 'Extravio', emprestimo: 'Empréstimo', devolucao: 'Devolução', foto: 'Foto do estado do bem', foto_removida: 'Foto removida' };
  function tipoOcorrenciaPat(t) { return (ICM.C.TIPOS_OCORRENCIA_PAT || {})[t] || TIPOS_EVENTO_PAT[t] || (t ? t.charAt(0).toUpperCase() + t.slice(1) : 'Ocorrência'); }
  function enrichEmp(e, itens, alunos, users) {
    const item = itens.find(i => i.id === e.item_id) || { nome: '?', tombo: '' };
    let tomador = '', contato = '', responsavel = '';
    if (e.tipo_tomador === 'aluno') { const a = alunos.find(x => x.id === e.aluno_id) || {}; tomador = a.nome || '?'; responsavel = a.responsavel ? `${a.responsavel.nome} (${a.responsavel.parentesco})` : ''; contato = a.responsavel ? a.responsavel.telefone : ''; }
    else if (e.tipo_tomador === 'colaborador') { const c = users.find(x => x.id === e.colaborador_id) || {}; tomador = c.nome || '?'; contato = c.email || ''; }
    else if (e.terceiro) { tomador = e.terceiro.nome; responsavel = e.terceiro.responsavel || ''; contato = e.terceiro.telefone || ''; }
    const un = id => (users.find(x => x.id === id) || {}).nome || '';
    return { ...e, item: { id: item.id, nome: item.nome, tombo: item.tombo, categoria: item.categoria }, tomador, responsavel, contato, entregue_por_nome: un(e.entregue_por), recebido_por_nome: un(e.recebido_por) };
  }

  const api = {
    patrimonio: {
      async list({ q, categoria, situacao } = {}) {
        let l = await S().list('patrimonio');
        if (categoria) l = l.filter(i => i.categoria === categoria);
        if (situacao) l = l.filter(i => i.situacao === situacao);
        if (q) { const s = q.toLowerCase(); l = l.filter(i => [i.nome, i.tombo, i.marca, i.modelo, i.numero_serie, i.local].join(' ').toLowerCase().includes(s)); }
        const emp = await S().list('emprestimos', e => e.status === 'ativo');
        return l.map(i => ({ ...stripValor(i), emprestados: emp.filter(e => e.item_id === i.id).reduce((s, e) => s + e.quantidade, 0) }))
          .map(i => ({ ...i, disponivel: i.situacao === 'ativo' ? Math.max(0, i.quantidade - i.emprestados) : 0 }))
          .sort((a, b) => a.tombo.localeCompare(b.tombo));
      },
      async get(id) {
        const i = await S().get('patrimonio', id); if (!i) return null;
        const emp = await S().list('emprestimos', e => e.status === 'ativo' && e.item_id === id);
        const emprestados = emp.reduce((s, e) => s + e.quantidade, 0);
        return { ...stripValor(i), emprestados, disponivel: i.situacao === 'ativo' ? Math.max(0, i.quantidade - emprestados) : 0 };
      },
      async save(i) {
        need('patrimonio.editar');
        i = { ...i }; delete i.emprestados; delete i.disponivel;
        if (!i.nome) throw new Error('Informe o nome do bem.');
        if (!(i.quantidade >= 1)) throw new Error('Quantidade deve ser 1 ou mais.');
        if (i.id) {
          const atual = await ICM.api.patrimonio.get(i.id);
          if (!atual) throw new Error('Não foi possível conferir este bem agora. Recarregue a página (Ctrl+F5) e tente salvar de novo.');
          if (i.quantidade < atual.emprestados) throw new Error(`Há ${atual.emprestados} unidade(s) emprestada(s); a quantidade não pode ser menor.`);
          // Mudança de local, estado ou quantidade pela edição também entra no histórico do bem
          const mud = [['local', 'Local', v => v || '—'], ['estado', 'Estado', v => ICM.C.ESTADOS_PAT[v] || v || '—'], ['quantidade', 'Quantidade', v => String(v ?? '—')]]
            .filter(([k]) => k in i && String(i[k] ?? '') !== String(atual[k] ?? ''))
            .map(([k, n, f]) => `${n}: ${f(atual[k])} → ${f(i[k])}`);
          if (mud.length) i.historico = (atual.historico || []).concat([{ data: u().today(), tipo: 'edicao', descricao: mud.join(' · '), usuario: me().nome }]);
          else delete i.historico;
          const r = await S().update('patrimonio', i.id, i);
          await audit('editar', 'patrimonio', r.id, `${r.tombo} — ${r.nome}`);
          return r;
        }
        const all = await S().list('patrimonio');
        const seq = all.reduce((m, x) => Math.max(m, Number((x.tombo.match(/(\d+)$/) || [0, 0])[1])), 0) + 1;
        const r = await S().insert('patrimonio', { situacao: 'ativo', estado: 'bom', historico: [{ data: u().today(), tipo: 'entrada', descricao: 'Cadastro no inventário', usuario: me().nome }], ...i, tombo: `ICM-PAT-${String(seq).padStart(4, '0')}` });
        await audit('criar', 'patrimonio', r.id, `${r.tombo} — ${r.nome}`);
        return r;
      },
      async registrar(id, { tipo, descricao, situacao, estado, data, local }) {
        need('patrimonio.editar');
        const i = await S().get('patrimonio', id);
        if (!tipo) throw new Error('Escolha o tipo da ocorrência.');
        if (tipo === 'baixa') {
          const emp = await S().list('emprestimos', e => e.status === 'ativo' && e.item_id === id);
          if (emp.length) throw new Error('Há empréstimos em aberto deste bem. Registre a devolução antes da baixa.');
        }
        descricao = String(descricao || '').trim();
        if (!descricao) throw new Error('Descreva o motivo.');
        local = String(local || '').trim();
        const extra = [estado && estado !== i.estado ? `Estado: ${ICM.C.ESTADOS_PAT[i.estado] || i.estado || '—'} → ${ICM.C.ESTADOS_PAT[estado] || estado}` : '',
          local && local !== i.local ? `Local: ${i.local || '—'} → ${local}` : ''].filter(Boolean);
        const hist = (i.historico || []).concat([{ data: data || u().today(), tipo, descricao, ...(extra.length ? { mudancas: extra.join(' · ') } : {}), usuario: me().nome }]);
        const patch = { historico: hist, situacao: situacao || i.situacao, estado: estado || i.estado };
        if (local) patch.local = local;
        const r = await S().update('patrimonio', id, patch);
        await audit(tipo, 'patrimonio', id, `${i.tombo} — ${descricao}`);
        return r;
      },
      tipoNome: tipoOcorrenciaPat,
      // Linha do tempo completa do bem: cadastro, ocorrências, edições e cada empréstimo e devolução
      async timeline(id, emps) {
        const i = await S().get('patrimonio', id); if (!i) return [];
        emps = emps || await ICM.api.emprestimos.list({ item_id: id });
        const nums = new Set(emps.map(e => e.numero));
        const EST = v => (ICM.C.ESTADOS_PAT[v] || v || '').toLowerCase();
        const ev = [];
        (i.historico || []).forEach((h, n) => {
          // Avaria/extravio que a devolução já gravava aparecem no evento da própria devolução
          const m = String(h.descricao || '').match(/^(EMP-\d{4}-\d+):/);
          if (m && nums.has(m[1]) && ['avaria', 'extravio'].includes(h.tipo)) return;
          ev.push({ data: h.data, ord: n, tipo: h.tipo, titulo: tipoOcorrenciaPat(h.tipo), descricao: h.descricao, mudancas: h.mudancas || '', usuario: h.usuario || '' });
        });
        (i.fotos || []).forEach(f => ev.push({ data: f.data, ord: 5e5, tipo: 'foto', titulo: 'Foto do estado do bem', foto: { id: f.id, src: f.src || f.imagem || '' },
          descricao: [f.unidade ? `Unidade ${f.unidade} de ${i.quantidade}` : '', f.legenda].filter(Boolean).join(' — ') || 'Foto sem legenda', usuario: f.autor || '' }));
        emps.forEach(e => {
          const quem = `${e.tomador}${ICM.C.TIPOS_TOMADOR[e.tipo_tomador] ? `, ${ICM.C.TIPOS_TOMADOR[e.tipo_tomador].toLowerCase()}` : ''}`;
          ev.push({ data: e.data_saida, ord: 1e6, tipo: 'emprestimo', titulo: 'Empréstimo', emprestimo: e.numero,
            descricao: `${e.numero}: ${e.quantidade} unidade(s) para ${quem}${e.responsavel ? ` · responsável ${e.responsavel}` : ''}. Saiu em estado ${EST(e.estado_saida) || '—'}${e.finalidade ? ` · ${e.finalidade}` : ''} · devolução prevista ${u().fmtDate(e.previsao_devolucao)}.`,
            usuario: e.entregue_por_nome || '' });
          if (e.status === 'devolvido' || e.status === 'extraviado') {
            const ext = e.status === 'extraviado';
            ev.push({ data: e.data_devolucao, ord: 2e6, tipo: ext ? 'extravio' : 'devolucao', titulo: ext ? 'Extravio (não devolvido)' : 'Devolução', emprestimo: e.numero,
              descricao: ext ? `${e.numero}: ${e.quantidade} unidade(s) não devolvida(s) por ${e.tomador}; descontada(s) do inventário.${e.obs_devolucao ? ' ' + e.obs_devolucao : ''}`
                : `${e.numero}: ${e.tomador} devolveu ${e.quantidade} unidade(s) em estado ${EST(e.estado_devolucao) || '—'}.${e.obs_devolucao ? ' ' + e.obs_devolucao : ''}`,
              usuario: e.recebido_por_nome || '' });
          }
        });
        return ev.sort((a, b) => String(a.data || '').localeCompare(String(b.data || '')) || a.ord - b.ord);
      }
    },

    emprestimos: {
      async list({ status, aluno_id, item_id } = {}) {
        let l = await S().list('emprestimos');
        if (isProf()) { const vis = await alunosVisiveisIds(); l = l.filter(e => e.tipo_tomador === 'aluno' && vis.has(e.aluno_id)); }
        if (aluno_id) l = l.filter(e => e.aluno_id === aluno_id);
        if (item_id) l = l.filter(e => e.item_id === item_id);
        const hoje = u().today();
        l = l.map(e => ({ ...e, atrasado: e.status === 'ativo' && e.previsao_devolucao && e.previsao_devolucao < hoje }));
        if (status === 'atrasado') l = l.filter(e => e.atrasado);
        else if (status) l = l.filter(e => e.status === status);
        const [itens, alunos, users] = [await S().list('patrimonio'), await S().list('alunos'), await S().list('usuarios')];
        return l.map(e => enrichEmp(e, itens, alunos, users)).sort((a, b) => b.data_saida.localeCompare(a.data_saida));
      },
      async get(id) { const l = await ICM.api.emprestimos.list(); return l.find(e => e.id === id) || null; },
      async emprestar(o) {
        need('patrimonio.emprestar');
        const item = await ICM.api.patrimonio.get(o.item_id);
        if (!item) throw new Error('Selecione o bem.');
        if (!item.emprestavel) throw new Error('Este bem não está liberado para empréstimo.');
        if (item.situacao !== 'ativo') throw new Error('Bem em manutenção ou baixado.');
        o.quantidade = Number(o.quantidade || 1);
        if (o.quantidade < 1 || o.quantidade > item.disponivel) throw new Error(`Disponível: ${item.disponivel} unidade(s).`);
        if (o.tipo_tomador === 'aluno' && !o.aluno_id) throw new Error('Selecione o aluno.');
        if (o.tipo_tomador === 'colaborador' && !o.colaborador_id) throw new Error('Selecione o colaborador.');
        if (o.tipo_tomador === 'terceiro' && (!o.terceiro || !o.terceiro.nome || !o.terceiro.documento)) throw new Error('Informe nome e documento (CPF/CNPJ) do terceiro.');
        if (!o.previsao_devolucao) throw new Error('Informe a data prevista de devolução.');
        if (o.previsao_devolucao < o.data_saida) throw new Error('A devolução não pode ser antes da saída.');
        if (o.tipo_tomador !== 'aluno') o.aluno_id = null;
        if (o.tipo_tomador !== 'terceiro') o.terceiro = null;
        if (o.tipo_tomador !== 'colaborador') o.colaborador_id = null;
        const all = await S().list('emprestimos'); const ano = (o.data_saida || u().today()).slice(0, 4);
        const seq = all.filter(e => e.numero.includes(`-${ano}-`)).length + 1;
        const r = await S().insert('emprestimos', { ...o, numero: `EMP-${ano}-${String(seq).padStart(4, '0')}`, status: 'ativo', entregue_por: me().id, data_devolucao: null });
        await audit('emprestar', 'emprestimos', r.id, `${r.numero}: ${o.quantidade}x ${item.nome}`);
        return r;
      },
      async devolver(id, { data_devolucao, estado_devolucao, obs_devolucao }) {
        need('patrimonio.emprestar');
        const e = await S().get('emprestimos', id);
        if (e.status !== 'ativo') throw new Error('Este empréstimo já foi encerrado.');
        if (!data_devolucao) throw new Error('Informe a data da devolução.');
        if (data_devolucao < e.data_saida) throw new Error('Data de devolução anterior à saída.');
        const status = estado_devolucao === 'extraviado' ? 'extraviado' : 'devolvido';
        const r = await S().update('emprestimos', id, { status, data_devolucao, estado_devolucao, obs_devolucao, recebido_por: me().id });
        if (['ruim', 'inservivel', 'extraviado'].includes(estado_devolucao)) {
          const i = await S().get('patrimonio', e.item_id);
          const hist = (i.historico || []).concat([{ data: data_devolucao, tipo: estado_devolucao === 'extraviado' ? 'extravio' : 'avaria', descricao: `${e.numero}: ${estado_devolucao === 'extraviado' ? `${e.quantidade} unidade(s) não devolvida(s)` : 'devolvido com avaria'}. ${obs_devolucao || ''}`.trim(), usuario: me().nome }]);
          const patch = { historico: hist };
          if (estado_devolucao === 'extraviado') patch.quantidade = Math.max(0, i.quantidade - e.quantidade);
          await S().update('patrimonio', i.id, patch);
        }
        await audit('devolver', 'emprestimos', id, `${e.numero}: ${status === 'extraviado' ? 'extraviado' : 'devolvido'} (${estado_devolucao})`);
        return r;
      },
      // Termo impresso e assinado (foto ou PDF) anexado ao próprio empréstimo; trocar o arquivo substitui o anterior
      async anexarTermo(id, file) {
        need('patrimonio.emprestar');
        if (!file) throw new Error('Selecione o arquivo.');
        let data, mime;
        if (/^image\/(jpeg|png|webp)$/.test(file.type)) { data = await u().compressImage(file, 1600, .82); mime = 'image/jpeg'; }
        else if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) {
          const lim = S().modo === 'supabase' ? 10 : 2;
          if (file.size > lim * 1024 * 1024) throw new Error(`PDF acima de ${lim} MB. Reduza o arquivo ou fotografe o termo.`);
          data = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsDataURL(file); });
          mime = 'application/pdf';
        } else throw new Error('Envie uma foto (JPG, PNG) ou um PDF do termo assinado.');
        const e = await S().get('emprestimos', id); if (!e) throw new Error('Empréstimo não encontrado.');
        const r = await S().update('emprestimos', id, { termo_assinado: true, termo_arquivo: { nome: file.name, mime, data, anexado_em: new Date().toISOString(), anexado_por: me().nome } });
        await audit('anexar', 'emprestimos', id, `Termo assinado anexado: ${e.numero}`);
        return r;
      }
    }
  };

  ICM.api.patrimonio = api.patrimonio;
  ICM.api.emprestimos = api.emprestimos;
})();
