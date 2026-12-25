/* Patrimônio: inventário de bens, empréstimos e devoluções */
(function () {
  ICM.pages = ICM.pages || {};
  const I = (n, s) => ICM.icon(n, s);
  const { esc, fmtDate, money, num } = ICM.util;
  const ui = () => ICM.ui;
  const toast = (m, t) => ICM.ui.toast(m, t);
  const CAT = () => ICM.C.CATEGORIAS_PAT;

  const catChip = c => { const x = CAT()[c] || CAT().outro; return `<span class="area-chip" style="--c:${x.cor}">${esc(x.nome)}</span>`; };
  const sitBadge = s => { const x = ICM.C.SITUACAO_PAT[s] || { nome: s, cls: 'neutral' }; return ui().badge(x.nome, x.cls, true); };
  const empStatus = e => e.status === 'devolvido' ? ui().badge('Devolvido', 'ok', true) : e.status === 'extraviado' ? ui().badge('Extraviado', 'danger', true) : e.atrasado ? `<span class="alert-pill danger brilho">${I('alert', 14)} Atrasado</span>` : ui().badge('Emprestado', '', true);

  // ================= Página principal =================
  ICM.pages.patrimonio = async function (el, params, query) {
    ICM.app.setCrumbs([['Início', '#/'], ['Patrimônio']]);
    const tab0 = query.get('tab') || 'inventario';
    const itens = await ICM.api.patrimonio.list();
    const ativos = await ICM.api.emprestimos.list({ status: 'ativo' });
    const atrasados = ativos.filter(e => e.atrasado);
    const valores = ICM.auth.can('patrimonio.valores');
    const totalUn = itens.filter(i => i.situacao !== 'baixado').reduce((s, i) => s + i.quantidade, 0);
    const valorTotal = itens.filter(i => i.situacao !== 'baixado').reduce((s, i) => s + i.quantidade * (i.valor_unitario || 0), 0);

    el.innerHTML = `<div class="page">
      <div class="page-head">
        <div><h1 class="page-title">Patrimônio</h1><div class="page-sub">Inventário de bens, empréstimos a alunos, colaboradores e terceiros, com termos</div></div>
        <div class="row wrap">
          ${ICM.auth.can('patrimonio.emprestar') ? `<button class="btn btn-primary" data-emprestar>${I('download', 18)} Novo empréstimo</button>` : ''}
          ${ICM.auth.can('patrimonio.editar') ? `<button class="btn" data-novo>${I('plus', 18)} Cadastrar bem</button>` : ''}
        </div>
      </div>
      <div class="grid grid-4 stagger mb-4">
        ${stat('layers', '#2563eb', itens.filter(i => i.situacao !== 'baixado').length, 'Itens cadastrados')}
        ${stat('grid', '#8b5cf6', totalUn, 'Unidades no inventário')}
        ${stat('download', '#0891b2', ativos.reduce((s, e) => s + e.quantidade, 0), `Unidades emprestadas (${ativos.length} termos)`)}
        ${valores ? stat('dollar', '#10b981', Math.round(valorTotal), 'Valor patrimonial (R$)') : stat('alert', '#ef4444', atrasados.length, 'Empréstimos atrasados')}
      </div>
      ${atrasados.length ? `<div class="card mb-4" style="box-shadow:0 0 0 2px rgba(239,68,68,.35),var(--sh-out)"><div class="card-head"><div class="card-title">${I('alert', 18)} ${atrasados.length} empréstimo(s) com devolução atrasada</div></div>
        ${atrasados.map(e => `<div class="list-item">${ICM.util.avatar(e.tomador, null, 'sm')}<div class="grow"><b>${esc(e.tomador)}</b> — ${e.quantidade}x ${esc(e.item.nome)}<div class="xs muted">${esc(e.numero)} · deveria voltar em ${esc(fmtDate(e.previsao_devolucao))} · ${esc(e.contato || '')}</div></div>${ICM.auth.can('patrimonio.emprestar') ? `<button class="btn btn-sm" data-dev="${esc(e.id)}">${I('upload', 14)} Registrar devolução</button>` : ''}</div>`).join('')}</div>` : ''}
      <div class="tabs mb-4">${[['inventario', 'Inventário', 'grid'], ['emprestimos', 'Empréstimos', 'download'], ['relatorios', 'Relatórios e termos', 'fileText']].map(([k, n, ic]) => `<button class="tab ${k === tab0 ? 'active' : ''}" data-tab="${k}">${I(ic, 16)} ${n}</button>`).join('')}</div>
      <div data-panel></div>
    </div>`;

    const panel = el.querySelector('[data-panel]');
    const R = {
      async inventario() {
        let cat = '', q = '', sit = '';
        panel.innerHTML = `<div class="card tab-panel">
          <div class="row wrap between mb-4">
            <div class="row wrap">
              <select class="select" data-cat style="width:220px"><option value="">Todas as categorias</option>${Object.entries(CAT()).map(([k, v]) => `<option value="${k}">${esc(v.nome)}</option>`).join('')}</select>
              <select class="select" data-sit style="width:180px"><option value="">Todas as situações</option>${Object.entries(ICM.C.SITUACAO_PAT).map(([k, v]) => `<option value="${k}">${esc(v.nome)}</option>`).join('')}</select>
            </div>
            <div class="input-icon" style="width:280px">${I('search', 18)}<input class="input" data-q placeholder="Nome, tombo, marca, nº de série, local"></div>
          </div><div data-l></div></div>`;
        const draw = () => {
          const l = itens.filter(i => (!cat || i.categoria === cat) && (!sit || i.situacao === sit) && (!q || [i.nome, i.tombo, i.marca, i.modelo, i.numero_serie, i.local].join(' ').toLowerCase().includes(q)));
          panel.querySelector('[data-l]').innerHTML = l.length ? `<div class="table-wrap"><table class="table"><thead><tr><th>Tombo</th><th>Bem</th><th>Categoria</th><th>Local</th><th style="text-align:center">Qtd.</th><th>Disponível</th><th>Estado</th>${valores ? '<th>Valor total</th>' : ''}<th>Situação</th></tr></thead><tbody>
            ${l.map(i => `<tr class="clickable" data-href="#/patrimonio/${esc(i.id)}"><td class="small bold" style="white-space:nowrap">${esc(i.tombo)}</td>
              <td><b>${esc(i.nome)}</b><div class="xs muted">${esc([i.marca, i.modelo].filter(Boolean).join(' · '))}</div></td>
              <td>${catChip(i.categoria)}</td><td class="small">${esc(i.local || '')}</td><td style="text-align:center"><b>${i.quantidade}</b></td>
              <td>${i.emprestavel ? `<div class="row" style="gap:6px"><div class="progress" style="width:70px"><span style="width:${i.quantidade ? i.disponivel / i.quantidade * 100 : 0}%"></span></div><span class="xs bold">${i.disponivel}/${i.quantidade}</span></div>` : '<span class="xs muted">Uso interno</span>'}</td>
              <td class="small">${esc(ICM.C.ESTADOS_PAT[i.estado] || '')}</td>
              ${valores ? `<td class="small">${esc(money(i.quantidade * (i.valor_unitario || 0)))}</td>` : ''}
              <td>${sitBadge(i.situacao)}</td></tr>`).join('')}
          </tbody></table></div><div class="xs muted mt-2">${l.length} item(ns) · ${l.reduce((s, i) => s + i.quantidade, 0)} unidade(s)</div>` : ui().empty('Nenhum bem encontrado', 'grid');
          panel.querySelectorAll('tr[data-href]').forEach(tr => tr.addEventListener('click', () => { location.hash = tr.dataset.href; }));
        };
        panel.querySelector('[data-cat]').addEventListener('change', e => { cat = e.target.value; draw(); });
        panel.querySelector('[data-sit]').addEventListener('change', e => { sit = e.target.value; draw(); });
        panel.querySelector('[data-q]').addEventListener('input', ICM.util.debounce(e => { q = e.target.value.toLowerCase(); draw(); }, 200));
        draw();
      },

      async emprestimos() {
        let st = 'ativo';
        panel.innerHTML = `<div class="card tab-panel">
          <div class="segmented mb-4" data-st>${[['ativo', 'Em aberto'], ['atrasado', 'Atrasados'], ['devolvido', 'Devolvidos'], ['extraviado', 'Extraviados'], ['', 'Todos']].map(([v, t]) => `<button data-v="${v}" class="${v === st ? 'active' : ''}">${t}</button>`).join('')}</div>
          <div data-l></div></div>`;
        const draw = async () => {
          const l = await ICM.api.emprestimos.list({ status: st });
          panel.querySelector('[data-l]').innerHTML = empTable(l);
          bindEmpTable(panel, R.emprestimos);
        };
        panel.querySelectorAll('[data-st] button').forEach(b => b.addEventListener('click', () => { panel.querySelectorAll('[data-st] button').forEach(x => x.classList.toggle('active', x === b)); st = b.dataset.v; draw(); }));
        await draw();
      },

      async relatorios() {
        const card = ICM.pages._repCard;
        panel.innerHTML = `<div class="grid grid-3 tab-panel">
          ${card('Inventário patrimonial', 'Todos os bens por categoria, com tombo, local, estado, origem (projeto/recurso), nota fiscal e valores.', 'grid', '#2563eb', 'inventario')}
          ${card('Relatório de empréstimos', 'Empréstimos do período: em aberto, atrasados, devolvidos e extraviados, por tomador e por bem.', 'download', '#0891b2', 'emprestimos')}
          ${card('Bens por projeto', 'Bens adquiridos com recursos de cada projeto — anexo para a prestação de contas.', 'folder', '#10b981', 'por_projeto')}
        </div>
        <div class="card mt-4 small muted">${I('info', 16)} O <b>Termo de Empréstimo</b> e o <b>Termo de Devolução e Recebimento</b> são gerados automaticamente ao registrar cada empréstimo e devolução, e podem ser reimpressos pela lista de empréstimos.</div>`;
        panel.querySelectorAll('[data-rep]').forEach(c => c.addEventListener('click', () => ICM.reports.openDialog('pat_' + c.dataset.rep)));
      }
    };

    ui().tabs(el.querySelector('.tabs'), k => R[k]());
    const be = el.querySelector('[data-emprestar]'); if (be) be.addEventListener('click', () => emprestarModal({}));
    const bn = el.querySelector('[data-novo]'); if (bn) bn.addEventListener('click', () => itemForm());
    el.querySelectorAll('[data-dev]').forEach(b => b.addEventListener('click', () => devolverModal(b.dataset.dev)));
    await R[tab0]();
  };

  // ================= Detalhe do bem =================
  ICM.pages.patrimonioItem = async function (el, params) {
    const i = await ICM.api.patrimonio.get(params.id);
    if (!i) { el.innerHTML = ui().empty('Bem não encontrado', 'grid'); return; }
    ICM.app.setCrumbs([['Patrimônio', '#/patrimonio'], [`${i.tombo} — ${i.nome}`]]);
    const projetos = await ICM.api.raw('projetos');
    const p = projetos.find(x => x.id === i.projeto_id);
    const emps = await ICM.api.emprestimos.list({ item_id: i.id });
    const linha = await ICM.api.patrimonio.timeline(i.id, emps);
    const c = CAT()[i.categoria] || CAT().outro;
    const valores = ICM.auth.can('patrimonio.valores');
    const edit = ICM.auth.can('patrimonio.editar');

    el.innerHTML = `<div class="page">
      <div class="card mb-4 project-card" style="--c:${c.cor};cursor:default">
        <div class="row between wrap">
          <div class="row"><div class="stat"><div class="ic" style="--c:${c.cor}">${I(c.icon, 24)}</div></div>
            <div><div class="row wrap">${catChip(i.categoria)}${sitBadge(i.situacao)}<span class="badge neutral">${esc(i.tombo)}</span>${i.emprestavel ? ui().badge('Emprestável', 'ok') : ui().badge('Uso interno', 'neutral')}</div>
              <h1 class="page-title mt-2" style="font-size:28px">${esc(i.nome)}</h1><div class="small muted">${esc([i.marca, i.modelo, i.numero_serie && 'Série ' + i.numero_serie].filter(Boolean).join(' · '))}</div></div></div>
          <div class="row wrap">
            ${i.emprestavel && i.disponivel && ICM.auth.can('patrimonio.emprestar') ? `<button class="btn btn-primary" data-emp>${I('download', 18)} Emprestar</button>` : ''}
            ${edit ? `<button class="btn" data-edit>${I('edit', 18)} Editar</button><button class="btn" data-reg>${I('history', 18)} Registrar ocorrência</button>` : ''}
          </div>
        </div>
        <div class="grid grid-4 mt-4">
          ${mini('Quantidade', i.quantidade, 'layers')}${mini('Emprestadas', i.emprestados, 'download')}${mini('Disponíveis', i.disponivel, 'check')}${mini('Estado', ICM.C.ESTADOS_PAT[i.estado] || '—', 'info')}
        </div>
      </div>
      <div class="grid grid-2">
        <div class="card"><div class="section-title">${I('info', 18)} Dados do bem</div>
          ${ui().kv([['Local', i.local], ['Projeto / origem', p ? p.nome : (ICM.C.ORIGENS_PAT[i.origem] || 'Recursos próprios / doação')], ['Fonte do recurso', p ? ICM.C.FONTES[p.fonte] : ''], ['Data de aquisição', fmtDate(i.data_aquisicao)],
            ...(valores ? (dp => [['Valor unitário', i.valor_unitario ? money(i.valor_unitario) : ''], ['Valor total (aquisição)', i.valor_unitario ? money(i.valor_unitario * i.quantidade) : ''], ['Depreciação acumulada', dp.total ? `${money(dp.depreciado)} (${dp.pct}% · vida útil ${dp.vida} anos)` : ''], ['Valor contábil hoje', dp.total ? money(dp.contabil) : ''], ['Nota fiscal', i.nota_fiscal], ['Fornecedor', i.fornecedor]])(ICM.api.depreciacao(i)) : []),
            ['Observações', i.observacoes]])}</div>
        <div class="card"><div class="row between wrap" style="gap:8px"><div class="section-title" style="margin:0">${I('history', 18)} Histórico do bem</div>
            <button class="btn btn-sm" data-hist-pr title="Imprimir ou salvar em PDF a linha do tempo completa do bem">${I('printer', 15)} Imprimir histórico</button></div>
          <div class="mt-4">${timelineHtml(linha)}</div></div>
        <div class="card span-all"><div class="section-title">${I('download', 18)} Empréstimos deste bem</div>${empTable(emps)}</div>
        ${fotosCard(i, edit)}
      </div></div>`;
    bindEmpTable(el, () => ICM.app.reload());
    const be = el.querySelector('[data-emp]'); if (be) be.addEventListener('click', () => emprestarModal({ item_id: i.id }));
    const bed = el.querySelector('[data-edit]'); if (bed) bed.addEventListener('click', () => itemForm(i));
    const br = el.querySelector('[data-reg]'); if (br) br.addEventListener('click', () => registrarModal(i));
    el.querySelector('[data-hist-pr]').addEventListener('click', () => ICM.reports.generate('pat_historico', { item_id: i.id }));
    // Foto do histórico ou da galeria: abre em tela cheia
    const fotosBem = (i.fotos || []).slice().reverse().filter(f => f.src || f.imagem);
    el.querySelectorAll('[data-foto-ver]').forEach(b => b.addEventListener('click', () => verFoto(fotosBem, fotosBem.findIndex(f => f.id === b.dataset.fotoVer), i)));
    bindFotos(el, i);
  };

  // ================= Linha do tempo do bem =================
  const TL = {
    entrada: ['#10b981', 'plus'], edicao: ['#64748b', 'edit'], emprestimo: ['#0891b2', 'download'], devolucao: ['#10b981', 'upload'],
    manutencao: ['#f59e0b', 'settings'], retorno: ['#10b981', 'check'], avaria: ['#ef4444', 'alert'], extravio: ['#ef4444', 'alert'],
    transferencia: ['#8b5cf6', 'pin'], baixa: ['#64748b', 'trash'], foto: ['#2563eb', 'eye'], foto_removida: ['#64748b', 'trash']
  };
  function timelineHtml(linha) {
    if (!linha.length) return ui().empty('Sem ocorrências registradas', 'history');
    return `<div class="timeline">${linha.slice().reverse().map(h => { const [cor, ic] = TL[h.tipo] || ['#2563eb', 'info']; return `<div class="tl-item"><div class="tl-dot" style="--c:${cor}">${I(ic, 14)}</div>
      <div class="tl-card"><div class="tl-date">${esc(fmtDate(h.data))}${h.usuario ? ' · ' + esc(h.usuario) : ''}</div><div class="tl-title">${esc(h.titulo)}</div>
      <div class="tl-desc">${esc(h.descricao || '')}</div>${h.mudancas ? `<div class="xs muted mt-2">${esc(h.mudancas)}</div>` : ''}
      ${h.foto && h.foto.src ? `<button type="button" class="pat-tl-foto" data-foto-ver="${esc(h.foto.id)}" title="Ver foto em tela cheia" aria-label="Ver foto em tela cheia"><img src="${h.foto.src}" alt=""><span>${I('eye', 16)}</span></button>` : ''}</div></div>`; }).join('')}</div>`;
  }

  // Foto em tela cheia, com setas para passar as outras fotos do bem
  function verFoto(fotos, n, i) {
    if (!fotos.length) return;
    n = Math.max(0, n);
    const v = document.createElement('div');
    v.className = 'foto-cheia'; v.setAttribute('role', 'dialog'); v.setAttribute('aria-label', 'Foto em tela cheia');
    v.innerHTML = `<button class="fc-x" data-x aria-label="Fechar">${I('x', 22)}</button>
      ${fotos.length > 1 ? `<button class="fc-nav fc-ant" data-ant aria-label="Foto anterior">${I('chevronLeft', 28)}</button><button class="fc-nav fc-prox" data-prox aria-label="Próxima foto">${I('chevronRight', 28)}</button>` : ''}
      <img alt=""><div class="fc-leg"></div>`;
    const desenhar = () => {
      const f = fotos[n];
      v.querySelector('img').src = f.src || f.imagem;
      v.querySelector('.fc-leg').innerHTML = `<b>${esc([f.unidade ? `Unidade ${f.unidade} de ${i.quantidade}` : '', f.legenda].filter(Boolean).join(' — ') || 'Foto do bem')}</b><span>${esc(fmtDate(f.data))}${f.autor ? ' · ' + esc(f.autor) : ''}${fotos.length > 1 ? ` · ${n + 1} de ${fotos.length}` : ''}</span>`;
    };
    const fechar = () => { v.remove(); document.body.style.overflow = ''; document.removeEventListener('keydown', tecla, true); };
    const ir = d => { n = (n + d + fotos.length) % fotos.length; desenhar(); };
    const tecla = e => { if (e.key === 'Escape') { e.stopPropagation(); fechar(); } else if (e.key === 'ArrowLeft') ir(-1); else if (e.key === 'ArrowRight') ir(1); };
    v.addEventListener('click', e => { if (e.target === v) fechar(); });
    v.querySelector('[data-x]').addEventListener('click', fechar);
    const a = v.querySelector('[data-ant]'); if (a) { a.addEventListener('click', () => ir(-1)); v.querySelector('[data-prox]').addEventListener('click', () => ir(1)); }
    document.addEventListener('keydown', tecla, true);
    document.body.appendChild(v); document.body.style.overflow = 'hidden';
    desenhar(); v.querySelector('[data-x]').focus();
  }

  // ================= Fotos do estado do bem (com legenda) =================
  // Grava só o campo "fotos": não regrava o bem inteiro, para não apagar valores de quem não os vê.
  function fotosCard(i, edit) {
    const fotos = i.fotos || [];
    const lote = (i.quantidade || 1) > 1;
    const rotulo = f => (f.unidade ? `Unidade ${f.unidade} de ${i.quantidade} — ` : '');
    const itens = fotos.slice().reverse().map(f => `<figure class="pat-foto">
        <button type="button" class="pat-foto-img" data-foto-ver="${esc(f.id)}" title="Ver em tela cheia" aria-label="Ver foto em tela cheia"><img src="${f.src || f.imagem || ''}" alt="${esc(rotulo(f) + (f.legenda || 'Foto do bem'))}"><span class="pat-foto-olho">${I('eye', 18)}</span></button>
        <figcaption><b>${esc(f.unidade ? 'Unidade ' + f.unidade : '')}${f.unidade && f.legenda ? ' · ' : ''}${esc(f.legenda || (f.unidade ? '' : 'Sem legenda'))}</b>
          <span class="xs muted">${esc(ICM.util.fmtDate(f.data))} · ${esc(f.autor || '')}</span></figcaption>
        <div class="row" style="gap:4px;padding:0 6px 6px"><button class="btn btn-sm btn-ghost" data-foto-ver="${esc(f.id)}">${I('eye', 15)} Ver</button>${edit ? `<button class="btn btn-sm btn-ghost" data-foto-del="${esc(f.id)}">Remover</button>` : ''}</div>
      </figure>`).join('');
    return `<div class="card span-all"><div class="section-title">${I('eye', 18)} Estado do bem (fotos)</div>
      ${itens ? `<div class="pat-fotos">${itens}</div>` : '<p class="small muted">Nenhuma foto ainda.</p>'}
      ${edit ? `<div class="card mt-4" style="box-shadow:none;border:1px dashed var(--border)">
        <div class="row wrap" style="gap:12px;align-items:flex-end">
          <label class="grow" style="min-width:220px">Foto<input type="file" accept="image/jpeg,image/png,image/webp" id="foto-arq" class="input" style="margin-top:6px"></label>
          ${lote ? `<label style="min-width:170px">Unidade<select id="foto-uni" class="input" style="margin-top:6px"><option value="">Todas / geral</option>${Array.from({ length: i.quantidade }, (_, k) => `<option value="${k + 1}">Unidade ${k + 1}</option>`).join('')}</select></label>` : ''}
          <label class="grow" style="min-width:260px">Legenda (estado, detalhes)<input id="foto-leg" class="input" maxlength="200" placeholder="Ex.: kimono com mancha na manga, cordão solto" style="margin-top:6px"></label>
          <button class="btn btn-primary" id="foto-add">${I('plus', 16)} Adicionar foto</button>
        </div></div>` : ''}
    </div>`;
  }

  function bindFotos(el, i) {
    const add = el.querySelector('#foto-add');
    if (add) add.addEventListener('click', async () => {
      const f = el.querySelector('#foto-arq').files[0];
      if (!f) return toast('Escolha uma foto primeiro.', 'warn');
      add.disabled = true;
      try {
        const src = await ICM.util.compressImage(f, 1280, .8);
        const uni = el.querySelector('#foto-uni');
        const foto = { id: ICM.util.uid('fot_'), data: ICM.util.today(), unidade: uni && uni.value ? Number(uni.value) : null, legenda: el.querySelector('#foto-leg').value.trim(), autor: ICM.auth.user().nome, src };
        const atual = (await ICM.store.get('patrimonio', i.id)) || {};
        await ICM.store.update('patrimonio', i.id, { fotos: (atual.fotos || []).concat([foto]) });
        toast('Foto guardada.', 'ok');
        ICM.app.reload();
      } catch (e) { toast(e.message, 'danger'); add.disabled = false; }
    });
    el.querySelectorAll('[data-foto-del]').forEach(b => b.addEventListener('click', async () => {
      if (!await ICM.ui.confirm({ title: 'Remover esta foto?', text: 'A foto sai do registro do bem.', ok: 'Remover', danger: true })) return;
      const atual = (await ICM.store.get('patrimonio', i.id)) || {};
      const f0 = (atual.fotos || []).find(f => f.id === b.dataset.fotoDel) || {};
      const hist = (atual.historico || []).concat([{ data: ICM.util.today(), tipo: 'foto_removida', descricao: `Foto de ${fmtDate(f0.data)} removida${f0.legenda ? ': ' + f0.legenda : ''}.`, usuario: ICM.auth.user().nome }]);
      await ICM.store.update('patrimonio', i.id, { fotos: (atual.fotos || []).filter(f => f.id !== b.dataset.fotoDel), historico: hist });
      toast('Foto removida.', 'ok');
      ICM.app.reload();
    }));
  }

  // ================= Tabela de empréstimos (reutilizada) =================
  function empTable(l) {
    if (!l.length) return ui().empty('Nenhum empréstimo', 'download');
    const pode = ICM.auth.can('patrimonio.emprestar');
    return `<div class="table-wrap"><table class="table"><thead><tr><th>Nº</th><th>Bem</th><th>Tomador</th><th>Saída</th><th>Devolução</th><th>Situação</th><th></th></tr></thead><tbody>
      ${l.map(e => `<tr><td class="small bold" style="white-space:nowrap">${esc(e.numero)}</td>
        <td><b>${e.quantidade}x ${esc(e.item.nome)}</b><div class="xs muted">${esc(e.item.tombo)}</div></td>
        <td>${e.tipo_tomador === 'aluno' ? `<a href="#/alunos/${esc(e.aluno_id)}"><b>${esc(e.tomador)}</b></a>` : `<b>${esc(e.tomador)}</b>`}<div class="xs muted">${esc(ICM.C.TIPOS_TOMADOR[e.tipo_tomador])}${e.responsavel ? ' · resp.: ' + esc(e.responsavel) : ''}</div></td>
        <td class="small">${esc(fmtDate(e.data_saida))}</td>
        <td class="small">${e.data_devolucao ? esc(fmtDate(e.data_devolucao)) : `prev. ${esc(fmtDate(e.previsao_devolucao))}`}</td>
        <td>${empStatus(e)}${e.termo_arquivo ? `<div class="xs" style="color:var(--ok)">${I('check', 12)} Termo assinado anexado</div>` : e.termo_assinado ? '' : `<div class="xs" style="color:var(--danger)">Termo não assinado</div>`}</td>
        <td style="text-align:right;white-space:nowrap">
          ${e.status === 'ativo' && pode ? `<button class="btn btn-sm" data-dev="${esc(e.id)}">${I('upload', 15)} Devolver</button>` : ''}
          ${e.tipo_tomador === 'aluno' && e.status === 'ativo' && !e.termo_assinado && ICM.auth.can('assinaturas.solicitar') ? `<button class="btn btn-sm btn-wa" data-assemp="${esc(e.id)}" title="Enviar o termo para o responsável assinar pelo celular">${ICM.waIcon ? ICM.waIcon(15) : ''} Assinar</button>` : ''}
          ${ui().maisAcoes([
            `<button class="btn btn-sm btn-ghost" data-termo="${esc(e.id)}" role="menuitem">${I('fileText', 15)} Termo de empréstimo</button>`,
            e.status !== 'ativo' && `<button class="btn btn-sm btn-ghost" data-recibo="${esc(e.id)}" role="menuitem">${I('clipboardCheck', 15)} Termo de devolução (recebimento)</button>`,
            pode && e.termo_arquivo && `<button class="btn btn-sm btn-ghost" data-ver-termo="${esc(e.id)}" role="menuitem">${I('eye', 15)} Ver termo assinado</button>`,
            pode && `<button class="btn btn-sm btn-ghost" data-anx-termo="${esc(e.id)}" role="menuitem">${I('upload', 15)} ${e.termo_arquivo ? 'Trocar termo assinado' : 'Anexar termo assinado'}</button>`
          ], `Mais opções do empréstimo ${e.numero}`)}
        </td></tr>`).join('')}
    </tbody></table></div>`;
  }
  function bindEmpTable(root, after) {
    root.querySelectorAll('[data-termo]').forEach(b => b.addEventListener('click', () => ICM.reports.generate('termo_emprestimo', { emprestimo_id: b.dataset.termo })));
    root.querySelectorAll('[data-assemp]').forEach(b => b.addEventListener('click', async () => { const emp = (await ICM.api.emprestimos.list()).find(x => x.id === b.dataset.assemp); if (emp) await ICM.pages._assinarEmprestimo(emp).catch(() => { }); }));
    root.querySelectorAll('[data-recibo]').forEach(b => b.addEventListener('click', () => ICM.reports.generate('termo_devolucao', { emprestimo_id: b.dataset.recibo })));
    root.querySelectorAll('[data-ver-termo]').forEach(b => b.addEventListener('click', async () => { const emp = await ICM.api.emprestimos.get(b.dataset.verTermo); ICM.autViagem.abrir(emp && emp.termo_arquivo); }));
    root.querySelectorAll('[data-anx-termo]').forEach(b => b.addEventListener('click', () => {
      const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'application/pdf,image/jpeg,image/png,image/webp';
      inp.addEventListener('change', () => { const f = inp.files[0]; if (!f) return; ui().run(() => ICM.api.emprestimos.anexarTermo(b.dataset.anxTermo, f), 'Termo assinado anexado').then(() => after ? after() : ICM.app.reload()).catch(() => { }); });
      inp.click();
    }));
    root.querySelectorAll('[data-dev]').forEach(b => b.addEventListener('click', () => devolverModal(b.dataset.dev, after)));
  }

  // ================= Modais =================
  async function itemForm(i = {}) {
    const F = o => ui().field(o);
    const projetos = await ICM.api.projetos.list();
    const m = ui().modal({
      title: i.id ? `Editar ${i.tombo}` : 'Cadastrar bem', size: 'wide',
      body: `<form class="grid grid-3">
        ${F({ name: 'nome', label: 'Nome do bem', value: i.nome, required: true, cls: 'span-2', placeholder: 'Ex.: Violino 4/4, Ar-condicionado 12.000 BTUs' })}
        ${F({ name: 'categoria', label: 'Categoria', type: 'select', value: i.categoria, options: Object.entries(CAT()).map(([k, v]) => [k, v.nome]) , lista: 'CATEGORIAS_PAT' })}
        ${F({ name: 'quantidade', label: 'Quantidade', type: 'number', value: i.quantidade || 1, attrs: 'min="1"', hint: 'Itens iguais podem ser cadastrados em lote (ex.: 10 kimonos).' })}
        ${F({ name: 'marca', label: 'Marca', value: i.marca })}
        ${F({ name: 'modelo', label: 'Modelo', value: i.modelo })}
        ${F({ name: 'numero_serie', label: 'Nº de série', value: i.numero_serie })}
        ${F({ name: 'local', label: 'Localização', value: i.local, placeholder: 'Sala, almoxarifado…' })}
        ${F({ name: 'estado', label: 'Estado de conservação', type: 'select', value: i.estado || 'bom', options: Object.entries(ICM.C.ESTADOS_PAT) })}
        ${F({ name: 'projeto_id', label: 'Adquirido com recurso do projeto', type: 'select', value: i.projeto_id || (i.origem ? 'origem:' + i.origem : ''), options: [['', 'Recursos próprios / doação'], ...projetos.map(p => [p.id, p.nome]), ...Object.entries(ICM.C.ORIGENS_PAT).map(([k, v]) => ['origem:' + k, v])], lista: 'ORIGENS_PAT' })}
        ${F({ name: 'data_aquisicao', label: 'Data de aquisição', type: 'date', value: i.data_aquisicao })}
        ${F({ name: 'valor_unitario', label: 'Valor unitário (R$)', type: 'money', value: i.valor_unitario, attrs: 'min="0" step="0.01"' })}
        ${F({ name: 'nota_fiscal', label: 'Nota fiscal', value: i.nota_fiscal })}
        ${F({ name: 'fornecedor', label: 'Fornecedor / doador', value: i.fornecedor, cls: 'span-2' })}
        ${F({ name: 'emprestavel', label: 'Pode ser emprestado (alunos/terceiros)', type: 'toggle', value: i.emprestavel })}
        ${F({ name: 'observacoes', label: 'Observações', type: 'textarea', value: i.observacoes, cls: 'span-all', rows: 2 })}
      </form>`,
      foot: `<button class="btn" data-close>Cancelar</button><button class="btn btn-primary" data-ok>${I('check', 18)} Salvar</button>`
    });
    m.$('[data-ok]').addEventListener('click', e => ui().busy(e.currentTarget, async () => {
      const d = ICM.util.formData(m.$('form'));
      // Origem que não é projeto (doação, recursos próprios, outras criadas no +)
      if (String(d.projeto_id || '').startsWith('origem:')) { d.origem = d.projeto_id.slice(7); d.projeto_id = ''; } else d.origem = '';
      const r = await ui().run(() => ICM.api.patrimonio.save(i.id ? { ...i, ...d } : d), i.id ? 'Bem atualizado' : 'Bem cadastrado no inventário');
      m.close(); location.hash = `#/patrimonio/${r.id}`; ICM.app.reload();
    }).catch(() => { }));
  }

  function registrarModal(i) {
    const F = o => ui().field(o);
    const m = ui().modal({
      title: `Registrar ocorrência — ${i.tombo}`, size: 'sm',
      body: `<form class="col">
        ${F({ name: 'tipo', label: 'Tipo', type: 'select', options: Object.entries(ICM.C.TIPOS_OCORRENCIA_PAT), lista: 'TIPOS_OCORRENCIA_PAT' })}
        ${F({ name: 'data', label: 'Data', type: 'date', value: ICM.util.today() })}
        ${F({ name: 'estado', label: 'Estado após ocorrência', type: 'select', value: i.estado, options: Object.entries(ICM.C.ESTADOS_PAT) })}
        ${F({ name: 'local', label: 'Novo local (se mudou)', value: '' })}
        ${F({ name: 'descricao', label: 'Descrição', type: 'textarea', rows: 3, required: true, placeholder: 'O que aconteceu, quem autorizou, nº de B.O. ou orçamento…' })}
      </form>`,
      foot: `<button class="btn" data-close>Cancelar</button><button class="btn btn-primary" data-ok>${I('check', 18)} Registrar</button>`
    });
    m.$('[data-ok]').addEventListener('click', e => ui().busy(e.currentTarget, async () => {
      const d = ICM.util.formData(m.$('form'));
      const situacao = { manutencao: 'manutencao', retorno: 'ativo', baixa: 'baixado' }[d.tipo];
      if (d.tipo === 'baixa' && !(await ui().confirm({ title: 'Confirmar baixa', text: 'A baixa retira o bem do inventário ativo (fica no histórico). Confirmar?', ok: 'Dar baixa', danger: true }))) return;
      await ui().run(() => ICM.api.patrimonio.registrar(i.id, { ...d, situacao }), 'Ocorrência registrada');
      m.close(); ICM.app.reload();
    }).catch(() => { }));
  }

  async function emprestarModal(preset) {
    const F = o => ui().field(o);
    const itens = (await ICM.api.patrimonio.list()).filter(i => i.emprestavel && i.disponivel > 0);
    const alunos = await ICM.api.alunos.list({ status: 'ativo' });
    const users = (await ICM.api.usuarios.list()).filter(u => u.ativo);
    const hoje = ICM.util.today();
    const m = ui().modal({
      title: 'Novo empréstimo', size: 'wide',
      body: `<form class="grid grid-3">
        <div class="span-all section-title">${I('grid', 18)} Bem emprestado</div>
        ${F({ name: 'item_id', label: 'Bem', type: 'select', value: preset.item_id, options: [['', 'Selecione…'], ...itens.map(i => [i.id, `${i.tombo} — ${i.nome} (${i.disponivel} disponível)`])], cls: 'span-2' })}
        ${F({ name: 'quantidade', label: 'Quantidade', type: 'number', value: 1, attrs: 'min="1"' })}
        ${F({ name: 'estado_saida', label: 'Estado na saída', type: 'select', value: 'bom', options: Object.entries(ICM.C.ESTADOS_PAT).filter(([k]) => k !== 'inservivel') })}
        ${F({ name: 'data_saida', label: 'Data de saída', type: 'date', value: hoje })}
        ${F({ name: 'previsao_devolucao', label: 'Devolução prevista', type: 'date', value: ICM.util.addDays(hoje, 30), required: true })}
        ${F({ name: 'finalidade', label: 'Finalidade', value: preset.finalidade || '', cls: 'span-all', placeholder: 'Ex.: estudo em casa, evento da associação, treino…' })}
        <div class="span-all section-title mt-4">${I('user', 18)} Quem está levando</div>
        <div class="span-all segmented" data-tipo>${Object.entries(ICM.C.TIPOS_TOMADOR).map(([k, v], n) => `<button type="button" data-v="${k}" class="${n === 0 ? 'active' : ''}">${esc(v)}</button>`).join('')}</div>
        <div class="span-all" data-t="aluno">
          ${F({ name: 'aluno_id', label: 'Aluno(a)', type: 'select', options: [['', 'Selecione…'], ...alunos.map(a => [a.id, `${a.nome} — ${a.matricula}`])] })}
          <div class="xs muted mt-2" data-resp></div>
        </div>
        <div class="span-all" data-t="colaborador" hidden>${F({ name: 'colaborador_id', label: 'Colaborador(a)', type: 'select', options: [['', 'Selecione…'], ...users.map(u => [u.id, u.nome])] })}</div>
        <div class="span-all grid grid-3" data-t="terceiro" hidden>
          ${F({ name: 'terceiro.nome', label: 'Nome / instituição', cls: 'span-2' })}
          ${F({ name: 'terceiro.documento', label: 'CPF / CNPJ', placeholder: 'Obrigatório' })}
          ${F({ name: 'terceiro.responsavel', label: 'Responsável (se instituição)' })}
          ${F({ name: 'terceiro.telefone', label: 'Telefone' })}
          ${F({ name: 'terceiro.endereco', label: 'Endereço' })}
        </div>
        ${F({ name: 'termo_assinado', label: 'Termo já assinado na hora (senão, anexe a cópia assinada depois, na lista)', type: 'toggle', value: false, cls: 'span-all' })}
      </form>`,
      foot: `<button class="btn" data-close>Cancelar</button><button class="btn btn-primary" data-ok>${I('fileText', 18)} Registrar e gerar termo</button>`
    });
    let tipo = 'aluno';
    m.$$('[data-tipo] button').forEach(b => b.addEventListener('click', () => {
      tipo = b.dataset.v; m.$$('[data-tipo] button').forEach(x => x.classList.toggle('active', x === b));
      m.$$('[data-t]').forEach(s => { s.hidden = s.dataset.t !== tipo; });
    }));
    const selA = m.$('[name=aluno_id]');
    selA.addEventListener('change', () => {
      const a = alunos.find(x => x.id === selA.value);
      m.$('[data-resp]').textContent = a && a.responsavel ? `Responsável que assina o termo: ${a.responsavel.nome} (${a.responsavel.parentesco}) · ${a.responsavel.telefone}` : '';
    });
    if (preset.aluno_id) { selA.value = preset.aluno_id; selA.dispatchEvent(new Event('change')); }
    m.$('[data-ok]').addEventListener('click', e => ui().busy(e.currentTarget, async () => {
      const d = ICM.util.formData(m.$('form'));
      d.tipo_tomador = tipo;
      const r = await ui().run(() => ICM.api.emprestimos.emprestar(d), 'Empréstimo registrado');
      m.close();
      await ICM.reports.generate('termo_emprestimo', { emprestimo_id: r.id });
      ICM.app.reload();
    }).catch(() => { }));
  }

  async function devolverModal(empId, after) {
    const F = o => ui().field(o);
    const e = await ICM.api.emprestimos.get(empId);
    const m = ui().modal({
      title: `Devolução — ${e.numero}`, size: 'sm',
      body: `<form class="col">
        <div class="card flat"><b>${e.quantidade}x ${esc(e.item.nome)}</b><div class="xs muted">${esc(e.item.tombo)} · com ${esc(e.tomador)} desde ${esc(fmtDate(e.data_saida))} · saiu em estado ${esc((ICM.C.ESTADOS_PAT[e.estado_saida] || '').toLowerCase())}</div></div>
        ${F({ name: 'data_devolucao', label: 'Data da devolução', type: 'date', value: ICM.util.today() })}
        ${F({ name: 'estado_devolucao', label: 'Estado na devolução', type: 'select', value: e.estado_saida, options: [...Object.entries(ICM.C.ESTADOS_PAT), ['extraviado', 'Não devolvido / extraviado']] })}
        ${F({ name: 'obs_devolucao', label: 'Observações da conferência', type: 'textarea', rows: 3, placeholder: 'Acessórios conferidos, avarias, acordos de reposição…' })}
      </form>`,
      foot: `<button class="btn" data-close>Cancelar</button><button class="btn btn-primary" data-ok>${I('clipboardCheck', 18)} Confirmar e gerar recebimento</button>`
    });
    m.$('[data-ok]').addEventListener('click', ev => ui().busy(ev.currentTarget, async () => {
      const d = ICM.util.formData(m.$('form'));
      if (d.estado_devolucao === 'extraviado' && !(await ui().confirm({ title: 'Registrar extravio', text: 'As unidades não devolvidas serão descontadas do inventário e o fato ficará no histórico do bem. Confirmar?', ok: 'Registrar extravio', danger: true }))) return;
      await ui().run(() => ICM.api.emprestimos.devolver(empId, d), 'Devolução registrada');
      m.close();
      await ui().linhaConcluida(`[data-dev="${empId}"]`);
      await ICM.reports.generate('termo_devolucao', { emprestimo_id: empId });
      after ? after() : ICM.app.reload();
    }).catch(() => { }));
  }

  function stat(icon, color, val, label) { return `<div class="card stat hoverable"><div class="ic" style="--c:${color}">${I(icon, 22)}</div><div class="val" data-count="${val}">0</div><div class="lbl">${esc(label)}</div></div>`; }
  function mini(l, v, ic) { return `<div class="card flat stat" style="padding:16px"><div class="row">${I(ic, 18)}<span class="lbl">${esc(l)}</span></div><div class="val" style="font-size:26px">${esc(v)}</div></div>`; }

  ICM.pages._empTable = empTable;
  ICM.pages._bindEmpTable = bindEmpTable;
  ICM.pages._emprestarModal = emprestarModal;
  void num;
})();
