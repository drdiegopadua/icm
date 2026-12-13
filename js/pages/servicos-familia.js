/* Serviços da família (App do Instituto): ouvidoria com protocolo e autorizações digitais. */
(function () {
  ICM.pages = ICM.pages || {};
  const { esc, fmtDate } = ICM.util;
  const ui = () => ICM.ui;
  const STATUS = { recebida: 'Recebida', em_analise: 'Em análise', respondida: 'Respondida', encerrada: 'Encerrada' };
  const agora = () => new Date().toISOString().slice(0, 16).replace('T', ' ');

  /* ----- Ouvidoria: a equipe lê, muda o andamento e responde ----- */
  ICM.pages.ouvidoriaAdmin = async function (el) {
    ICM.app.setCrumbs([['Início', '#/'], ['Ouvidoria']]);
    el.innerHTML = `<div class="page">
      <div class="page-head"><div><h1 class="page-title">Ouvidoria</h1>
        <div class="page-sub">Mensagens do App com número de protocolo. A família acompanha o andamento e a resposta pelo app.</div></div></div>
      <div class="card"><div data-lista><div class="xs muted">Carregando…</div></div></div></div>`;
    const lista = el.querySelector('[data-lista]');
    const desenhar = async () => {
      const itens = (await ICM.store.list('ouvidoria')).sort((a, b) => String(b.criado_em).localeCompare(String(a.criado_em)));
      if (!itens.length) { lista.innerHTML = `<div class="xs muted">Nenhuma mensagem recebida ainda.</div>`; return; }
      lista.innerHTML = itens.map(o => `<div class="row between wrap" style="padding:10px 0;border-bottom:1px solid var(--line,#2a2f38);cursor:pointer" data-abrir="${esc(o.id)}">
        <div><b>${esc(o.protocolo)}</b> · ${esc(o.tipo)}<div class="xs muted">${esc(o.criado_em || '')}${o.identificado && o.nome ? ' · ' + esc(o.nome) : ' · anônimo'}</div></div>
        <span class="badge ${o.status === 'respondida' ? 'ok' : o.status === 'recebida' ? 'warn' : 'neutral'}">${esc(STATUS[o.status] || o.status)}</span></div>`).join('');
      lista.querySelectorAll('[data-abrir]').forEach(r => r.addEventListener('click', () => abrir(itens.find(x => x.id === r.dataset.abrir))));
    };
    const abrir = (o) => {
      const m = ui().modal({
        title: `${o.protocolo} · ${o.tipo}`, size: 'sm',
        body: `<div class="mb-4"><div class="xs muted">${esc(o.criado_em || '')}</div>
          <p style="white-space:pre-wrap">${esc(o.mensagem)}</p>
          ${o.identificado ? `<div class="xs">Contato: ${esc(o.nome || '—')} · ${esc(o.contato || '—')}</div>` : '<div class="xs muted">Mensagem anônima</div>'}</div>
          <div class="field"><label>Andamento</label><select class="input" data-st>${Object.entries(STATUS).map(([k, v]) => `<option value="${k}" ${o.status === k ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
          <div class="field"><label>Resposta (aparece para a família no app)</label><textarea class="input" rows="4" maxlength="2000" data-res>${esc(o.resposta || '')}</textarea></div>`,
        foot: `<button class="btn" data-close>Fechar</button><button class="btn btn-primary" data-salvar>Salvar</button>`
      });
      m.$('[data-salvar]').addEventListener('click', async () => {
        const status = m.$('[data-st]').value, resposta = m.$('[data-res]').value.trim();
        if (status === 'respondida' && !resposta) return ui().toast('Escreva a resposta antes de marcar como respondida.', 'warn');
        await ICM.store.update('ouvidoria', o.id, { status, resposta, atualizado_em: agora() });
        m.close(); ui().toast('Ouvidoria atualizada', 'ok'); desenhar();
      });
    };
    desenhar();
  };

  /* ----- Autorizações: a equipe cria o pedido para uma turma; a família assina pelo app ----- */
  const TIPOS_AUT = { uso_imagem: 'Uso de imagem', viagem: 'Viagem', saida: 'Saída do projeto', outro: 'Outro' };
  ICM.pages.autorizacoesAdmin = async function (el) {
    ICM.app.setCrumbs([['Início', '#/'], ['Autorizações']]);
    const turmas = await ICM.store.list('turmas');
    el.innerHTML = `<div class="page">
      <div class="page-head"><div><h1 class="page-title">Autorizações das famílias</h1>
        <div class="page-sub">Cria um pedido para todos os alunos de uma turma. A família responde pelo App do Instituto.</div></div></div>
      <div class="card" style="margin-bottom:16px"><div class="form-grid">
        <label class="field"><span>Turma</span><select class="input" data-turma>${turmas.map(t => `<option value="${esc(t.id)}">${esc(t.nome)}</option>`).join('')}</select></label>
        <label class="field"><span>Tipo</span><select class="input" data-tipo>${Object.entries(TIPOS_AUT).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label>
        <label class="field span-2"><span>Título</span><input class="input" maxlength="120" data-titulo placeholder="Ex.: Autorização para viagem a Vitória"></label>
        <label class="field span-2"><span>Texto da autorização</span><textarea class="input" rows="4" maxlength="1500" data-texto placeholder="Descreva o que a família está autorizando."></textarea></label>
        <label class="field"><span>Responder até</span><input class="input" type="date" data-prazo></label>
      </div><div class="row between mt-4"><span class="xs muted" data-st></span><button class="btn btn-primary" data-criar>Criar pedido para a turma</button></div></div>
      <div class="card"><div data-lista></div></div></div>`;
    const lista = el.querySelector('[data-lista]');
    const desenhar = async () => {
      const itens = (await ICM.store.list('autorizacoes')).sort((a, b) => String(b.criado_em).localeCompare(String(a.criado_em)));
      const alunos = await ICM.store.list('alunos');
      const nome = id => (alunos.find(a => a.id === id) || {}).nome || '—';
      if (!itens.length) { lista.innerHTML = `<div class="xs muted">Nenhum pedido criado ainda.</div>`; return; }
      lista.innerHTML = itens.slice(0, 200).map(i => `<div class="row between wrap" style="padding:8px 0;border-bottom:1px solid var(--line,#2a2f38)">
        <div><b>${esc(nome(i.aluno_id))}</b> · ${esc(i.titulo)}<div class="xs muted">${esc(TIPOS_AUT[i.tipo] || i.tipo)}${i.prazo ? ' · responder até ' + esc(fmtDate(i.prazo)) : ''}</div></div>
        <span class="badge ${i.status === 'assinada' ? 'ok' : 'warn'}">${i.status === 'assinada' ? 'Autorizado por ' + esc(i.assinada_por || '') : 'Pendente'}</span></div>`).join('');
    };
    el.querySelector('[data-criar]').addEventListener('click', async () => {
      const turmaId = el.querySelector('[data-turma]').value, titulo = el.querySelector('[data-titulo]').value.trim();
      const texto = el.querySelector('[data-texto]').value.trim(), tipo = el.querySelector('[data-tipo]').value;
      const prazo = el.querySelector('[data-prazo]').value;
      if (!titulo || texto.length < 10) return ui().toast('Informe o título e um texto com pelo menos 10 caracteres.', 'warn');
      const mats = await ICM.store.list('matriculas', m => m.turma_id === turmaId && m.status === 'ativo');
      const ids = [...new Set(mats.map(m => m.aluno_id).filter(Boolean))];
      if (!ids.length) return ui().toast('Esta turma não tem alunos com matrícula ativa.', 'warn');
      const ok = await ui().confirm({ title: 'Criar pedido de autorização?', text: `"${titulo}" será enviado para ${ids.length} aluno(s) desta turma no App do Instituto.`, ok: 'Criar pedido' });
      if (!ok) return;
      for (const aluno_id of ids) {
        await ICM.store.insert('autorizacoes', { aluno_id, turma_id: turmaId, titulo, tipo, texto, prazo: prazo || null, status: 'pendente' });
      }
      el.querySelector('[data-titulo]').value = ''; el.querySelector('[data-texto]').value = ''; el.querySelector('[data-prazo]').value = '';
      ui().toast(`Pedido criado para ${ids.length} aluno(s)`, 'ok');
      desenhar();
    });
    desenhar();
  };
  /* ----- Pedidos das famílias: mudança de cadastro (a secretaria aprova) e avisos de ausência ----- */
  const CAMPOS_CADASTRO = { 'responsavel.telefone': 'Telefone do responsável', 'endereco.cep': 'CEP', 'endereco.logradouro': 'Logradouro', 'endereco.numero': 'Número', 'endereco.bairro': 'Bairro', 'escolaridade.escola': 'Escola' };
  ICM.pages.pedidosFamilia = async function (el) {
    ICM.app.setCrumbs([['Início', '#/'], ['Pedidos das famílias']]);
    el.innerHTML = `<div class="page">
      <div class="page-head"><div><h1 class="page-title">Pedidos das famílias</h1>
        <div class="page-sub">Mudanças de cadastro pedidas pelo App e avisos de ausência para as próximas aulas.</div></div></div>
      <div class="card mb-4"><h3>Mudanças de cadastro</h3><div data-pedidos><div class="xs muted">Carregando…</div></div></div>
      <div class="card"><h3>Avisos de ausência</h3><div data-avisos><div class="xs muted">Carregando…</div></div></div></div>`;
    const pedidosBox = el.querySelector('[data-pedidos]'), avisosBox = el.querySelector('[data-avisos]');

    const carregar = async () => {
      const [pedidos, alunos, turmas, avisos] = await Promise.all([
        ICM.store.list('solicitacoes_cadastro'), ICM.store.list('alunos'), ICM.store.list('turmas'), ICM.store.list('avisos_ausencia')]);
      const nomeAluno = id => (alunos.find(a => a.id === id) || {}).nome || '—';
      const nomeTurma = id => (turmas.find(t => t.id === id) || {}).nome || '—';

      const pendentes = pedidos.filter(p => p.status === 'pendente').sort((a, b) => String(a.criado_em).localeCompare(String(b.criado_em)));
      pedidosBox.innerHTML = !pendentes.length ? `<div class="xs muted">Nenhum pedido pendente.</div>` : pendentes.map(p => `
        <div style="padding:10px 0;border-bottom:1px solid var(--line,#2a2f38)">
          <div class="row between wrap"><b>${esc(nomeAluno(p.aluno_id))}</b><span class="xs muted">${esc(p.criado_em || '')}</span></div>
          <ul class="xs" style="margin:6px 0 10px 18px">${Object.entries(p.campos || {}).map(([k, v]) => `<li>${esc(CAMPOS_CADASTRO[k] || k)}: <b>${esc(v)}</b></li>`).join('')}</ul>
          <div class="row wrap" style="gap:8px"><button class="btn btn-primary btn-sm" data-aplicar="${esc(p.id)}">Aplicar no cadastro</button><button class="btn btn-sm" data-recusar="${esc(p.id)}">Recusar</button></div>
        </div>`).join('');

      pedidosBox.querySelectorAll('[data-aplicar]').forEach(b => b.addEventListener('click', async () => {
        const p = pendentes.find(x => x.id === b.dataset.aplicar);
        const aluno = alunos.find(a => a.id === p.aluno_id);
        if (!aluno) return ICM.ui.toast('Aluno não encontrado.', 'error');
        const ok = await ICM.ui.confirm({ title: 'Aplicar a mudança no cadastro?', text: `Os dados de ${nomeAluno(p.aluno_id)} serão atualizados com o que a família pediu.`, ok: 'Aplicar' });
        if (!ok) return;
        const patch = {};
        for (const [k, v] of Object.entries(p.campos || {})) {
          const [grupo, campo] = k.split('.');
          patch[grupo] = { ...(patch[grupo] || aluno[grupo] || {}), [campo]: v };
        }
        await ICM.store.update('alunos', aluno.id, patch);
        await ICM.store.update('solicitacoes_cadastro', p.id, { status: 'aplicada', resolvido_em: agora() });
        ICM.ui.toast('Cadastro atualizado.', 'ok');
        carregar();
      }));
      pedidosBox.querySelectorAll('[data-recusar]').forEach(b => b.addEventListener('click', async () => {
        const ok = await ICM.ui.confirm({ title: 'Recusar este pedido?', text: 'A família verá que o pedido não foi aceito. O cadastro não muda.', ok: 'Recusar', danger: true });
        if (!ok) return;
        await ICM.store.update('solicitacoes_cadastro', b.dataset.recusar, { status: 'recusada', resolvido_em: agora() });
        carregar();
      }));

      const hojeIso = ICM.util.today();
      const proximos = avisos.filter(a => String(a.data) >= hojeIso).sort((a, b) => String(a.data).localeCompare(String(b.data)));
      avisosBox.innerHTML = !proximos.length ? `<div class="xs muted">Nenhum aviso de ausência para os próximos dias.</div>` : proximos.map(a => `
        <div style="padding:8px 0;border-bottom:1px solid var(--line,#2a2f38)">
          <b>${esc(nomeAluno(a.aluno_id))}</b> não vai à <b>${esc(nomeTurma(a.turma_id))}</b>
          <div class="xs muted">${esc(ICM.util.fmtDate(a.data))}${a.motivo ? ' · ' + esc(a.motivo) : ''}</div>
        </div>`).join('');
    };
    await carregar();
  };

})();
