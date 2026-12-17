/* Avisos no celular (push): envia pelo app do Instituto para quem ativou os avisos. */
(function () {
  ICM.pages = ICM.pages || {};
  const { esc } = ICM.util;
  const ui = () => ICM.ui;

  // Telas do app que o aviso pode abrir ao ser tocado
  const DESTINOS = [
    ['#/inicio', 'Início'], ['#/aulas', 'Aulas'], ['#/calendario', 'Calendário'],
    ['#/van', 'Van'], ['#/matricula', 'Matrícula'], ['#/noticias', 'Notícias'],
  ];

  // Quem ativou os avisos: todos, ou só as famílias de uma turma (alunos com matrícula ativa nela)
  async function alunosDaTurma(turmaId) {
    const mats = await ICM.store.list('matriculas', m => m.status === 'ativo' && m.turma_id === turmaId);
    return [...new Set(mats.map(m => m.aluno_id).filter(Boolean))];
  }

  ICM.pages.avisosPush = async function (el) {
    ICM.app.setCrumbs([['Início', '#/'], ['Avisos no celular']]);
    const turmas = (await ICM.store.list('turmas')).filter(t => t.status !== 'encerrada' && t.status !== 'inativa');
    el.innerHTML = `<div class="page">
      <div class="page-head"><div><h1 class="page-title">Avisos no celular</h1>
        <div class="page-sub">Vai para o celular de quem ativou os avisos no app do Instituto. Só admin e coordenação enviam.</div></div></div>
      <div class="card">
        <form id="push-form" class="form-grid" autocomplete="off">
          <label class="field span-2"><span>Para quem</span>
            <select name="para" class="input">
              <option value="todos">Todos os celulares que ativaram os avisos</option>
              ${turmas.map(t => `<option value="turma:${esc(t.id)}">Famílias da turma: ${esc(t.nome || t.id)}</option>`).join('')}
            </select></label>
          <label class="field span-2"><span>Título <small class="muted">(até 80 letras)</small></span>
            <input name="titulo" class="input" maxlength="80" required placeholder="Ex.: Aula cancelada amanhã"></label>
          <label class="field span-2"><span>Mensagem <small class="muted">(até 240 letras)</small></span>
            <textarea name="texto" class="input" rows="3" maxlength="240" required placeholder="Ex.: A aula de violino de amanhã foi cancelada. Voltamos na quinta."></textarea></label>
          <label class="field span-2"><span>Ao tocar, abrir</span>
            <select name="url" class="input">${DESTINOS.map(([h, n]) => `<option value="${h}">${n}</option>`).join('')}</select></label>
        </form>
        <div class="row between mt-4"><span class="xs muted" id="push-status"></span>
          <button class="btn btn-primary" id="push-enviar" type="button">Enviar aviso</button></div>
      </div></div>`;

    const form = el.querySelector('#push-form');
    const status = el.querySelector('#push-status');
    el.querySelector('#push-enviar').addEventListener('click', async () => {
      if (!form.reportValidity()) return;
      const d = Object.fromEntries(new FormData(form));
      let alunoIds = null, destino = 'todos os celulares que ativaram os avisos';
      if (d.para.startsWith('turma:')) {
        const id = d.para.slice(6);
        alunoIds = await alunosDaTurma(id);
        const t = turmas.find(x => x.id === id);
        destino = `as famílias da turma ${t ? t.nome : ''}`;
        if (!alunoIds.length) return ui().toast('Esta turma não tem alunos com matrícula ativa.', 'warn');
      }
      const ok = await ui().confirm({
        title: 'Enviar aviso agora?',
        text: `"${d.titulo}" será enviado para ${destino}. Depois de enviado, não dá para desfazer.`,
        ok: 'Enviar aviso',
      });
      if (!ok) return;

      const btn = el.querySelector('#push-enviar');
      btn.disabled = true; status.textContent = 'Enviando…';
      try {
        const cfg = window.ICM_CONFIG;
        const { data: { session } } = await ICM.store.sb.auth.getSession();
        const r = await fetch(`${cfg.supabaseUrl}/functions/v1/push-enviar`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', apikey: cfg.supabaseKey, Authorization: `Bearer ${session ? session.access_token : ''}` },
          body: JSON.stringify({ titulo: d.titulo, texto: d.texto, url: d.url, alunoIds }),
        });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.erro || 'Não foi possível enviar.');
        // Guarda o aviso para aparecer no sininho do App (não impede o envio se falhar)
        try { await ICM.store.sb.rpc('registrar_push_enviado', { p_titulo: d.titulo, p_texto: d.texto, p_url: d.url || null, p_alunos: alunoIds }); } catch (_) { }
        status.textContent = '';
        ui().toast(`Aviso enviado para ${j.enviados} celular(es)${j.falhas ? ` · ${j.falhas} falharam` : ''}`, 'ok', 5000);
        form.reset();
      } catch (e) {
        status.textContent = '';
        ui().toast(e.message || 'Não foi possível enviar o aviso.', 'danger', 5000);
      } finally {
        btn.disabled = false;
      }
    });
  };
})();
