/* Apostila online da turma: o professor monta a lista de conteúdos (PDF, áudio, imagem, link, tarefa)
   na ordem que quiser; a família vê no App, em "Estudar em casa". Banco: supabase/icm_v36. */
(function () {
  const S = () => ICM.store;
  const CFG = window.ICM_CONFIG || {};
  const sup = () => S().modo === 'supabase';
  const BUCKET = 'materiais';
  const MAX = 30 * 1024 * 1024, MAX_DEMO = 3 * 1024 * 1024;

  const TIPOS = {
    pdf: { nome: 'PDF (partitura, apostila)', curto: 'PDF', icon: 'fileText', accept: 'application/pdf,.pdf' },
    audio: { nome: 'Áudio (música para ensaiar)', curto: 'Áudio', icon: 'music', accept: 'audio/*,.mp3,.m4a,.wav,.ogg,.aac' },
    imagem: { nome: 'Imagem', curto: 'Imagem', icon: 'image', accept: 'image/jpeg,image/png,image/webp' },
    link: { nome: 'Link (YouTube, Spotify, site)', curto: 'Link', icon: 'send', accept: '' },
    texto: { nome: 'Tarefa ou orientação (texto)', curto: 'Tarefa', icon: 'edit', accept: '' }
  };
  const EXT_MIME = { pdf: 'application/pdf', mp3: 'audio/mpeg', m4a: 'audio/mp4', aac: 'audio/aac', ogg: 'audio/ogg', wav: 'audio/wav', webm: 'audio/webm', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };
  const extDe = nome => (String(nome || '').split('.').pop() || '').toLowerCase();
  const mimeDe = f => f.type || EXT_MIME[extDe(f.name)] || '';
  const tipoDoArquivo = mime => /pdf$/.test(mime) ? 'pdf' : /^audio\//.test(mime) ? 'audio' : /^image\//.test(mime) ? 'imagem' : null;
  const urlArquivo = a => !a ? '' : a.dataUrl || (a.path ? `${CFG.supabaseUrl}/storage/v1/object/public/${BUCKET}/${String(a.path).split('/').map(encodeURIComponent).join('/')}` : '');
  const lerDataUrl = f => new Promise((ok, erro) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => erro(new Error('Não foi possível ler o arquivo.')); r.readAsDataURL(f); });

  ICM.api.apostila = {
    TIPOS, urlArquivo, tipoDoArquivo, mimeDe,
    async get(turmaId) {
      if (sup()) { const r = await S().rpc('apostila_turma', { p_turma: turmaId }); return (r && r.itens) || []; }
      const x = await S().get('apostilas', turmaId); return (x && x.itens) || [];
    },
    async salvar(turmaId, itens) {
      if (sup()) { await S().rpc('salvar_apostila', { p_turma: turmaId, p_itens: itens }); return; }
      const x = await S().get('apostilas', turmaId);
      if (x) await S().update('apostilas', turmaId, { itens }); else await S().insert('apostilas', { id: turmaId, turma_id: turmaId, itens });
    },
    async enviarArquivo(turmaId, file, tipo) {
      const mime = mimeDe(file);
      const t = tipoDoArquivo(mime);
      if (!t) throw new Error('Formato não aceito. Use PDF, áudio (MP3, M4A, WAV, OGG) ou imagem (JPG, PNG, WEBP).');
      if (tipo && t !== tipo) throw new Error(`Este arquivo é ${TIPOS[t].curto.toLowerCase()}, mas o conteúdo escolhido é ${TIPOS[tipo].curto.toLowerCase()}.`);
      const lim = sup() ? MAX : MAX_DEMO;
      if (file.size > lim) throw new Error(`Arquivo grande demais (máximo ${Math.round(lim / 1048576)} MB).`);
      const info = { nome: file.name, mime, tamanho: file.size };
      if (!sup()) return { ...info, dataUrl: await lerDataUrl(file) };
      const b = new Uint8Array(12); crypto.getRandomValues(b);
      const path = `${turmaId}/${Array.from(b, x => x.toString(16).padStart(2, '0')).join('')}.${extDe(file.name) || 'bin'}`;
      const { error } = await S().sb.storage.from(BUCKET).upload(path, file, { contentType: mime, upsert: false });
      if (error) throw new Error(/row-level|policy|denied/i.test(error.message) ? 'Sem permissão para enviar arquivos nesta turma.' : 'Não foi possível enviar o arquivo: ' + error.message);
      return { ...info, path };
    },
    async apagarArquivo(a) {
      if (sup() && a && a.path) { try { await S().sb.storage.from(BUCKET).remove([a.path]); } catch (e) { /* fica órfão, sem dano */ } }
    }
  };
})();
