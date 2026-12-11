/* Portal do voluntário: inscrição pública, escala de turnos, horas lançadas pelo próprio voluntário (aguardam
   aprovação) e certificados. Com banco (Supabase), o portal só fala com funções seguras (supabase/*portal_voluntario.sql),
   que conferem contato + código e devolvem apenas os dados do próprio voluntário. */
(function () {
  const S = () => ICM.store;
  const u = () => ICM.util;
  const H = () => ICM.api._h;
  const need = p => H().need(p);
  const audit = (...a) => H().audit(...a);
  const VKEY = 'n4a_voluntario', VLOCK = 'n4a_lock_vol';
  const digitos = s => String(s || '').replace(/\D/g, '');
  const mesmoContato = (v, c) => { const t = String(c || '').trim().toLowerCase(); const d = digitos(t); return (t.includes('@') && String(v.email || '').toLowerCase() === t) || (d.length >= 10 && digitos(v.telefone).endsWith(d.slice(-10))); };
  // O código de acesso não fica guardado: só o hash (quem lê a ficha do voluntário não vê o código)
  async function hashCodigo(c) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('n4a-vol:' + String(c || '').trim().toUpperCase())); return Array.from(new Uint8Array(b), x => x.toString(16).padStart(2, '0')).join(''); }
  const horasAprovadas = v => (v.horas || []).filter(h => h.status !== 'pendente').reduce((s, h) => s + Number(h.horas || 0), 0);

  function sessao() { try { const s = JSON.parse(sessionStorage.getItem(VKEY) || 'null'); if (!s || Date.now() > s.exp) { sessionStorage.removeItem(VKEY); return null; } return s; } catch (e) { return null; } }
  const cred = () => { const s = sessao(); if (!s) throw new Error('Sessão expirada. Entre novamente.'); return s; };

  // O que o portal mostra: só o próprio voluntário, os turnos futuros (sem nomes de outras pessoas) e os certificados dele
  async function montar(v) {
    const hoje = u().today();
    const escalas = (await S().list('escalas').catch(() => [])).filter(e => e.data >= hoje && e.status !== 'cancelada').sort((a, b) => (a.data + a.inicio).localeCompare(b.data + b.inicio))
      .map(e => ({ id: e.id, data: e.data, inicio: e.inicio, fim: e.fim, atividade: e.atividade, local: e.local || '', vagas: Number(e.vagas || 0), ocupadas: (e.inscritos || []).length, minha: (e.inscritos || []).includes(v.id) }));
    const certificados = (await S().list('certificados').catch(() => [])).filter(c => c.destinatario_tipo === 'voluntario' && c.destinatario_id === v.id && c.status === 'valido');
    return { voluntario: { id: v.id, nome: v.nome, area: v.area || '', status: v.status, termo_assinado: !!v.termo_assinado, horas: (v.horas || []).slice(-30), total: horasAprovadas(v) }, escalas, certificados };
  }

  const portal = {
    link: () => window.ICM_LINK('/voluntario'),
    sessao,
    async login(contato, codigo) {
      if (S().modo === 'supabase') {
        const snap = await S().rpc('voluntario_dados', { p_contato: String(contato || '').trim(), p_codigo: String(codigo || '').trim().toUpperCase() });
        sessionStorage.setItem(VKEY, JSON.stringify({ contato: String(contato).trim(), codigo: String(codigo).trim().toUpperCase(), exp: Date.now() + 30 * 60000 }));
        return snap;
      }
      let lock = {}; try { lock = JSON.parse(localStorage.getItem(VLOCK) || '{}'); } catch (e) { /* */ }
      if (lock.ate && Date.now() < lock.ate) throw new Error('Muitas tentativas. Aguarde alguns minutos.');
      await u().sleep(400);
      const hc = await hashCodigo(codigo);
      const v = (await S().list('voluntarios')).find(x => mesmoContato(x, contato) && x.acesso_portal && x.acesso_portal.hash === hc && x.status !== 'inativo');
      if (!v) { const n = (lock.n || 0) + 1; try { localStorage.setItem(VLOCK, JSON.stringify(n >= 5 ? { n: 0, ate: Date.now() + 5 * 60000 } : { n })); } catch (e) { /* */ } throw new Error('Contato ou código inválidos.'); }
      try { localStorage.removeItem(VLOCK); } catch (e) { /* */ }
      sessionStorage.setItem(VKEY, JSON.stringify({ contato: String(contato).trim(), codigo: String(codigo).trim().toUpperCase(), exp: Date.now() + 30 * 60000 }));
      return montar(v);
    },
    sair() { sessionStorage.removeItem(VKEY); },
    async dados() { const s = cred(); return portal.login(s.contato, s.codigo); },
    async eu() {
      const s = cred();
      const hc = await hashCodigo(s.codigo);
      const v = (await S().list('voluntarios')).find(x => mesmoContato(x, s.contato) && x.acesso_portal && x.acesso_portal.hash === hc);
      if (!v) throw new Error('Sessão expirada. Entre novamente.'); return v;
    },
    // Quero ser voluntário: entra como "candidato" e a coordenação aprova
    async inscrever(d) {
      const nome = String(d.nome || '').trim(), tel = digitos(d.telefone);
      if (nome.split(/\s+/).length < 2) throw new Error('Escreva nome e sobrenome.');
      if (tel.length < 10) throw new Error('Informe um celular com DDD.');
      if (!d.aceite) throw new Error('É preciso concordar com o uso dos dados para a inscrição.');
      const dados = { nome, telefone: d.telefone, email: String(d.email || '').trim(), area: String(d.area || '').trim(), disponibilidade: String(d.disponibilidade || '').trim(), profissao: String(d.profissao || '').trim(), motivacao: String(d.motivacao || '').trim().slice(0, 500) };
      if (S().modo === 'supabase') return S().rpc('voluntario_inscrever', { p: dados });
      const x = await S().insert('voluntarios', { ...dados, cpf: '', nascimento: '', endereco: '', status: 'candidato', origem: 'portal', horas: [], inicio: '', fim: '', termo_assinado: false, criado_em: new Date().toISOString() });
      await S().insert('auditoria', { em: new Date().toISOString(), usuario_id: 'voluntario', usuario_nome: nome, acao: 'inscricao_portal', entidade: 'voluntarios', entidade_id: x.id, resumo: 'Inscrição pelo portal do voluntário' }).catch(() => null);
      return { ok: true };
    },
    async escala(escalaId, entrar) {
      const s = cred();
      if (S().modo === 'supabase') return S().rpc('voluntario_escala', { p_contato: s.contato, p_codigo: s.codigo, p_escala_id: escalaId, p_entrar: !!entrar });
      const v = await portal.eu();
      if (v.status !== 'ativo') throw new Error('Sua inscrição ainda está em análise pela coordenação.');
      const e = await S().get('escalas', escalaId); if (!e) throw new Error('Turno não encontrado.');
      const l = (e.inscritos || []).filter(x => x !== v.id);
      if (entrar) { if (l.length >= Number(e.vagas || 0)) throw new Error('Esse turno já está completo.'); l.push(v.id); }
      await S().update('escalas', escalaId, { inscritos: l });
      return { ok: true };
    },
    async horas(h) {
      const s = cred();
      const n = Number(String(h.horas).replace(',', '.'));
      if (!h.data || h.data > u().today()) throw new Error('Informe uma data até hoje.');
      if (!(n > 0 && n <= 12)) throw new Error('Informe de 0,5 a 12 horas.');
      if (String(h.atividade || '').trim().length < 3) throw new Error('Conte o que você fez.');
      if (S().modo === 'supabase') return S().rpc('voluntario_horas', { p_contato: s.contato, p_codigo: s.codigo, p: { data: h.data, horas: n, atividade: String(h.atividade).trim().slice(0, 200) } });
      const v = await portal.eu();
      if (v.status !== 'ativo') throw new Error('Sua inscrição ainda está em análise pela coordenação.');
      await S().update('voluntarios', v.id, { horas: (v.horas || []).concat([{ id: u().uid('hv_'), data: h.data, horas: n, atividade: String(h.atividade).trim().slice(0, 200), status: 'pendente', origem: 'portal' }]) });
      return { ok: true };
    }
  };

  // ---------- Lado da coordenação ----------
  const escalas = {
    async list() { return (await S().list('escalas').catch(() => [])).sort((a, b) => (a.data + a.inicio).localeCompare(b.data + b.inicio)); },
    async save(e) {
      need('voluntarios.gerir');
      if (!e.data || !e.inicio || !String(e.atividade || '').trim()) throw new Error('Data, horário e atividade são obrigatórios.');
      const x = e.id ? await S().update('escalas', e.id, e) : await S().insert('escalas', { inscritos: [], status: 'aberta', ...e, vagas: Number(e.vagas || 1) });
      await audit(e.id ? 'editar' : 'criar', 'escalas', x.id, `Turno de voluntariado ${x.data} ${x.inicio} — ${x.atividade}`); return x;
    },
    async remove(id) { need('voluntarios.gerir'); await S().remove('escalas', id); await audit('excluir', 'escalas', id, 'Turno de voluntariado excluído'); }
  };

  function novoCodigo() { const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; const b = new Uint8Array(8); crypto.getRandomValues(b); const c = Array.from(b, x => a[x % a.length]).join(''); return c.slice(0, 4) + '-' + c.slice(4); }

  Object.assign(ICM.api.voluntarios, {
    async gerarCodigo(id) {
      need('voluntarios.gerir');
      const v = await S().get('voluntarios', id); const codigo = novoCodigo();
      await S().update('voluntarios', id, { acesso_portal: { hash: await hashCodigo(codigo), gerado_em: u().today() } });
      await audit('editar', 'voluntarios', id, `Novo código do Portal do Voluntário — ${v.nome}`); return codigo;
    },
    async aprovar(id) {
      need('voluntarios.gerir');
      const v = await S().get('voluntarios', id);
      const codigo = novoCodigo();
      const x = await S().update('voluntarios', id, { status: 'ativo', inicio: v.inicio || u().today(), acesso_portal: { hash: await hashCodigo(codigo), gerado_em: u().today() } });
      await audit('editar', 'voluntarios', id, `Inscrição aprovada — ${v.nome}`); return { ...x, codigo };
    },
    async aprovarHoras(id, hid, ok = true) {
      need('voluntarios.gerir');
      const v = await S().get('voluntarios', id);
      const horas = ok ? (v.horas || []).map(h => h.id === hid ? { ...h, status: 'aprovada' } : h) : (v.horas || []).filter(h => h.id !== hid);
      await S().update('voluntarios', id, { horas });
      await audit('editar', 'voluntarios', id, `${ok ? 'Aprovou' : 'Recusou'} horas lançadas pelo portal — ${v.nome}`);
    },
    // Certificado automático do ano: para quem doou horas e ainda não tem certificado do ano
    async certificadosDoAno(ano) {
      need('certificados.emitir');
      const vs = (await S().list('voluntarios')).filter(v => v.status !== 'candidato');
      const certs = await S().list('certificados');
      const lista = [];
      for (const v of vs) {
        const h = (v.horas || []).filter(x => x.data.startsWith(ano) && x.status !== 'pendente').reduce((s, x) => s + Number(x.horas || 0), 0);
        const ja = certs.some(c => c.destinatario_tipo === 'voluntario' && c.destinatario_id === v.id && c.status === 'valido' && String(c.data_emissao).startsWith(ano) && c.tipo === 'voluntariado');
        if (h >= 1 && !ja) lista.push({ tipo: 'voluntariado', destinatario_tipo: 'voluntario', destinatario_id: v.id, nome: v.nome, titulo: `Trabalho voluntário — ${ano}`, descricao: `atuou como voluntário(a)${v.area ? ` em ${v.area.toLowerCase()}` : ' na instituição'}`, carga_horaria: Math.round(h) });
      }
      if (!lista.length) return [];
      return ICM.api.certificados.emitir(lista);
    }
  });

  ICM.api.voluntariado = portal;
  ICM.api.escalas = escalas;
})();
