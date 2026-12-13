/* Pesquisas rápidas de satisfação: a equipe cria, a família responde pelo App; o resultado é anônimo. */
(function () {
  ICM.pages = ICM.pages || {};
  const { esc, fmtDate } = ICM.util;
  const ui = () => ICM.ui;
  const agora = () => new Date().toISOString().slice(0, 16).replace('T', ' ');

  ICM.pages.pesquisas = async function (el) {
    ICM.app.setCrumbs([['Início', '#/'], ['Pesquisas de satisfação']]);
    el.innerHTML = `<div class="page">
      <div class="page-head"><div><h1 class="page-title">Pesquisas de satisfação</h1>
        <div class="page-sub">A família responde pelo App com uma nota de 1 a 5. As respostas aparecem aqui sem o nome do aluno.</div></div></div>
      <div class="card" style="margin-bottom:16px"><div class="form-grid">
        <label class="field span-2"><span>Título</span><input class="input" maxlength="80" data-titulo placeholder="Ex.: Como foi o Recital de Natal?"></label>
        <label class="field span-2"><span>Pergunta</span><input class="input" maxlength="160" data-pergunta placeholder="Ex.: De 1 a 5, o quanto você gostou do evento?"></label>
      </div><div class="row between mt-4"><span class="xs muted">A pesquisa fica aberta até você encerrar.</span><button class="btn btn-primary" data-criar>Abrir pesquisa</button></div></div>
      <div class="card"><div data-lista></div></div></div>`;
    const lista = el.querySelector('[data-lista]');

    const desenhar = async () => {
      const pesquisas = (await ICM.store.list('pesquisas')).sort((a, b) => String(b.criado_em).localeCompare(String(a.criado_em)));
      const respostas = await ICM.store.list('respostas_pesquisa');
      if (!pesquisas.length) { lista.innerHTML = `<div class="xs muted">Nenhuma pesquisa criada ainda.</div>`; return; }
      lista.innerHTML = pesquisas.map(p => {
        const rs = respostas.filter(r => r.pesquisa_id === p.id);
        const media = rs.length ? (rs.reduce((s, r) => s + Number(r.nota || 0), 0) / rs.length) : null;
        const dist = [1, 2, 3, 4, 5].map(n => rs.filter(r => Number(r.nota) === n).length);
        const comentarios = rs.filter(r => r.comentario).sort((a, b) => String(b.criado_em).localeCompare(String(a.criado_em))).slice(0, 20);
        return `<div style="padding:14px 0;border-bottom:1px solid var(--line,#2a2f38)">
          <div class="row between wrap"><div><b>${esc(p.titulo)}</b><div class="xs muted">${esc(p.pergunta)} · criada em ${esc(fmtDate(p.criado_em))}</div></div>
            <span class="badge ${p.status === 'aberta' ? 'ok' : 'neutral'}">${p.status === 'aberta' ? 'Aberta' : 'Encerrada'}</span></div>
          <div class="row wrap" style="gap:18px;margin-top:10px">
            <div><div class="xs muted">Média</div><b style="font-size:22px">${media == null ? '—' : media.toFixed(1).replace('.', ',')}</b> <span class="xs muted">de 5</span></div>
            <div><div class="xs muted">Respostas</div><b style="font-size:22px">${rs.length}</b></div>
            <div style="flex:1;min-width:180px"><div class="xs muted">Distribuição</div>
              ${dist.map((q, k) => `<div class="row" style="gap:6px;align-items:center"><span class="xs" style="width:10px">${k + 1}</span>
                <div style="flex:1;height:8px;border-radius:4px;background:rgba(255,255,255,.08);overflow:hidden"><i style="display:block;height:100%;width:${rs.length ? Math.round(q / rs.length * 100) : 0}%;background:linear-gradient(90deg,#ffe25a,#ffc814)"></i></div>
                <span class="xs muted" style="width:22px;text-align:right">${q}</span></div>`).join('')}</div>
          </div>
          ${comentarios.length ? `<div class="xs muted" style="margin-top:10px">Comentários</div>${comentarios.map(c => `<div class="xs" style="padding:6px 10px;margin-top:4px;border-left:2px solid #ffc814">“${esc(c.comentario)}” <span class="muted">(${c.nota}/5)</span></div>`).join('')}` : ''}
          <div class="row" style="gap:8px;margin-top:10px">${p.status === 'aberta'
            ? `<button class="btn btn-sm" data-encerrar="${esc(p.id)}">Encerrar pesquisa</button>`
            : `<button class="btn btn-sm" data-reabrir="${esc(p.id)}">Reabrir</button>`}</div>
        </div>`;
      }).join('');
      lista.querySelectorAll('[data-encerrar]').forEach(b => b.addEventListener('click', async () => {
        if (!(await ui().confirm({ title: 'Encerrar pesquisa?', text: 'As famílias deixam de ver esta pesquisa no App. As respostas continuam guardadas.', ok: 'Encerrar' }))) return;
        await ICM.store.update('pesquisas', b.dataset.encerrar, { status: 'encerrada', encerrada_em: agora() });
        ui().toast('Pesquisa encerrada', 'ok'); desenhar();
      }));
      lista.querySelectorAll('[data-reabrir]').forEach(b => b.addEventListener('click', async () => {
        await ICM.store.update('pesquisas', b.dataset.reabrir, { status: 'aberta' });
        ui().toast('Pesquisa reaberta', 'ok'); desenhar();
      }));
    };

    el.querySelector('[data-criar]').addEventListener('click', async () => {
      const titulo = el.querySelector('[data-titulo]').value.trim(), pergunta = el.querySelector('[data-pergunta]').value.trim();
      if (!titulo || pergunta.length < 5) return ui().toast('Informe o título e a pergunta.', 'warn');
      const ok = await ui().confirm({ title: 'Abrir pesquisa?', text: `"${titulo}" aparece no App de todas as famílias com aluno ativo.`, ok: 'Abrir pesquisa' });
      if (!ok) return;
      await ICM.store.insert('pesquisas', { titulo, pergunta, status: 'aberta', criado_em: agora() });
      el.querySelector('[data-titulo]').value = ''; el.querySelector('[data-pergunta]').value = '';
      ui().toast('Pesquisa aberta', 'ok'); desenhar();
    });
    desenhar();
  };
})();
