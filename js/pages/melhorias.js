/* Melhorias do dia a dia:
   - Início do professor: turmas de hoje e chamada em 2 toques (funciona sem internet, como a Chamada)
   - Risco de evasão: quem está sumindo das aulas, com aviso pronto para a família
   - Ações em lote na lista de alunos: mudar de turma, declarações e recado
   - Relatórios por financiador: o modelo certo para prefeitura, edital, empresa ou conselho
   - Ficha do aluno: filtros na linha do tempo e o risco de evasão no topo */
(function () {
  ICM.pages = ICM.pages || {};
  const I = (n, s) => ICM.icon(n, s);
  const { esc } = ICM.util;
  const ui = () => ICM.ui;
  const U = () => ICM.util;
  const dias = (a, b) => Math.round((U().parseD(b) - U().parseD(a)) / 864e5);

  // ================= Risco de evasão =================
  // Olha as últimas aulas de cada aluno em cada turma:
  //  alto  = 3 faltas seguidas, ou 3 semanas sem vir tendo havido aula
  //  médio = 2 faltas seguidas, ou frequência do último mês 25 pontos abaixo da dos 2 meses anteriores
  async function evasao({ alunoId } = {}) {
    const hoje = U().today();
    const turmas = (await ICM.api.turmas.list()).filter(t => t.status !== 'encerrada');
    const alunos = await ICM.api.raw('alunos');
    const out = [];
    for (const t of turmas) {
      let mats;
      try { mats = (await ICM.api.turmas.alunos(t.id)).filter(m => m.status === 'ativo' && (!alunoId || m.aluno_id === alunoId)); } catch (e) { continue; }
      if (!mats.length) continue;
      const desde = U().addDays(hoje, -90);
      const aulas = [];
      for (const ym of [...new Set([desde.slice(0, 7), U().addDays(hoje, -60).slice(0, 7), U().addDays(hoje, -30).slice(0, 7), hoje.slice(0, 7)])]) {
        (await ICM.api.aulas.list(t.id, ym).catch(() => [])).forEach(a => aulas.push(a));
      }
      const feitas = aulas.filter(a => a.status === 'realizada' && a.data >= desde && a.data <= hoje && a.presencas && Object.keys(a.presencas).length).sort((x, y) => x.data.localeCompare(y.data));
      for (const m of mats) {
        const minhas = feitas.filter(a => a.data >= m.entrada && a.presencas[m.aluno_id]);
        if (minhas.length < 2) continue;
        let seguidas = 0; for (let i = minhas.length - 1; i >= 0 && minhas[i].presencas[m.aluno_id] === 'F'; i--) seguidas++;
        const ultP = [...minhas].reverse().find(a => a.presencas[m.aluno_id] !== 'F');
        const semVir = ultP ? dias(ultP.data, hoje) : dias(minhas[0].data, hoje);
        const freq = l => { const n = l.length; return n ? Math.round(l.filter(a => a.presencas[m.aluno_id] !== 'F').length / n * 100) : null; };
        const lim = U().addDays(hoje, -30);
        const fRec = freq(minhas.filter(a => a.data > lim)), fAnt = freq(minhas.filter(a => a.data <= lim));
        const motivos = [];
        if (seguidas >= 2) motivos.push(`${seguidas} faltas seguidas`);
        if (semVir >= 21 && seguidas) motivos.push(`${semVir} dias sem vir`);
        const queda = fRec != null && fAnt != null && fAnt - fRec >= 25;
        if (queda) motivos.push(`frequência caiu de ${fAnt}% para ${fRec}%`);
        if (!motivos.length) continue;
        const nivel = seguidas >= 3 || (semVir >= 21 && seguidas) ? 'alto' : 'medio';
        const al = alunos.find(a => a.id === m.aluno_id) || m.aluno || {};
        const r = al.responsavel || {};
        const prim = s => String(s || '').trim().split(/\s+/)[0] || '';
        out.push({
          tipo: 'evasao', key: `evasao:${m.aluno_id}:${t.id}:${hoje.slice(0, 7)}`, aluno_id: m.aluno_id, aluno: al.nome || '?', turma: t.nome, turma_id: t.id,
          nivel, motivos, seguidas, semVir, responsavel: r.nome || '', telefone: r.telefone || '', contexto: `${t.nome} · ${motivos.join(' · ')}`,
          texto: `Olá${prim(r.nome) ? ', ' + prim(r.nome) : ''}! Aqui é da ${ICM.C.ORG.nome}. Sentimos falta de ${prim(al.nome)} nas aulas de ${t.nome}${seguidas >= 2 ? ` (${seguidas} faltas seguidas)` : ''}. Está tudo bem? Se algo estiver atrapalhando a vinda, conte com a gente — queremos ajudar ${prim(al.nome)} a continuar. 💙`
        });
      }
    }
    return out.sort((a, b) => (a.nivel === 'alto' ? 0 : 1) - (b.nivel === 'alto' ? 0 : 1) || b.seguidas - a.seguidas);
  }
  ICM.api.evasao = evasao;

  // Cartão com a lista (usado em Relatórios → Assiduidade e no aviso depois da chamada)
  const nivelBadge = x => `<span class="badge ${x.nivel === 'alto' ? 'danger' : 'warn'}">${x.nivel === 'alto' ? 'Risco alto' : 'Risco médio'}</span>`;
  ICM.pages._evasaoCard = async function (host) {
    if (!host) return;
    const l = await evasao().catch(() => []);
    const podeAvisar = ICM.auth.can('avisos.enviar');
    host.innerHTML = `<div class="card mb-4" id="evasao"><div class="card-head"><div><div class="card-title">${I('userX', 18)} Risco de evasão</div>
        <div class="card-sub">Alunos que estão sumindo das aulas — falar com a família cedo é o que mais segura o aluno</div></div>
        <div class="row"><span class="badge danger">${l.filter(x => x.nivel === 'alto').length} alto</span><span class="badge warn">${l.filter(x => x.nivel === 'medio').length} médio</span></div></div>
      ${l.length ? `<div class="col">${l.map(x => `<div class="list-item">${nivelBadge(x)}<div class="grow"><a href="#/alunos/${esc(x.aluno_id)}?tab=timeline" style="color:inherit"><b>${esc(x.aluno)}</b></a><div class="xs muted">${esc(x.contexto)}</div></div>
        ${podeAvisar ? ICM.wa.btn(x, { label: 'Falar com a família' }) : ''}<a class="btn btn-sm btn-ghost" href="#/alunos/${esc(x.aluno_id)}?tab=ocorrencias">${I('plus', 14)} Registrar contato</a></div>`).join('')}</div>`
        : ui().empty('Ninguém em risco agora. 🎉 O sistema avisa aqui quando alguém faltar 2 vezes seguidas.', 'userCheck')}</div>`;
  };

  // ================= Início do professor =================
  ICM.pages._hojeProf = async function (host) {
    if (!host) return;
    const hoje = U().today(), ds = new Date().getDay();
    const eu = ICM.auth.user().id;
    const projetos = await ICM.api.projetos.list().catch(() => []);
    const itens = [];
    for (const t of (await ICM.api.turmas.list()).filter(t => t.status !== 'encerrada')) {
      if (!(await ICM.api.turmas.podeEditar(t.id))) continue;
      const aula = (await ICM.api.aulas.list(t.id, hoje.slice(0, 7)).catch(() => [])).find(a => a.data === hoje);
      if (!aula && !(t.dias || []).includes(ds)) continue;
      const feita = aula && Object.keys(aula.presencas || {}).length;
      itens.push({ t, aula, feita, minha: t.professor_id === eu, cor: (projetos.find(p => p.id === t.projeto_id) || {}).cor || '#35577d' });
    }
    itens.sort((a, b) => (b.minha - a.minha) || String((a.aula || a.t).inicio || '').localeCompare(String((b.aula || b.t).inicio || '')));
    const pend = itens.filter(x => !x.feita).length;
    host.innerHTML = `<div class="card mb-4 n4-hoje"><div class="card-head"><div><div class="card-title">${I('calendar', 18)} Suas turmas de hoje</div>
      <div class="card-sub">${itens.length ? (pend ? `Toque na turma para fazer a chamada · ${pend} pendente(s)` : 'Todas as chamadas de hoje feitas ✔') : 'Nenhuma aula sua hoje.'} · funciona sem internet</div></div>
      <a class="btn btn-sm btn-ghost" href="#/chamada">Outro dia</a></div>
      ${itens.length ? `<div class="n4-hoje-grid">${itens.map(x => `<a class="n4-hoje-t ${x.feita ? 'feita' : ''}" style="--c:${x.cor}" href="#/chamada?t=${esc(x.t.id)}">
        <span class="h">${esc((x.aula || x.t).inicio || '')}</span><span class="grow"><b>${esc(x.t.nome)}</b><small>${x.feita ? `Chamada feita · ${Object.values(x.aula.presencas).filter(v => v === 'P').length} presentes` : x.minha ? 'Sua turma' : 'Turma do projeto'}</small></span>
        <span class="btn btn-sm ${x.feita ? '' : 'btn-primary'}">${I(x.feita ? 'edit' : 'check', 14)} ${x.feita ? 'Revisar' : 'Chamada'}</span></a>`).join('')}</div>` : ''}</div>`;
  };

  // ================= Ações em lote (lista de alunos) =================
  ICM.pages._loteAlunos = function (listEl, list) {
    const pode = ICM.auth.can('alunos.editar') || ICM.auth.can('turmas.alunos');
    const tabela = listEl.querySelector('table');
    if (!pode || !tabela) return;
    const sel = new Set();
    tabela.querySelector('thead tr').insertAdjacentHTML('afterbegin', '<th style="width:36px"><input type="checkbox" data-todos aria-label="Marcar todos"></th>');
    tabela.querySelectorAll('tbody tr').forEach((tr, i) => {
      tr.insertAdjacentHTML('afterbegin', `<td data-ck><input type="checkbox" data-id="${esc(list[i].id)}" aria-label="Marcar ${esc(list[i].nome)}"></td>`);
      tr.querySelector('[data-ck]').addEventListener('click', e => { e.stopPropagation(); const c = tr.querySelector('input'); if (e.target !== c) c.checked = !c.checked; marcar(c); });
    });
    let barra = document.querySelector('.n4-lote'); if (barra) barra.remove();
    barra = document.createElement('div'); barra.className = 'n4-lote'; barra.hidden = true;
    barra.innerHTML = `<b data-n></b><button class="btn btn-sm" data-a="turma">${I('layers', 15)} Mudar de turma</button><button class="btn btn-sm" data-a="decl">${I('fileText', 15)} Declarações</button><button class="btn btn-sm btn-wa" data-a="recado">${ICM.waIcon ? ICM.waIcon(15) : ''} Recado</button><button class="btn btn-sm btn-ghost" data-a="limpar" aria-label="Desmarcar">${I('x', 15)}</button>`;
    document.body.appendChild(barra);
    const sair = () => { barra.remove(); window.removeEventListener('hashchange', sair); };
    window.addEventListener('hashchange', sair);
    function marcar(c) { if (c.checked) sel.add(c.dataset.id); else sel.delete(c.dataset.id); c.closest('tr').classList.toggle('sel', c.checked); atual(); }
    function atual() { barra.hidden = !sel.size; barra.querySelector('[data-n]').textContent = `${sel.size} selecionado(s)`; tabela.querySelector('[data-todos]').checked = sel.size === list.length; }
    tabela.querySelector('[data-todos]').addEventListener('change', e => { tabela.querySelectorAll('tbody input[data-id]').forEach(c => { c.checked = e.target.checked; marcar(c); }); });
    const escolhidos = () => list.filter(a => sel.has(a.id));
    barra.addEventListener('click', e => {
      const b = e.target.closest('[data-a]'); if (!b) return;
      const a = b.dataset.a;
      if (a === 'limpar') { tabela.querySelectorAll('tbody input[data-id]').forEach(c => { c.checked = false; marcar(c); }); return; }
      if (a === 'turma') return mudarTurma(escolhidos());
      if (a === 'decl') return ICM.reports.generate('declaracoes_lote', { ids: escolhidos().map(x => x.id) });
      if (a === 'recado') return recado(escolhidos());
    });
  };

  async function mudarTurma(alunos) {
    const turmas = (await ICM.api.turmas.list()).filter(t => t.status !== 'encerrada');
    const F = o => ui().field(o);
    const m = ui().modal({
      title: `Mudar ${alunos.length} aluno(s) de turma`, size: 'sm',
      body: `<form class="col">${F({ name: 'turma', label: 'Turma de destino', type: 'select', options: turmas.map(t => [t.id, `${t.nome}${t.vagas ? ` (${t.vagas} vagas)` : ''}`]) })}
        ${F({ name: 'data', label: 'A partir de', type: 'date', value: U().today() })}
        <label class="row small"><input type="checkbox" name="transf" checked> Tirar das turmas atuais (transferência)</label>
        <div class="xs muted">Sem marcar, os alunos ficam nas turmas atuais e também entram na nova.</div></form>`,
      foot: `<button class="btn" data-close>Cancelar</button><button class="btn btn-primary" data-ok>${I('check', 16)} Mudar</button>`
    });
    m.$('[data-ok]').addEventListener('click', e => ui().busy(e.currentTarget, async () => {
      const turma = m.$('[name=turma]').value, data = m.$('[name=data]').value || U().today(), transf = m.$('[name=transf]').checked;
      const mats = transf ? await ICM.api.raw('matriculas') : [];
      let ok = 0; const erros = [];
      for (const al of alunos) {
        try {
          await ICM.api.turmas.incluirAluno(turma, al.id, data);
          for (const mt of mats.filter(x => x.aluno_id === al.id && x.status === 'ativo' && x.turma_id !== turma)) await ICM.api.turmas.retirarAluno(mt.id, 'Transferência de turma', data);
          ok++;
        } catch (er) { erros.push(`${al.nome}: ${er.message}`); }
      }
      m.close();
      if (erros.length) ui().modal({ title: `${ok} mudado(s), ${erros.length} não`, size: 'sm', body: `<div class="col small">${erros.map(x => `<div>• ${esc(x)}</div>`).join('')}</div>`, foot: '<button class="btn btn-primary" data-close>Entendi</button>' });
      else ui().toast(`${ok} aluno(s) mudado(s) de turma`, 'ok');
      ICM.app.reload();
    }).catch(() => { }));
  }

  function recado(alunos) {
    const m = ui().modal({
      title: `Recado para ${alunos.length} família(s)`, size: 'sm',
      body: `<div class="field"><label class="label">Mensagem</label><textarea class="input" rows="5" data-tx>Olá, {responsavel}! Aqui é da ${esc(ICM.C.ORG.nome)}. </textarea>
        <div class="xs muted mt-2">{responsavel} e {aluno} viram o primeiro nome de cada um.</div></div><div data-l class="col mt-4"></div>`,
      foot: '<button class="btn" data-close>Fechar</button><button class="btn btn-primary" data-ok>Preparar mensagens</button>'
    });
    const prim = s => String(s || '').trim().split(/\s+/)[0] || '';
    m.$('[data-ok]').addEventListener('click', () => {
      const tx = m.$('[data-tx]').value;
      m.$('[data-l]').innerHTML = `<div class="xs muted">Toque em cada família para abrir o WhatsApp com a mensagem (o envio é feito por você, sem custo).</div>` + alunos.map(a => {
        const r = a.responsavel || {};
        const it = { tipo: 'recado', key: `recado:${a.id}:${Date.now()}`, aluno_id: a.id, aluno: a.nome, responsavel: r.nome || '', telefone: r.telefone || '', texto: tx.replace(/\{responsavel\}/g, prim(r.nome) || 'tudo bem').replace(/\{aluno\}/g, prim(a.nome)) };
        return `<div class="list-item"><div class="grow"><b>${esc(a.nome)}</b><div class="xs muted">${esc(r.nome || 'responsável sem nome')}</div></div>${ICM.wa.btn(it, { label: 'Enviar' })}</div>`;
      }).join('');
    });
    document.addEventListener('icm:wa-enviado', function f(e) {
      if (!document.body.contains(m.el)) return document.removeEventListener('icm:wa-enviado', f);
      const b = [...m.el.querySelectorAll('[data-wa]')].find(x => x.closest('.list-item') && x.closest('.list-item').textContent.includes(e.detail.aluno));
      if (b) { b.outerHTML = `<span class="badge ok">${I('check', 12)} Aberto</span>`; }
    });
  }

  // Várias declarações num documento só
  ICM.reports.register('declaracoes_lote', {
    title: 'Declarações de matrícula',
    steps: ['Lendo os alunos marcados', 'Calculando a assiduidade', 'Montando as declarações'],
    build: async ({ ids }) => {
      const partes = [], sem = [];
      for (const id of ids) {
        try { partes.push((await ICM.reports.build('aluno_declaracao_matricula', { aluno_id: id })).html); }
        catch (e) { sem.push(e.message); }
      }
      if (!partes.length) throw new Error(sem[0] || 'Nenhuma declaração pôde ser gerada.');
      if (sem.length) setTimeout(() => ui().toast(`${sem.length} sem declaração: ${sem.join(' ')}`, 'warn', 8000), 600);
      return { title: `Declarações de matrícula (${partes.length})`, html: partes.map((h, i) => `<div style="${i < partes.length - 1 ? 'page-break-after:always;break-after:page' : ''}">${h}</div>`).join(''), file: `declaracoes-matricula-${U().today()}` };
    }
  });

  // ================= Relatórios por financiador =================
  const FINANCIADORES = [
    { id: 'prefeitura', nome: 'Prefeitura / governo', sub: 'Termo de fomento ou colaboração (MROSC, Lei 13.019)', cor: '#dc2626', icon: 'building', rep: 'execucao_objeto',
      itens: ['Ações realizadas e metas × resultados', 'Listas de presença assinadas', 'Fotos e satisfação do público', 'Resumo financeiro do período'] },
    { id: 'edital', nome: 'Edital de fundação ou instituto', sub: 'Itaú Social, Criança Esperança, fundos e institutos', cor: '#0891b2', icon: 'fileText', rep: 'projeto',
      itens: ['Identificação do projeto', 'Metas × resultados e horas de aula', 'Perfil dos beneficiários', 'Eventos e fotos do período'] },
    { id: 'empresa', nome: 'Empresa patrocinadora', sub: 'Lei de incentivo, ESG ou doação direta', cor: '#16a34a', icon: 'target', rep: 'impacto',
      itens: ['Indicadores de produto, resultado e impacto', 'ODS atendidos', 'Números do período em destaque', 'Histórias para a comunicação da empresa'] },
    { id: 'conselho', nome: 'Conselho municipal', sub: 'CMDCA, CMAS — renovação de registro e plano anual', cor: '#ec4899', icon: 'sparkles', rep: 'osc_anual',
      itens: ['Atendidos, famílias e horas no ano', 'Áreas de atuação e conquistas', 'Origem dos recursos', 'Pronto para anexar ao processo'] }
  ];
  ICM.pages._financiadores = function () {
    return `<div class="section-title mt-6">${I('dollar', 18)} Prestação de contas por financiador <span class="badge info">modelo pronto</span></div>
      <div class="small muted mb-4">Escolha quem vai receber: o sistema monta o relatório no formato que esse financiador costuma pedir.</div>
      <div class="grid grid-4 stagger mb-4">${FINANCIADORES.map(f => `<button class="card hoverable n4-fin" style="--c:${f.cor}" data-fin="${f.id}">
        <div class="ic">${I(f.icon, 22)}</div><div class="card-title">${esc(f.nome)}</div><div class="xs muted">${esc(f.sub)}</div>
        <ul>${f.itens.map(x => `<li>${esc(x)}</li>`).join('')}</ul><span class="btn btn-sm btn-primary">${I('sparkles', 14)} Gerar</span></button>`).join('')}</div>`;
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-fin]'); if (!b) return;
    const f = FINANCIADORES.find(x => x.id === b.dataset.fin);
    let preset = {}; try { preset = JSON.parse(localStorage.getItem('n4a_fin_' + f.id) || '{}'); } catch (er) { /* ignore */ }
    ICM.reports.openDialog(f.rep, preset);
    // lembra o projeto escolhido para a próxima vez
    setTimeout(() => { const s = document.querySelector('.modal [name=projeto_id]'); if (s) s.addEventListener('change', () => { try { localStorage.setItem('n4a_fin_' + f.id, JSON.stringify({ projeto_id: s.value })); } catch (er) { /* ignore */ } }); }, 400);
  });

  // ================= Ficha do aluno: filtros na linha do tempo + risco =================
  const GRUPOS = { freq: ['Frequência', ['aulas', 'agenda', 'turma', 'saida', 'matricula']], atend: ['Atendimentos', ['ocorrencia']], docs: ['Documentos', ['autorizacao', 'certificado', 'matricula', 'emprestimo', 'devolucao']], familia: ['Família', ['reuniao', 'aviso']], eventos: ['Eventos', ['evento']] };
  ICM.pages._timelineExtra = async function (panel, alunoId) {
    const tl = panel.querySelector('.timeline'); if (!tl) return;
    const risco = (await evasao({ alunoId }).catch(() => []))[0];
    const head = panel.querySelector('.card-head');
    head.insertAdjacentHTML('afterend', `${risco ? `<div class="n4-risco ${risco.nivel}">${I('alert', 18)}<div class="grow"><b>${risco.nivel === 'alto' ? 'Risco alto de evasão' : 'Atenção: pode estar se afastando'}</b><div class="small">${esc(risco.contexto)}</div></div>${ICM.auth.can('avisos.enviar') ? ICM.wa.btn(risco, { label: 'Falar com a família' }) : ''}</div>` : ''}
      <div class="segmented mb-4" data-tlf><button class="active" data-v="">Tudo</button>${Object.entries(GRUPOS).map(([k, [n]]) => `<button data-v="${k}">${n}</button>`).join('')}</div>`);
    const tipos = [...tl.querySelectorAll('.tl-item')];
    panel.querySelectorAll('[data-tlf] button').forEach(b => b.addEventListener('click', () => {
      panel.querySelectorAll('[data-tlf] button').forEach(x => x.classList.toggle('active', x === b));
      const g = GRUPOS[b.dataset.v];
      tipos.forEach(it => { it.hidden = !!g && !g[1].includes(it.dataset.tipo); });
    }));
  };
})();
