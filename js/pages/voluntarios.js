/* Voluntários: cadastro, termo de adesão (Lei 9.608/98), horas doadas e certificado */
(function () {
  ICM.pages = ICM.pages || {};
  const I = (n, s) => ICM.icon(n, s);
  const { esc, fmtDate, num } = ICM.util;
  const ui = () => ICM.ui;

  ICM.pages.voluntarios = async function (el, params, query) {
    ICM.app.setCrumbs([['Início', '#/'], ['Voluntários']]);
    const projetos = await ICM.api.projetos.list();
    const filtro = (query && query.get('projeto')) || '';
    const list = (await ICM.api.voluntarios.list()).filter(v => !filtro || (v.projeto_ids || []).includes(filtro));
    const edit = ICM.auth.can('voluntarios.gerir');
    const ano = ICM.util.today().slice(0, 4);
    const candidatos = list.filter(v => v.status === 'candidato');
    const pendHoras = list.flatMap(v => (v.horas || []).filter(h => h.status === 'pendente').map(h => ({ v, h })));
    const escalas = (await ICM.api.escalas.list()).filter(e => e.data >= ICM.util.today());
    const nomeV = id => (list.find(x => x.id === id) || {}).nome || '?';
    const horasAno = list.reduce((s, v) => s + (v.horas || []).filter(h => h.data.startsWith(ano) && h.status !== 'pendente').reduce((q, h) => q + Number(h.horas), 0), 0);
    el.innerHTML = `<div class="page">
      <div class="page-head"><div><h1 class="page-title">Voluntários</h1><div class="page-sub">Cadastro, termo de adesão, horas doadas e certificado — horas valem como contrapartida em editais</div></div>
        <div class="row wrap"><button class="btn" data-portal title="Link para inscrição e para o voluntário ver a escala, lançar horas e baixar o certificado">${I('heart', 18)} Portal do voluntário</button>${ICM.auth.can('certificados.emitir') ? `<button class="btn" data-certano title="Emite o certificado do ano para quem tem horas aprovadas e ainda não recebeu">${I('award', 18)} Certificados de ${ano}</button>` : ''}<button class="btn" data-rel>${I('fileText', 18)} Relatório de horas</button>${edit ? `<button class="btn btn-primary" data-novo>${I('userPlus', 18)} Novo voluntário</button>` : ''}</div></div>
      <div class="grid grid-4 stagger mb-4">
        ${stat('users', '#10b981', list.filter(v => v.status === 'ativo').length, 'Voluntários ativos')}
        ${stat('clock', '#2563eb', Math.round(horasAno), `Horas doadas em ${ano}`)}
        ${stat('dollar', '#8b5cf6', Math.round(horasAno * 25), 'Contrapartida estimada (R$ 25/h)')}
        ${stat('alert', '#f59e0b', list.filter(v => v.status === 'ativo' && !v.termo_assinado).length, 'Termos pendentes')}
      </div>
      ${edit && (candidatos.length || pendHoras.length) ? `<div class="grid grid-2 mb-4">
        ${candidatos.length ? `<div class="card"><div class="section-title">${I('userPlus', 18)} Inscrições pelo portal <span class="badge warn">${candidatos.length}</span></div>${candidatos.map(v => `<div class="list-item" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><div class="grow"><b>${esc(v.nome)}</b><div class="xs muted">${esc([v.area, v.disponibilidade, v.telefone].filter(Boolean).join(' · '))}</div>${v.motivacao ? `<div class="xs">“${esc(v.motivacao)}”</div>` : ''}</div><button class="btn btn-sm btn-primary" data-aprovar="${esc(v.id)}">${I('check', 14)} Aprovar e enviar código</button><button class="btn btn-sm" data-recusar="${esc(v.id)}">Recusar</button></div>`).join('')}</div>` : ''}
        ${pendHoras.length ? `<div class="card"><div class="section-title">${I('clock', 18)} Horas lançadas pelo portal <span class="badge warn">${pendHoras.length}</span></div>${pendHoras.map(({ v, h }) => `<div class="list-item" style="display:flex;gap:8px;align-items:center"><div class="grow"><b>${esc(v.nome)}</b> · ${num(h.horas, 1)}h em ${esc(fmtDate(h.data))}<div class="xs muted">${esc(h.atividade || '')}</div></div><button class="btn btn-sm btn-primary" data-okh="${esc(v.id)}|${esc(h.id)}">${I('check', 14)} Aprovar</button><button class="btn btn-sm" data-noh="${esc(v.id)}|${esc(h.id)}" aria-label="Recusar">${I('x', 14)}</button></div>`).join('')}</div>` : ''}
      </div>` : ''}
      <div class="card mb-4"><div class="section-title" style="justify-content:space-between">${I('calendar', 18)} Escala de voluntariado ${edit ? `<button class="btn btn-sm btn-primary" data-turno style="margin-left:auto">${I('plus', 14)} Novo turno</button>` : ''}</div>
        ${escalas.length ? `<div class="table-wrap"><table class="table"><thead><tr><th>Quando</th><th>Atividade</th><th>Vagas</th><th>Quem vai</th><th></th></tr></thead><tbody>${escalas.map(e => `<tr><td class="small"><b>${esc(fmtDate(e.data))}</b> ${esc(e.inicio)}${e.fim ? '–' + esc(e.fim) : ''}</td><td class="small">${esc(e.atividade)}${e.local ? `<div class="xs muted">${esc(e.local)}</div>` : ''}</td><td>${(e.inscritos || []).length}/${e.vagas} ${(e.inscritos || []).length >= e.vagas ? ui().badge('Completo', 'ok') : ''}</td><td class="small">${(e.inscritos || []).map(nomeV).map(esc).join(', ') || '<span class="muted">ninguém ainda</span>'}</td><td>${edit ? `<button class="btn btn-icon btn-sm btn-ghost" data-rmturno="${esc(e.id)}" aria-label="Excluir turno">${I('trash', 14)}</button>` : ''}</td></tr>`).join('')}</tbody></table></div>`
          : `<div class="small muted">Nenhum turno aberto. Crie turnos (ex.: “Festa junina — montagem, sáb 8h, 4 vagas”) e os voluntários se inscrevem pelo portal.</div>`}
      </div>
      <div class="row wrap mb-4"><span class="label">Projeto</span><select class="select" data-filtro style="width:auto;min-width:240px"><option value="">Todos os projetos</option>${projetos.map(p => `<option value="${esc(p.id)}" ${p.id === filtro ? 'selected' : ''}>${esc(p.nome)}</option>`).join('')}</select>${filtro ? `<span class="small muted">${list.length} voluntário(s) neste projeto</span>` : ''}</div>
      <div class="card"><div class="table-wrap"><table class="table"><thead><tr><th>Voluntário(a)</th><th>Projetos</th><th>Área</th><th>Disponibilidade</th><th>Desde</th><th>Horas</th><th>Termo</th><th>Situação</th></tr></thead><tbody>
        ${list.map(v => `<tr class="clickable" data-href="#/voluntarios/${esc(v.id)}"><td><div class="row">${ICM.util.avatar(v.nome, null, 'sm')}<div><b>${esc(v.nome)}</b><div class="xs muted">${esc(v.profissao || '')}</div></div></div></td><td>${tagsProjetos(v, projetos) || '<span class="xs muted">—</span>'}</td><td class="small">${esc(v.area || '')}</td><td class="small">${esc(v.disponibilidade || '')}</td><td class="small">${esc(fmtDate(v.inicio))}</td><td><b>${num(v.total_horas, 1)}h</b></td><td>${v.termo_assinado ? ui().badge('Assinado', 'ok') : ui().badge('Pendente', 'danger')}</td><td>${v.status === 'ativo' ? ui().badge('Ativo', 'ok', true) : v.status === 'candidato' ? ui().badge('Inscrição', 'warn', true) : ui().badge('Inativo', 'neutral', true)}</td></tr>`).join('')}
      </tbody></table></div></div></div>`;
    el.querySelector('[data-filtro]').addEventListener('change', e => { location.hash = e.target.value ? `#/voluntarios?projeto=${e.target.value}` : '#/voluntarios'; });
    el.querySelectorAll('tr[data-href]').forEach(tr => tr.addEventListener('click', () => { location.hash = tr.dataset.href; }));
    el.querySelector('[data-rel]').addEventListener('click', () => ICM.reports.openDialog('voluntarios_horas'));
    const nb = el.querySelector('[data-novo]'); if (nb) nb.addEventListener('click', () => form());
    const on = (s, fn) => el.querySelectorAll(s).forEach(b => b.addEventListener('click', fn));
    on('[data-portal]', () => {
      const link = ICM.api.voluntariado.link();
      const m = ui().modal({ title: 'Portal do voluntário', size: 'sm', body: `<p class="small">Divulgue este link para novas inscrições (redes sociais, grupos) e envie para os voluntários: com o código de acesso, eles escolhem turnos da escala, lançam horas e baixam o certificado.</p><input class="input" readonly value="${esc(link)}" data-link>`, foot: `<button class="btn" data-close>Fechar</button><button class="btn btn-primary" data-copiar>${I('check', 16)} Copiar link</button>` });
      m.$('[data-copiar]').addEventListener('click', async () => { try { await navigator.clipboard.writeText(link); ui().toast('Link copiado', 'ok'); } catch (er) { m.$('[data-link]').select(); } });
    });
    on('[data-certano]', e => ui().busy(e.currentTarget, async () => {
      const cs = await ui().run(() => ICM.api.voluntarios.certificadosDoAno(ano));
      if (!cs.length) return ui().toast(`Todos os voluntários com horas em ${ano} já têm certificado.`, 'info');
      ui().toast(`${cs.length} certificado(s) emitido(s). Eles aparecem no portal de cada voluntário.`, 'ok', 6000);
      ICM.reports.certificados(cs); ICM.app.reload();
    }).catch(() => { }));
    on('[data-aprovar]', e => ui().busy(e.currentTarget, async () => {
      const v = await ui().run(() => ICM.api.voluntarios.aprovar(e.currentTarget.dataset.aprovar), 'Inscrição aprovada');
      await enviarCodigo(v, v.codigo); ICM.app.reload();
    }).catch(() => { }));
    on('[data-recusar]', async e => {
      const id = e.currentTarget.dataset.recusar;
      if (await ui().confirm({ title: 'Recusar inscrição', text: 'A inscrição fica marcada como inativa.', ok: 'Recusar', danger: true })) { await ui().run(() => ICM.api.voluntarios.save({ id, nome: (candidatos.find(x => x.id === id) || {}).nome, status: 'inativo' })); ICM.app.reload(); }
    });
    on('[data-okh]', async e => { const [vid, hid] = e.currentTarget.dataset.okh.split('|'); await ui().run(() => ICM.api.voluntarios.aprovarHoras(vid, hid, true), 'Horas aprovadas'); ICM.app.reload(); });
    on('[data-noh]', async e => { const [vid, hid] = e.currentTarget.dataset.noh.split('|'); await ui().run(() => ICM.api.voluntarios.aprovarHoras(vid, hid, false), 'Lançamento recusado'); ICM.app.reload(); });
    on('[data-rmturno]', async e => { if (await ui().confirm({ title: 'Excluir turno', text: 'Os voluntários inscritos deixam de ver este turno.', ok: 'Excluir', danger: true })) { await ui().run(() => ICM.api.escalas.remove(e.currentTarget.dataset.rmturno)); ICM.app.reload(); } });
    on('[data-turno]', () => {
      const m = ui().modal({
        title: 'Novo turno de voluntariado', size: 'sm',
        body: `<form class="col">${ui().field({ name: 'atividade', label: 'Atividade', required: true, placeholder: 'Ex.: Festa junina — montagem' })}<div class="grid grid-3">${ui().field({ name: 'data', label: 'Data', type: 'date', value: ICM.util.today() })}${ui().field({ name: 'inicio', label: 'Início', type: 'time', value: '08:00' })}${ui().field({ name: 'fim', label: 'Fim', type: 'time', value: '12:00' })}</div><div class="grid grid-2">${ui().field({ name: 'vagas', label: 'Vagas', type: 'number', value: 3 })}${ui().field({ name: 'local', label: 'Local' })}</div></form>`,
        foot: `<button class="btn" data-close>Cancelar</button><button class="btn btn-primary" data-ok>${I('check', 16)} Criar turno</button>`
      });
      m.$('[data-ok]').addEventListener('click', e => ui().busy(e.currentTarget, async () => { await ui().run(() => ICM.api.escalas.save(ICM.util.formData(m.$('form'))), 'Turno criado'); m.close(); ICM.app.reload(); }).catch(() => { }));
    });
  };

  // Código do portal pelo WhatsApp (o voluntário entra com celular/e-mail + código)
  async function enviarCodigo(v, codigo) {
    const texto = `Olá, ${String(v.nome).split(' ')[0]}! Sua inscrição como voluntário(a) do ${ICM.C.ORG.nome} foi aprovada. 💙
No Portal do Voluntário você escolhe turnos, lança suas horas e baixa seu certificado:
${ICM.api.voluntariado.link()}
Entre com seu celular e o código *${codigo}*.`;
    if (v.telefone && ICM.wa) return ICM.wa.abrir({ tipo: 'voluntario', aluno_id: '', aluno: '', responsavel: v.nome, telefone: v.telefone, texto, key: `vol-codigo:${v.id}:${codigo}` });
    const m = ui().modal({ title: 'Código do portal', size: 'sm', body: `<p class="small">Envie para ${esc(v.nome)}:</p><textarea class="input" rows="6" readonly>${esc(texto)}</textarea>`, foot: `<button class="btn" data-close>Fechar</button>` });
    return m;
  }

  ICM.pages.voluntario = async function (el, params) {
    const v = await ICM.api.voluntarios.get(params.id);
    if (!v) { el.innerHTML = ui().empty('Voluntário não encontrado'); return; }
    ICM.app.setCrumbs([['Voluntários', '#/voluntarios'], [v.nome]]);
    const projetos = await ICM.api.raw('projetos');
    const edit = ICM.auth.can('voluntarios.gerir');
    const certs = (await ICM.api.certificados.list()).filter(c => c.destinatario_tipo === 'voluntario' && c.destinatario_id === v.id);
    // Assinatura digital do termo de adesão (pedido pelo WhatsApp)
    let assin = []; try { assin = await ICM.api.assinaturas.doVoluntario(v.id); } catch (e) { /* sem permissão */ }
    const pend = assin.find(x => x.status === 'pendente'), assinado = assin.find(x => x.status === 'assinado');
    el.innerHTML = `<div class="page">
      <div class="card mb-4"><div class="profile-hero">${ICM.util.avatar(v.nome, null, 'lg')}
        <div class="grow"><h1 class="page-title" style="font-size:28px">${esc(v.nome)}</h1><div class="meta mt-2"><span>${I('award', 15)} ${esc(v.area || '')}</span><span>${I('clock', 15)} ${num(v.total_horas, 1)} horas doadas</span><span>${I('calendar', 15)} desde ${esc(fmtDate(v.inicio))}</span></div>
          ${(v.projeto_ids || []).length ? `<div class="row wrap mt-2" style="gap:6px">${tagsProjetos(v, projetos)}</div>` : ''}
          <div class="row wrap mt-2">${v.termo_assinado ? ui().badge(`Termo de adesão assinado${v.termo_assinado_em ? ' em ' + fmtDate(v.termo_assinado_em) : ''}`, 'ok', true) : pend ? ui().badge(`Aguardando assinatura (enviado em ${fmtDate(pend.solicitado_em)})`, 'warn', true) : ui().badge('Termo de adesão pendente', 'danger', true)}${v.status === 'ativo' ? ui().badge('Ativo', 'ok') : ui().badge('Inativo', 'neutral')}</div></div>
        <div class="row wrap">${edit && !v.termo_assinado ? `<button class="btn btn-wa" data-assinar title="Envia o link para o voluntário assinar o termo pelo celular">${ICM.waIcon ? ICM.waIcon(18) : ''} ${pend ? 'Reenviar termo para assinar' : 'Enviar termo para assinar'}</button>` : ''}${assinado ? `<button class="btn" data-comprov="${esc(assinado.id)}">${I('shield', 18)} Comprovante da assinatura</button>` : ''}<button class="btn" data-termo>${I('fileText', 18)} Termo de adesão</button>${edit ? `<button class="btn" data-anx-termo>${I('upload', 18)} ${v.termo_arquivo ? 'Trocar termo assinado' : 'Anexar termo assinado'}</button>` : ''}${v.termo_arquivo ? `<button class="btn" data-ver-termo>${I('eye', 18)} Ver termo assinado</button>` : ''}${ICM.auth.can('certificados.emitir') ? `<button class="btn" data-cert>${I('award', 18)} Emitir certificado</button>` : ''}${edit && v.status === 'ativo' ? `<button class="btn" data-codigo title="Gera um código novo e envia pelo WhatsApp">${I('key', 18)} ${v.acesso_portal ? 'Reenviar código do portal' : 'Acesso ao portal'}</button>` : ''}${edit ? `<button class="btn" data-edit>${I('edit', 18)} Editar</button><button class="btn btn-primary" data-horas>${I('plus', 18)} Lançar horas</button>` : ''}</div></div></div>
      <div class="grid grid-2">
        <div class="card"><div class="section-title">${I('user', 18)} Cadastro</div>${ui().kv([['CPF', v.cpf ? ICM.util.maskCPF(v.cpf) : ''], ['Nascimento', fmtDate(v.nascimento)], ['Telefone', v.telefone], ['E-mail', v.email], ['Profissão', v.profissao], ['Disponibilidade', v.disponibilidade], ['Endereço', v.endereco], ['Término previsto', v.fim ? fmtDate(v.fim) : '']])}
          ${certs.length ? `<hr class="divider"><div class="section-title">${I('award', 18)} Certificados emitidos</div>${certs.map(c => `<div class="list-item"><b class="grow">${esc(c.titulo)}</b><span class="xs muted">${esc(c.codigo)}</span><button class="btn btn-sm" data-imp="${esc(c.id)}">${I('printer', 14)}</button></div>`).join('')}` : ''}</div>
        <div class="card"><div class="section-title">${I('clock', 18)} Horas doadas</div>
          ${(v.horas || []).length ? `<div class="table-wrap" style="max-height:440px;overflow:auto"><table class="table"><thead><tr><th>Data</th><th>Atividade</th><th>Projeto</th><th>Horas</th><th></th></tr></thead><tbody>${[...v.horas].sort((a, b) => b.data.localeCompare(a.data)).map(h => `<tr><td class="small">${esc(fmtDate(h.data))}</td><td class="small">${esc(h.atividade)}</td><td class="small">${esc((projetos.find(p => p.id === h.projeto_id) || {}).nome || 'Institucional')}</td><td><b>${num(h.horas, 1)}</b>${h.status === 'pendente' ? ` ${ui().badge('a aprovar', 'warn')}` : ''}</td><td>${edit ? `<button class="btn btn-icon btn-sm btn-ghost" data-rmh="${esc(h.id)}" aria-label="Remover">${I('trash', 14)}</button>` : ''}</td></tr>`).join('')}</tbody></table></div>` : ui().empty('Nenhuma hora lançada', 'clock')}</div>
      </div></div>`;
    const on = (s, fn) => { const b = el.querySelector(s); if (b) b.addEventListener('click', fn); };
    on('[data-termo]', () => ICM.reports.generate('voluntario_termo', { voluntario_id: v.id }));
    on('[data-ver-termo]', () => ICM.autViagem.abrir(v.termo_arquivo));
    on('[data-anx-termo]', () => {
      const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'application/pdf,image/jpeg,image/png,image/webp';
      inp.addEventListener('change', () => { const f = inp.files[0]; if (!f) return; ui().run(() => ICM.api.voluntarios.anexarTermo(v.id, f), 'Termo assinado anexado').then(() => ICM.app.reload()).catch(() => { }); });
      inp.click();
    });
    on('[data-comprov]', e => ICM.reports.generate('assinatura_comprovante', { id: e.currentTarget.dataset.comprov }));
    on('[data-assinar]', e => ui().busy(e.currentTarget, async () => {
      const x = await ui().run(() => ICM.api.assinaturas.solicitarVoluntario(v.id));
      const link = ICM.api.assinaturas.linkAssinar(x.token);
      const texto = `Olá, ${String(v.nome).split(' ')[0]}! Obrigado por fazer parte do voluntariado do ${ICM.C.ORG.nome}. 💙
Para formalizar, leia e assine o *Termo de Adesão ao Serviço Voluntário* pelo link abaixo (leva 2 minutos, pelo celular):
${link}`;
      if (v.telefone && ICM.wa) await ICM.wa.abrir({ tipo: 'assinatura', aluno_id: '', aluno: '', responsavel: v.nome, telefone: v.telefone, texto, key: `assin-vol:${v.id}:${x.id}` });
      else {
        const m = ui().modal({ title: 'Link do termo para assinar', size: 'sm', body: `<p class="small">${v.telefone ? '' : 'Este voluntário não tem telefone cadastrado. '}Envie este link para ${esc(v.nome)} assinar pelo celular:</p><input class="input" readonly value="${esc(link)}" data-link>`, foot: `<button class="btn" data-close>Fechar</button><button class="btn btn-primary" data-copiar>${I('check', 16)} Copiar link</button>` });
        m.$('[data-copiar]').addEventListener('click', async () => { try { await navigator.clipboard.writeText(link); ui().toast('Link copiado', 'ok'); } catch (er) { m.$('[data-link]').select(); } });
      }
      ICM.app.reload();
    }).catch(() => { }));
    on('[data-edit]', () => form(v));
    on('[data-codigo]', e => ui().busy(e.currentTarget, async () => { const c = await ui().run(() => ICM.api.voluntarios.gerarCodigo(v.id), 'Código gerado'); await enviarCodigo(v, c); }).catch(() => { }));
    on('[data-cert]', async () => {
      const [c] = await ui().run(() => ICM.api.certificados.emitir([{ tipo: 'voluntariado', destinatario_tipo: 'voluntario', destinatario_id: v.id, nome: v.nome, titulo: `Trabalho voluntário — ${v.area || ICM.C.ORG.nome}`, descricao: `atuou como voluntário(a) em ${v.area || 'atividades da instituição'}, no período de ${fmtDate(v.inicio)} a ${fmtDate(v.fim || ICM.util.today())}`, carga_horaria: v.total_horas }]), 'Certificado emitido');
      ICM.reports.certificados([c]);
    });
    el.querySelectorAll('[data-imp]').forEach(b => b.addEventListener('click', () => ICM.reports.certificados(certs.filter(c => c.id === b.dataset.imp))));
    on('[data-horas]', () => {
      const m = ui().modal({
        title: 'Lançar horas voluntárias', size: 'sm',
        body: `<form class="col">${ui().field({ name: 'data', label: 'Data', type: 'date', value: ICM.util.today() })}${ui().field({ name: 'horas', label: 'Horas', type: 'number', value: 2, attrs: 'min="0.5" step="0.5"' })}${ui().field({ name: 'atividade', label: 'Atividade', required: true })}${ui().field({ name: 'projeto_id', label: 'Projeto', type: 'select', value: (v.projeto_ids || [])[0] || '', options: [['', 'Institucional'], ...projetos.map(p => [p.id, p.nome])] })}</form>`,
        foot: `<button class="btn" data-close>Cancelar</button><button class="btn btn-primary" data-ok>${I('check', 16)} Lançar</button>`
      });
      m.$('[data-ok]').addEventListener('click', e => ui().busy(e.currentTarget, async () => { await ui().run(() => ICM.api.voluntarios.addHoras(v.id, ICM.util.formData(m.$('form'))), 'Horas lançadas'); m.close(); ICM.app.reload(); }).catch(() => { }));
    });
    el.querySelectorAll('[data-rmh]').forEach(b => b.addEventListener('click', async () => { if (await ui().confirm({ title: 'Remover lançamento', text: 'Remover estas horas?', ok: 'Remover', danger: true })) { await ICM.api.voluntarios.removeHoras(v.id, b.dataset.rmh); ICM.app.reload(); } }));
  };

  async function form(v = {}) {
    const F = o => ui().field(o);
    const projetos = (await ICM.api.projetos.list()).filter(p => p.status !== 'encerrado' || (v.projeto_ids || []).includes(p.id));
    const projSel = new Set((v.projeto_ids || []).filter(id => projetos.some(p => p.id === id)));
    const m = ui().modal({
      title: v.id ? 'Editar voluntário' : 'Novo voluntário',
      body: `<form class="grid grid-2">
        ${F({ name: 'nome', label: 'Nome completo', value: v.nome, required: true, cls: 'span-2' })}
        ${F({ name: 'cpf', label: 'CPF', value: v.cpf })}${F({ name: 'nascimento', label: 'Nascimento', type: 'date', value: v.nascimento })}
        ${F({ name: 'telefone', label: 'Telefone', value: v.telefone })}${F({ name: 'email', label: 'E-mail', type: 'email', value: v.email })}
        ${F({ name: 'profissao', label: 'Profissão', value: v.profissao })}${F({ name: 'area', label: 'Área de atuação', value: v.area })}
        <div class="field span-2"><label for="f_vproj">Projetos em que atua</label><div class="proj-sel"><select class="select" id="f_vproj" data-proj-add></select><div class="proj-tags" data-projs></div></div></div>
        ${F({ name: 'disponibilidade', label: 'Disponibilidade', value: v.disponibilidade, cls: 'span-2' })}
        ${F({ name: 'endereco', label: 'Endereço', value: v.endereco, cls: 'span-2' })}
        ${F({ name: 'inicio', label: 'Início', type: 'date', value: v.inicio || ICM.util.today() })}${F({ name: 'fim', label: 'Término (se houver)', type: 'date', value: v.fim })}
        ${F({ name: 'status', label: 'Situação', type: 'select', value: v.status || 'ativo', options: [['ativo', 'Ativo'], ['inativo', 'Inativo']] })}
        ${F({ name: 'termo_assinado', label: 'Termo de adesão assinado', type: 'toggle', value: v.termo_assinado })}
      </form>`,
      foot: `<button class="btn" data-close>Cancelar</button><button class="btn btn-primary" data-ok>${I('check', 18)} Salvar</button>`
    });
    const drawProj = () => {
      const livres = projetos.filter(p => !projSel.has(p.id));
      m.$('[data-proj-add]').innerHTML = `<option value="">${livres.length ? 'Adicionar projeto…' : 'Todos os projetos já foram adicionados'}</option>${livres.map(p => `<option value="${esc(p.id)}">${esc(p.nome)}</option>`).join('')}`;
      m.$('[data-proj-add]').disabled = !livres.length;
      const ps = [...projSel].map(id => projetos.find(p => p.id === id)).filter(Boolean);
      m.$('[data-projs]').innerHTML = ps.length ? ps.map(p => `<span class="proj-tag" style="--c:${esc(p.cor || '#2563eb')}"><span class="truncate">${esc(p.nome)}</span><button type="button" data-proj-rm="${esc(p.id)}" aria-label="Tirar ${esc(p.nome)}" title="Tirar">${I('x', 13)}</button></span>`).join('') : '<span class="xs muted">Nenhum projeto — atua no institucional</span>';
    };
    drawProj();
    m.$('[data-proj-add]').addEventListener('change', ev => { if (ev.target.value) { projSel.add(ev.target.value); drawProj(); } });
    m.$('[data-projs]').addEventListener('click', ev => { const b = ev.target.closest('[data-proj-rm]'); if (b) { projSel.delete(b.dataset.projRm); drawProj(); } });
    m.$('[data-ok]').addEventListener('click', e => ui().busy(e.currentTarget, async () => {
      const d = ICM.util.formData(m.$('form'));
      d.projeto_ids = [...projSel];
      const x = await ui().run(() => ICM.api.voluntarios.save(v.id ? { ...v, ...d, total_horas: undefined } : d), 'Voluntário salvo');
      m.close(); location.hash = `#/voluntarios/${x.id}`; ICM.app.reload();
    }).catch(() => { }));
  }

  // Etiquetas dos projetos em que o voluntário atua
  const tagsProjetos = (v, projetos) => (v.projeto_ids || []).map(id => projetos.find(p => p.id === id)).filter(Boolean)
    .map(p => `<span class="proj-tag" style="--c:${esc(p.cor || '#2563eb')};padding:3px 10px;font-size:11.5px"><span class="truncate">${esc(p.nome)}</span></span>`).join(' ');
  ICM.pages._tagsProjetosVol = tagsProjetos;

  function stat(icon, color, val, label) { return `<div class="card stat hoverable"><div class="ic" style="--c:${color}">${I(icon, 22)}</div><div class="val" data-count="${val}">0</div><div class="lbl">${esc(label)}</div></div>`; }
  ICM.pages._stat = stat;
})();
