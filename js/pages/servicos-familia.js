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
})();
