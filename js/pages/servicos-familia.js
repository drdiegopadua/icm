/* Serviços da família (App do Instituto): ouvidoria com protocolo e autorizações digitais. */
(function () {
  ICM.pages = ICM.pages || {};
  const { esc, fmtDate } = ICM.util;
  const ui = () => ICM.ui;
  const STATUS = { recebida: 'Recebida', em_analise: 'Em análise', respondida: 'Respondida', encerrada: 'Encerrada' };
  const agora = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16).replace('T', ' '); };   // hora local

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
  /* ----- Pedidos das famílias: nada muda no banco sem o aceite da equipe ----- */
  const CAMPOS_CADASTRO = { 'van.ponto': 'Ponto da van', 'responsavel.telefone': 'Telefone do responsável', 'endereco.cep': 'CEP', 'endereco.logradouro': 'Logradouro', 'endereco.numero': 'Número', 'endereco.bairro': 'Bairro', 'escolaridade.escola': 'Escola' };
  ICM.pages.pedidosFamilia = async function (el) {
    ICM.app.setCrumbs([['Alunos', '#/alunos'], ['Pedidos das famílias']]);
    el.innerHTML = `<div class="page">
      <div class="page-head"><div><h1 class="page-title">Pedidos das famílias</h1>
        <div class="page-sub">O que a família pede pelo App só muda no sistema depois do seu aceite.</div></div></div>
      <div class="card mb-4"><h3>Aguardando aceite <span data-n></span></h3><div data-pedidos><div class="xs muted">Carregando…</div></div></div>
      <div data-matriculas></div>
      <div class="card mb-4"><h3>Avisos de ausência</h3><div class="xs muted">Só informativo: não muda a chamada.</div><div data-avisos><div class="xs muted">Carregando…</div></div></div>
      <div class="card"><h3>Últimos respondidos</h3><div data-hist></div></div></div>`;
    const pedidosBox = el.querySelector('[data-pedidos]'), avisosBox = el.querySelector('[data-avisos]');
    const linha = 'padding:10px 0;border-bottom:1px solid var(--line,#2a2f38)';
    const quem = () => (ICM.auth.user() || {}).nome || '';

    const carregar = async () => {
      const [cadastro, justs, alunos, turmas, avisos] = await Promise.all([
        ICM.store.list('solicitacoes_cadastro'), ICM.store.list('solicitacoes_justificativa').catch(() => []),
        ICM.store.list('alunos'), ICM.store.list('turmas'), ICM.store.list('avisos_ausencia')]);
      const aluno = id => alunos.find(a => a.id === id);
      const nomeAluno = id => (aluno(id) || {}).nome || '—';
      const nomeTurma = id => (turmas.find(t => t.id === id) || {}).nome || '—';
      const atual = (p, k) => { const [g, c] = k.split('.'); return ((aluno(p.aluno_id) || {})[g] || {})[c] || ''; };
      const todos = [...cadastro.map(p => ({ ...p, _just: false })), ...justs.map(p => ({ ...p, _just: true }))];
      const tipo = p => p._just ? 'Justificativa de falta' : (p.campos || {})['van.ponto'] ? 'Ponto da van' : 'Cadastro';
      const detalhe = p => p._just
        ? `<li>Falta de ${esc(ICM.util.fmtDate(p.data))} em <b>${esc(nomeTurma(p.turma_id))}</b></li><li>Motivo: <b>${esc(p.motivo)}</b></li>`
        : Object.entries(p.campos || {}).map(([k, v]) => `<li>${esc(CAMPOS_CADASTRO[k] || k)}: ${p.status === 'pendente' ? `<span class="muted">${esc(atual(p, k) || 'vazio')}</span> → ` : ''}<b>${esc(v)}</b></li>`).join('');

      const pendentes = todos.filter(p => p.status === 'pendente').sort((a, b) => String(a.criado_em).localeCompare(String(b.criado_em)));
      el.querySelector('[data-n]').innerHTML = pendentes.length ? `<span class="badge warn">${pendentes.length}</span>` : '';
      pedidosBox.innerHTML = !pendentes.length ? `<div class="xs muted">Nenhum pedido pendente.</div>` : pendentes.map(p => `
        <div style="${linha}" data-linha>
          <div class="row between wrap"><div><b>${esc(nomeAluno(p.aluno_id))}</b> <span class="badge neutral">${tipo(p)}</span></div><span class="xs muted">${esc(String(p.criado_em || '').slice(0, 16).replace('T', ' '))}</span></div>
          <ul class="small" style="margin:6px 0 10px 18px">${detalhe(p)}</ul>
          <div class="row wrap" style="gap:8px"><button class="btn btn-primary btn-sm" data-aceitar="${esc(p.id)}">Aceitar</button><button class="btn btn-sm" data-recusar="${esc(p.id)}">Recusar</button></div>
        </div>`).join('');

      const resolver = async (p, aceitar, motivo = '') => {
        const fim = { status: aceitar ? 'aplicada' : 'recusada', resolvido_em: agora(), resolvido_por: quem(), motivo_recusa: motivo };
        if (p._just) {
          if (ICM.store.modo === 'supabase') return ICM.store.rpc('resolver_justificativa', { p_id: p.id, p_aceitar: aceitar, p_motivo: motivo });
          if (aceitar) {
            const a = await ICM.store.get('aulas', p.aula_id);
            if (!a || (a.presencas || {})[p.aluno_id] !== 'F') throw new Error('Não há mais falta para justificar nesta aula. Recuse o pedido.');
            await ICM.store.update('aulas', a.id, { presencas: { ...a.presencas, [p.aluno_id]: 'J' }, justificativas: { ...(a.justificativas || {}), [p.aluno_id]: 'Justificada pela família: ' + p.motivo } });
          }
          return ICM.store.update('solicitacoes_justificativa', p.id, fim);
        }
        if (aceitar) {
          const al = aluno(p.aluno_id); if (!al) throw new Error('Aluno não encontrado.');
          const patch = {};
          for (const [k, v] of Object.entries(p.campos || {})) {
            const [grupo, campo] = k.split('.');
            patch[grupo] = { ...(patch[grupo] || al[grupo] || {}), [campo]: v };
          }
          await ICM.store.update('alunos', al.id, patch);
        }
        return ICM.store.update('solicitacoes_cadastro', p.id, fim);
      };
      const executar = async (p, aceitar, motivo) => {
        try { await resolver(p, aceitar, motivo); ui().toast(aceitar ? 'Pedido aceito e aplicado.' : 'Pedido recusado.', 'ok'); await ui().linhaConcluida(`[data-aceitar="${p.id}"]`); }
        catch (e) { ui().toast(e.message, 'danger'); }
        await carregar();
        ICM.app.refreshAlerts();
      };
      pedidosBox.querySelectorAll('[data-aceitar]').forEach(b => b.addEventListener('click', async () => {
        const p = pendentes.find(x => x.id === b.dataset.aceitar);
        const ok = await ui().confirm({ title: 'Aceitar o pedido?', text: p._just ? `A falta de ${nomeAluno(p.aluno_id)} passará a contar como justificada.` : `O cadastro de ${nomeAluno(p.aluno_id)} será atualizado com o que a família pediu.`, ok: 'Aceitar' });
        if (ok) await executar(p, true);
      }));
      pedidosBox.querySelectorAll('[data-recusar]').forEach(b => b.addEventListener('click', () => {
        const p = pendentes.find(x => x.id === b.dataset.recusar);
        const m = ui().modal({ title: 'Recusar o pedido?', size: 'sm',
          body: `<p class="small muted mb-4">Nada muda no sistema. A família vê no App que o pedido foi recusado.</p><label class="field"><span>Motivo para a família (opcional)</span><textarea class="input" rows="3" maxlength="200" data-motivo></textarea></label>`,
          foot: '<button class="btn" data-close>Cancelar</button><button class="btn btn-danger solid" data-ok>Recusar</button>' });
        m.$('[data-ok]').addEventListener('click', async () => { const t = m.$('[data-motivo]').value.trim(); m.close(); await executar(p, false, t); });
      }));

      // Matrículas pedidas pelo App: a triagem (vaga, turma, documentos) é feita na Lista de espera
      const novas = ICM.auth.can('espera.gerir') ? (await ICM.api.espera.list({ status: 'aguardando' }).catch(() => [])).filter(e => e.origem === 'app') : [];
      el.querySelector('[data-matriculas]').innerHTML = !novas.length ? '' : `<div class="card mb-4"><div class="row between wrap"><div><h3>Matrículas pedidas pelo App <span class="badge warn">${novas.length}</span></h3><div class="xs muted">${esc(novas.slice(0, 5).map(e => e.nome).filter(Boolean).join(', '))}${novas.length > 5 ? '…' : ''}</div></div><a class="btn btn-sm" href="#/espera">Abrir a Lista de espera</a></div></div>`;

      const hojeIso = ICM.util.today();
      const proximos = avisos.filter(a => String(a.data) >= hojeIso).sort((a, b) => String(a.data).localeCompare(String(b.data)));
      avisosBox.innerHTML = !proximos.length ? `<div class="xs muted mt-2">Nenhum aviso para os próximos dias.</div>` : proximos.map(a => `
        <div style="${linha}"><b>${esc(nomeAluno(a.aluno_id))}</b> não vai à <b>${esc(nomeTurma(a.turma_id))}</b>
          <div class="xs muted">${esc(ICM.util.fmtDate(a.data))}${a.motivo ? ' · ' + esc(a.motivo) : ''}</div></div>`).join('');

      const feitos = todos.filter(p => p.status !== 'pendente').sort((a, b) => String(b.resolvido_em).localeCompare(String(a.resolvido_em))).slice(0, 20);
      el.querySelector('[data-hist]').innerHTML = !feitos.length ? `<div class="xs muted">Nenhum pedido respondido ainda.</div>` : feitos.map(p => `
        <div style="${linha}"><div class="row between wrap"><div><b>${esc(nomeAluno(p.aluno_id))}</b> · ${tipo(p)}</div>${p.status === 'aplicada' ? ui().badge('Aceito', 'ok') : ui().badge('Recusado', 'neutral')}</div>
          <ul class="xs" style="margin:4px 0 4px 18px">${detalhe(p)}</ul>
          <div class="xs muted">${esc(p.resolvido_em || '')}${p.resolvido_por ? ' · ' + esc(p.resolvido_por) : ''}${p.motivo_recusa ? ' · ' + esc(p.motivo_recusa) : ''}</div></div>`).join('');
    };
    await carregar();
  };

})();
