/* Portal do Voluntário (público, sem conta na equipe): inscrição, escala de turnos, lançamento de horas e certificados */
(function () {
  ICM.pages = ICM.pages || {};
  const I = (n, s) => ICM.icon(n, s);
  const { esc, fmtDate, num } = ICM.util;
  const ui = () => ICM.ui;
  const P = () => ICM.api.voluntariado;
  const orbs = `<div class="bg-orbs"><div class="orb ring o1"></div><div class="orb o2"></div><div class="orb ring o3"></div><div class="orb o4"></div></div>`;
  const dia = d => new Date(d + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' });

  ICM.pages.voluntarioPortal = async function (root) {
    document.title = 'Portal do Voluntário · ' + ICM.C.ORG.nome;
    if (P().sessao()) { try { return painel(root, await P().dados()); } catch (e) { P().sair(); } }
    entrada(root, 'entrar');
  };

  function entrada(root, aba) {
    root.innerHTML = `<div class="login-screen">${orbs}
      <div class="login-card" style="max-width:520px"><div class="login-logo-full">${ICM.logoCompleta(100)}</div>
        <h1 class="login-title">Portal do Voluntário</h1><div class="login-sub">Escolha seus turnos, registre suas horas e baixe seu certificado</div>
        <div class="tabs mb-4" role="tablist" style="justify-content:center">
          <button class="tab ${aba === 'entrar' ? 'active' : ''}" data-aba="entrar" role="tab" aria-selected="${aba === 'entrar'}">Já sou voluntário</button>
          <button class="tab ${aba === 'inscrever' ? 'active' : ''}" data-aba="inscrever" role="tab" aria-selected="${aba === 'inscrever'}">Quero ser voluntário</button>
        </div>
        ${aba === 'entrar' ? `<form class="login-form" novalidate data-f="entrar">
          <label class="login-input">${I('user', 24)}<input name="contato" placeholder="Seu celular ou e-mail" autocomplete="username" required></label>
          <label class="login-input">${I('key', 24)}<input name="codigo" placeholder="Código de acesso" autocomplete="current-password" style="text-transform:uppercase" required></label>
          <div class="login-error" role="alert"></div>
          <button class="login-btn" type="submit"><span class="btn-label">Entrar</span><span class="arrow">${I('arrowRight', 22)}</span></button>
          <div class="small muted" style="text-align:center">O código chega pelo WhatsApp quando a coordenação aprova sua inscrição.</div>
        </form>` : `<form class="col" novalidate data-f="inscrever" style="gap:10px;text-align:left">
          ${ui().field({ name: 'nome', label: 'Nome e sobrenome', required: true })}
          <div class="grid grid-2">${ui().field({ name: 'telefone', label: 'Celular (WhatsApp)', required: true, placeholder: '(00) 00000-0000' })}${ui().field({ name: 'email', label: 'E-mail', type: 'email' })}</div>
          <div class="grid grid-2">${ui().field({ name: 'area', label: 'Como quer ajudar', placeholder: 'Ex.: aulas de reforço, eventos, música' })}${ui().field({ name: 'disponibilidade', label: 'Quando pode', placeholder: 'Ex.: sábados de manhã' })}</div>
          ${ui().field({ name: 'profissao', label: 'Profissão' })}
          <div class="field"><label class="label" for="vmot">Por que quer ser voluntário(a)?</label><textarea class="input" id="vmot" name="motivacao" rows="2" maxlength="500"></textarea></div>
          <label class="row" style="gap:8px;align-items:flex-start"><input type="checkbox" name="aceite" style="margin-top:4px"><span class="small">Autorizo a ${esc(ICM.C.ORG.nome)} a usar estes dados para a minha inscrição como voluntário(a) (LGPD).</span></label>
          <div class="login-error" role="alert"></div>
          <button class="btn btn-primary" type="submit">${I('heart', 18)} Enviar inscrição</button>
        </form>`}
        <a class="btn mt-6" href="#/">${I('arrowLeft', 16)} Sou da equipe</a>
      </div></div>`;
    root.querySelectorAll('[data-aba]').forEach(b => b.addEventListener('click', () => entrada(root, b.dataset.aba)));
    const f = root.querySelector('form'), err = f.querySelector('.login-error');
    f.addEventListener('submit', async e => {
      e.preventDefault(); err.textContent = '';
      const btn = f.querySelector('[type=submit]'); btn.disabled = true; btn.classList.add('is-loading');
      try {
        if (f.dataset.f === 'entrar') { const d = await P().login(f.contato.value, f.codigo.value); return painel(root, d); }
        await P().inscrever({ nome: f.nome.value, telefone: f.telefone.value, email: f.email.value, area: f.area.value, disponibilidade: f.disponibilidade.value, profissao: f.profissao.value, motivacao: f.motivacao.value, aceite: f.aceite.checked });
        root.querySelector('.login-card').innerHTML = `<div style="text-align:center;padding:24px 0">${I('heart', 44)}<h1 class="login-title mt-4">Inscrição enviada!</h1>
          <p class="muted">Obrigado por querer ajudar. A coordenação vai conferir e te manda o código de acesso pelo WhatsApp.</p><a class="btn mt-6" href="#/voluntario">${I('arrowLeft', 16)} Voltar</a></div>`;
      } catch (ex) { err.textContent = ex.message; btn.disabled = false; btn.classList.remove('is-loading'); }
    });
  }

  function painel(root, d) {
    const v = d.voluntario, analise = v.status !== 'ativo';
    const minhas = d.escalas.filter(e => e.minha), abertas = d.escalas.filter(e => !e.minha);
    const pend = (v.horas || []).filter(h => h.status === 'pendente');
    root.innerHTML = `<div class="portal-wrap" style="max-width:860px;margin:0 auto;padding:24px 16px 60px">
      <div class="row" style="justify-content:space-between;align-items:center;margin-bottom:18px"><div class="row" style="gap:10px">${ICM.logoCompleta(54)}<div><div class="small muted">Portal do Voluntário</div><h1 class="page-title" style="font-size:26px">Olá, ${esc(v.nome.split(' ')[0])}!</h1></div></div>
        <button class="btn" data-sair>${I('logout', 16)} Sair</button></div>
      ${analise ? `<div class="card mb-4" style="border-left:4px solid var(--warn,#f59e0b)">${I('clock', 18)} Sua inscrição está em análise. Assim que a coordenação aprovar, você pode escolher turnos e lançar horas.</div>` : ''}
      <div class="grid grid-3 mb-4">
        <div class="card stat"><div class="val">${num(v.total)}</div><div class="lbl">horas doadas (aprovadas)</div></div>
        <div class="card stat"><div class="val">${minhas.length}</div><div class="lbl">turnos marcados</div></div>
        <div class="card stat"><div class="val">${d.certificados.length}</div><div class="lbl">certificados</div></div>
      </div>
      ${!v.termo_assinado && !analise ? `<div class="card mb-4 small">${I('fileText', 16)} Falta assinar o <b>termo de adesão</b> (Lei 9.608/98). Peça o link à coordenação — dá para assinar pelo celular.</div>` : ''}
      <div class="card mb-4"><div class="section-title">${I('calendar', 18)} Escala de voluntariado</div>
        ${d.escalas.length ? `<div class="col" style="gap:8px">${[...minhas, ...abertas].map(e => { const cheio = e.ocupadas >= e.vagas && !e.minha; return `
          <div class="list-item" style="display:flex;gap:12px;align-items:center;flex-wrap:wrap">
            <div style="min-width:92px"><b>${esc(dia(e.data))}</b><div class="xs muted">${esc(e.inicio)}${e.fim ? '–' + esc(e.fim) : ''}</div></div>
            <div style="flex:1;min-width:160px"><b>${esc(e.atividade)}</b><div class="xs muted">${esc(e.local)}${e.local ? ' · ' : ''}${e.ocupadas}/${e.vagas} vagas preenchidas</div></div>
            ${e.minha ? `<span class="badge ok">${I('check', 12)} Você vai</span><button class="btn btn-sm" data-esc="${esc(e.id)}" data-sim="0">Desmarcar</button>`
              : `<button class="btn btn-sm ${cheio ? '' : 'btn-primary'}" data-esc="${esc(e.id)}" data-sim="1" ${cheio || analise ? 'disabled' : ''}>${cheio ? 'Completo' : 'Quero ir'}</button>`}
          </div>`; }).join('')}</div>` : `<div class="muted small">Nenhum turno aberto no momento. A coordenação avisa quando abrir.</div>`}
      </div>
      <div class="grid grid-2 mb-4">
        <div class="card"><div class="section-title">${I('clock', 18)} Lançar horas</div>
          <form class="col" data-horas style="gap:8px">
            <div class="grid grid-2">${ui().field({ name: 'data', label: 'Data', type: 'date', value: ICM.util.today() })}${ui().field({ name: 'horas', label: 'Horas', type: 'number', value: '2' })}</div>
            ${ui().field({ name: 'atividade', label: 'O que você fez', placeholder: 'Ex.: reforço de matemática com a turma B' })}
            <button class="btn btn-primary" type="submit" ${analise ? 'disabled' : ''}>${I('plus', 16)} Enviar para aprovação</button>
          </form>
          ${pend.length ? `<div class="small muted mt-2">${pend.length} lançamento(s) aguardando aprovação.</div>` : ''}
        </div>
        <div class="card"><div class="section-title">${I('award', 18)} Meus certificados</div>
          ${d.certificados.length ? d.certificados.map(c => `<div class="list-item" style="display:flex;justify-content:space-between;align-items:center;gap:8px"><div><b>${esc(c.titulo)}</b><div class="xs muted">${num(c.carga_horaria || 0)} h · ${fmtDate(c.data_emissao)}</div></div><button class="btn btn-sm" data-cert="${esc(c.id)}">${I('download', 14)} Baixar</button></div>`).join('')
            : `<div class="muted small">Seu certificado é emitido automaticamente no fim do ano, com as horas aprovadas.</div>`}
        </div>
      </div>
      ${(v.horas || []).length ? `<div class="card"><div class="section-title">${I('list', 18)} Últimas horas</div><div class="table-wrap"><table class="table"><thead><tr><th>Data</th><th>Atividade</th><th class="c">Horas</th><th>Situação</th></tr></thead><tbody>
        ${(v.horas || []).slice().reverse().map(h => `<tr><td>${fmtDate(h.data)}</td><td>${esc(h.atividade || '')}</td><td class="c">${num(h.horas, 1)}</td><td>${h.status === 'pendente' ? ui().badge('Aguardando aprovação', 'warn') : ui().badge('Aprovada', 'ok')}</td></tr>`).join('')}
      </tbody></table></div></div>` : ''}
    </div>`;
    const recarregar = async () => painel(root, await P().dados());
    root.querySelector('[data-sair]').addEventListener('click', () => { P().sair(); entrada(root, 'entrar'); });
    root.querySelectorAll('[data-esc]').forEach(b => b.addEventListener('click', async () => {
      b.disabled = true;
      try { await P().escala(b.dataset.esc, b.dataset.sim === '1'); ui().toast(b.dataset.sim === '1' ? 'Turno marcado. Obrigado!' : 'Turno desmarcado.', 'ok'); await recarregar(); }
      catch (e) { ui().toast(e.message, 'error'); b.disabled = false; }
    }));
    const fh = root.querySelector('[data-horas]');
    fh.addEventListener('submit', async e => {
      e.preventDefault();
      try { await P().horas({ data: fh.data.value, horas: fh.horas.value, atividade: fh.atividade.value }); ui().toast('Horas enviadas. A coordenação vai aprovar.', 'ok'); await recarregar(); }
      catch (ex) { ui().toast(ex.message, 'error'); }
    });
    root.querySelectorAll('[data-cert]').forEach(b => b.addEventListener('click', () => ICM.reports.certificados(d.certificados.filter(c => c.id === b.dataset.cert))));
  }
})();
