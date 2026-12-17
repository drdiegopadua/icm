/* Aba "Apostila" da turma: o professor adiciona partituras, músicas, apostilas, links e tarefas,
   arrasta para mudar a ordem, esconde ou retira. A família vê no App em "Estudar em casa". */
(function () {
  ICM.pages = ICM.pages || {};
  const I = (n, s) => ICM.icon(n, s);
  const { esc, fmtDate } = ICM.util;
  const ui = () => ICM.ui;
  const A = () => ICM.api.apostila;
  const tam = b => !b ? '' : b > 1048576 ? `${(b / 1048576).toFixed(1).replace('.', ',')} MB` : `${Math.max(1, Math.round(b / 1024))} KB`;
  const linkOk = u => /^https?:\/\/\S+$/i.test(String(u || '').trim());

  ICM.pages._apostilaTurma = async function (panel, t, podeEd) {
    let itens = [];
    try { itens = await A().get(t.id); } catch (e) { panel.innerHTML = `<div class="card tab-panel">${ui().empty(e.message, 'alert')}</div>`; return; }

    const salvar = async (msg) => {
      try { await A().salvar(t.id, itens); if (msg) ui().toast(msg, 'ok'); }
      catch (e) { ui().toast(e.message, 'danger'); itens = await A().get(t.id).catch(() => itens); }
      desenhar();
    };

    const abrir = x => {
      if (x.tipo === 'link') return linkOk(x.url) ? window.open(x.url, '_blank', 'noopener') : null;
      const url = A().urlArquivo(x.arquivo); if (!url) return;
      if (x.arquivo && x.arquivo.dataUrl) { const w = window.open(); if (w) w.document.write(x.tipo === 'audio' ? `<audio controls autoplay src="${url}"></audio>` : x.tipo === 'imagem' ? `<img src="${url}" style="max-width:100%">` : `<iframe src="${url}" style="border:0;width:100%;height:100vh"></iframe>`); return; }
      window.open(url, '_blank', 'noopener');
    };

    function desenhar() {
      const pub = itens.filter(x => x.publicado !== false).length;
      panel.innerHTML = `<div class="card tab-panel">
        <div class="card-head"><div><div class="card-title">${I('folder', 18)} Apostila da turma</div>
          <div class="card-sub">Partituras, músicas para ensaiar, apostilas, links e tarefas. A família vê no App, em <b>Estudar em casa</b>, nesta mesma ordem.${itens.length ? ` ${pub} de ${itens.length} visível(is) no App.` : ''}</div></div>
          ${podeEd ? `<button class="btn btn-primary btn-sm" data-add>${I('plus', 16)} Adicionar conteúdo</button>` : ''}</div>
        ${itens.length ? `<div class="apostila-lista" data-lista>${itens.map((x, i) => {
          const tp = A().TIPOS[x.tipo] || A().TIPOS.texto;
          const vencido = x.prazo && x.prazo < ICM.util.today();
          return `<div class="list-item apostila-item${x.publicado === false ? ' oculto' : ''}" data-i="${i}" ${podeEd ? 'draggable="true"' : ''}>
            ${podeEd ? `<span class="apostila-alca" title="Arraste para mudar a ordem" aria-hidden="true">⋮⋮</span>` : ''}
            <span class="apostila-num">${i + 1}</span>
            <span class="tn-ic">${I(tp.icon, 16)}</span>
            <div class="grow" style="min-width:0"><b>${esc(x.titulo || tp.curto)}</b>
              <div class="xs muted">${esc(tp.curto)}${x.arquivo ? ` · ${esc(x.arquivo.nome || '')} ${tam(x.arquivo.tamanho)}` : ''}${x.tipo === 'link' && x.url ? ` · ${esc(String(x.url).replace(/^https?:\/\//, '').slice(0, 48))}` : ''}</div>
              ${x.descricao ? `<div class="small mt-1" style="white-space:pre-wrap">${esc(x.descricao)}</div>` : ''}
              <div class="row wrap mt-1">${x.prazo ? ui().badge(`Estudar até ${fmtDate(x.prazo)}`, vencido ? 'neutral' : 'warn') : ''}${x.publicado === false ? ui().badge('Oculto no App', 'neutral') : ''}</div></div>
            <div class="row" style="flex:none">
              ${x.tipo !== 'texto' ? `<button class="btn btn-sm btn-ghost" data-abrir="${i}">${I('eye', 14)} Abrir</button>` : ''}
              ${podeEd ? `<button class="btn btn-icon btn-sm btn-ghost" data-mover="${i}:-1" aria-label="Subir" ${i === 0 ? 'disabled' : ''}><span style="display:inline-flex;transform:rotate(180deg)">${I('chevronDown', 14)}</span></button>
                <button class="btn btn-icon btn-sm btn-ghost" data-mover="${i}:1" aria-label="Descer" ${i === itens.length - 1 ? 'disabled' : ''}>${I('chevronDown', 14)}</button>
                <button class="btn btn-icon btn-sm btn-ghost" data-vis="${i}" aria-label="${x.publicado === false ? 'Mostrar no App' : 'Esconder do App'}" title="${x.publicado === false ? 'Mostrar no App' : 'Esconder do App'}">${I(x.publicado === false ? 'eyeOff' : 'eye', 14)}</button>
                <button class="btn btn-icon btn-sm btn-ghost" data-edit="${i}" aria-label="Editar">${I('edit', 14)}</button>
                <button class="btn btn-icon btn-sm btn-ghost" data-rm="${i}" aria-label="Retirar">${I('trash', 14)}</button>` : ''}
            </div></div>`;
        }).join('')}</div>` : ui().empty(podeEd ? 'A apostila está vazia. Adicione a primeira partitura, música ou tarefa.' : 'Nenhum conteúdo na apostila desta turma.', 'folder')}
        ${podeEd ? `<div class="xs muted mt-4">Arraste pelos pontinhos (⋮⋮) ou use as setas para mudar a ordem. O olho esconde o item do App sem apagar. Use só materiais que o Instituto pode compartilhar (direitos autorais).</div>` : ''}
      </div>`;
      const on = (sel, fn) => panel.querySelectorAll(sel).forEach(b => b.addEventListener('click', fn));
      on('[data-abrir]', e => abrir(itens[+e.currentTarget.dataset.abrir]));
      if (!podeEd) return;
      panel.querySelector('[data-add]').addEventListener('click', () => editor(null));
      on('[data-edit]', e => editor(+e.currentTarget.dataset.edit));
      on('[data-mover]', e => { const [i, d] = e.currentTarget.dataset.mover.split(':').map(Number); const j = i + d; if (j < 0 || j >= itens.length) return; [itens[i], itens[j]] = [itens[j], itens[i]]; salvar(); });
      on('[data-vis]', e => { const x = itens[+e.currentTarget.dataset.vis]; x.publicado = x.publicado === false; salvar(x.publicado ? 'Visível no App' : 'Escondido do App'); });
      on('[data-rm]', async e => {
        const i = +e.currentTarget.dataset.rm, x = itens[i];
        if (!(await ui().confirm({ title: 'Retirar da apostila', text: `Retirar "${x.titulo}"? ${x.arquivo ? 'O arquivo também será apagado. ' : ''}Para só esconder do App, use o olho.`, ok: 'Retirar' }))) return;
        itens.splice(i, 1); await salvar('Conteúdo retirado'); A().apagarArquivo(x.arquivo);
      });
      // Arrastar e soltar (computador)
      const lista = panel.querySelector('[data-lista]'); if (!lista) return;
      let de = null;
      lista.querySelectorAll('[draggable]').forEach(el => {
        el.addEventListener('dragstart', ev => { de = +el.dataset.i; el.classList.add('arrastando'); ev.dataTransfer.effectAllowed = 'move'; try { ev.dataTransfer.setData('text/plain', String(de)); } catch (er) { /* */ } });
        el.addEventListener('dragend', () => { el.classList.remove('arrastando'); lista.querySelectorAll('.alvo').forEach(x => x.classList.remove('alvo')); });
        el.addEventListener('dragover', ev => { ev.preventDefault(); ev.dataTransfer.dropEffect = 'move'; lista.querySelectorAll('.alvo').forEach(x => x.classList.remove('alvo')); el.classList.add('alvo'); });
        el.addEventListener('drop', ev => { ev.preventDefault(); const para = +el.dataset.i; if (de == null || de === para) return; const [x] = itens.splice(de, 1); itens.splice(para, 0, x); de = null; salvar('Ordem salva'); });
      });
    }

    function editor(idx) {
      const x = idx == null ? null : itens[idx];
      const F = o => ui().field(o);
      const tipo0 = x ? x.tipo : 'pdf';
      const m = ui().modal({ title: x ? 'Editar conteúdo' : 'Adicionar à apostila', body: `<form class="col">
        ${F({ name: 'tipo', label: 'Tipo de conteúdo', type: 'select', value: tipo0, options: Object.entries(A().TIPOS).map(([k, v]) => [k, v.nome]) })}
        ${F({ name: 'titulo', label: 'Título', value: x ? x.titulo : '', required: true, placeholder: 'Ex.: Partitura — Asa Branca (violino 1)' })}
        <div class="field" data-campo="arquivo"><span class="label">Arquivo</span><input class="input" type="file" name="arquivo">
          <div class="xs muted mt-1" data-arq-info>${x && x.arquivo ? `Atual: ${esc(x.arquivo.nome || '')} (${tam(x.arquivo.tamanho)}). Escolha outro só se quiser trocar.` : 'Até 30 MB.'}</div></div>
        <div data-campo="link">${F({ name: 'url', label: 'Endereço (link)', value: x ? x.url || '' : '', placeholder: 'https://…' })}</div>
        ${F({ name: 'descricao', label: 'Orientação para o aluno (opcional)', type: 'textarea', rows: 4, value: x ? x.descricao || '' : '', placeholder: 'Ex.: Estude os compassos 1 a 16 devagar, com metrônomo em 60.' })}
        ${F({ name: 'prazo', label: 'Estudar até (opcional)', type: 'date', value: x ? x.prazo || '' : '' })}
        <label class="check"><input type="checkbox" name="publicado" ${!x || x.publicado !== false ? 'checked' : ''}> Mostrar no App para as famílias</label>
      </form>`, foot: `<button class="btn" data-close>Cancelar</button><button class="btn btn-primary" data-ok>${I('check', 16)} Salvar</button>` });
      const ajustar = () => {
        const tp = m.$('[name=tipo]').value, info = A().TIPOS[tp];
        m.$('[data-campo=arquivo]').hidden = !info.accept; m.$('[name=arquivo]').accept = info.accept || '';
        m.$('[data-campo=link]').hidden = tp !== 'link';
      };
      m.$('[name=tipo]').addEventListener('change', ajustar); ajustar();
      m.$('[name=arquivo]').addEventListener('change', e => { const f = e.target.files[0]; if (!f) return; const tp = A().tipoDoArquivo(A().mimeDe(f)); if (tp && tp !== m.$('[name=tipo]').value) { m.$('[name=tipo]').value = tp; ajustar(); } if (!m.$('[name=titulo]').value.trim()) m.$('[name=titulo]').value = f.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '); });
      m.$('[data-ok]').addEventListener('click', e => ui().busy(e.currentTarget, async () => {
        const tp = m.$('[name=tipo]').value, titulo = m.$('[name=titulo]').value.trim(), url = m.$('[name=url]').value.trim();
        const f = m.$('[name=arquivo]').files[0];
        if (!titulo) return ui().toast('Dê um título ao conteúdo.', 'warn');
        if (tp === 'link' && !linkOk(url)) return ui().toast('Informe o link completo, começando com https://', 'warn');
        if (A().TIPOS[tp].accept && !f && !(x && x.arquivo && x.tipo === tp)) return ui().toast('Escolha o arquivo.', 'warn');
        if (tp === 'texto' && !m.$('[name=descricao]').value.trim()) return ui().toast('Escreva a tarefa ou orientação.', 'warn');
        let arquivo = x && x.tipo === tp ? x.arquivo || null : null, antigo = null;
        if (A().TIPOS[tp].accept && f) {
          try { arquivo = await A().enviarArquivo(t.id, f, tp); } catch (er) { return ui().toast(er.message, 'danger'); }
          if (x && x.arquivo) antigo = x.arquivo;
        }
        if (!A().TIPOS[tp].accept) { if (x && x.arquivo) antigo = x.arquivo; arquivo = null; }
        const novo = { ...(x || {}), id: x ? x.id : ICM.util.uid('ap_'), tipo: tp, titulo, descricao: m.$('[name=descricao]').value.trim(),
          url: tp === 'link' ? url : '', arquivo, prazo: m.$('[name=prazo]').value || '', publicado: m.$('[name=publicado]').checked,
          criado_em: x ? x.criado_em : new Date().toISOString(), autor: x ? x.autor : (ICM.auth.user() || {}).nome || '' };
        if (x) itens[idx] = novo; else itens.push(novo);
        m.close(); await salvar(x ? 'Conteúdo atualizado' : 'Conteúdo adicionado à apostila');
        if (antigo) A().apagarArquivo(antigo);
      }).catch(() => { }));
    }

    desenhar();
  };
})();
