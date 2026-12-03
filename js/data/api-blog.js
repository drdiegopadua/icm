/* Blog do site → Chat da equipe.
   - Todo post novo é avisado uma vez no canal Geral.
   - Posts com assunto "Evento" também: os professores citados pelo nome no texto recebem
     mensagem direta e o aviso fica no canal Professores.
   A verificação roda quando um usuário com permissão de grupos do chat (coordenação/direção) abre o sistema.
   Os posts já avisados ficam em config.blog_vistos. Na primeira execução só registra os posts atuais (sem avisar). */
(function () {
  window.ICM = window.ICM || {};
  const BLOG_API = 'https://www.institutoculturaldasmontanhas.org/blog/api/posts.php';
  const BLOG_SITE = 'https://www.institutoculturaldasmontanhas.org/blog/';
  const LIMITE_POR_VEZ = 10;

  const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

  async function buscarPosts() {
    const r = await fetch(`${BLOG_API}?page=1&limit=30`, { credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-cache' });
    if (!r.ok) throw new Error('Blog indisponível (' + r.status + ')');
    const j = await r.json();
    return (j.posts || []).map(p => ({
      id: String(p.id || p.slug || p.titulo),
      titulo: p.titulo || '',
      categoria: p.categoria || '',
      texto: p.texto || p.conteudo || p.resumo || '',
      url: p.url || (p.slug ? BLOG_SITE + p.slug : BLOG_SITE)
    })).filter(p => p.titulo);
  }

  // Assunto "Evento" (o badge que o blog mostra no texto)
  const ehEvento = p => norm(p.categoria).includes('evento');

  // Professores ativos cujo nome completo aparece no título ou no texto
  async function professoresCitados(p) {
    const alvo = norm(p.titulo + ' ' + p.texto);
    const profs = await ICM.store.list('usuarios', u => u.ativo && u.papel === 'professor');
    return profs.filter(u => { const n = norm(u.nome); return n.split(' ').length >= 2 && alvo.includes(n); });
  }

  let rodando = false;

  async function sincronizar() {
    const eu = ICM.auth.user();
    if (rodando || !eu || !ICM.auth.can('chat.grupos')) return 0;
    rodando = true;
    try {
      const posts = await buscarPosts();
      const cfg = (await ICM.store.getConfig()) || {};
      const vistos = Array.isArray(cfg.blog_vistos) ? cfg.blog_vistos : null;
      if (!vistos) { await ICM.store.setConfig({ blog_vistos: posts.map(p => p.id) }); return 0; }

      const novos = posts.filter(p => !vistos.includes(p.id)).slice(0, LIMITE_POR_VEZ);
      if (!novos.length) return 0;

      const canais = await ICM.store.list('chat_canais');
      const geral = canais.find(c => c.nome === 'Geral');
      const prof = canais.find(c => c.nome === 'Professores');
      const chat = ICM.api.chat;

      for (const p of novos) {
        const evento = ehEvento(p);
        const cat = p.categoria ? ` · ${p.categoria}` : '';
        try {
          if (geral) await chat.enviar(geral.id, `${evento ? '🎉 Evento no blog' : '📰 Novo post no blog'}: "${p.titulo}"${cat}\n${p.url}`);
        } catch (e) { /* segue para o próximo post */ }

        if (evento) {
          const citados = await professoresCitados(p);
          if (citados.length) {
            for (const prof1 of citados) {
              try { await chat.enviar(chat.idDireto(eu.id, prof1.id), `Olá, ${prof1.nome.split(' ')[0]}! Você é citado(a) no blog, no evento "${p.titulo}": ${p.url}`); } catch (e) { /* */ }
            }
            if (prof) {
              try { await chat.enviar(prof.id, `Professores citados no evento "${p.titulo}": ${citados.map(c => c.nome).join(', ')}.`); } catch (e) { /* */ }
            }
          }
        }
      }

      await ICM.store.setConfig({ blog_vistos: [...vistos, ...novos.map(p => p.id)].slice(-300) });
      return novos.length;
    } finally { rodando = false; }
  }

  ICM.blog = { sincronizar, buscarPosts };
})();
