/* Relatórios de gestão: estoque (posição, consumo por projeto, uniformes), equipe (quadro e escala)
   e comprovante de assinatura digital. Usam o mesmo motor animado de ICM.reports. */
(function () {
  const U = () => ICM.util;
  const h = () => ICM.reports.h;
  const api = () => ICM.api;
  const esc = s => U().esc(s);
  const R$ = v => U().money(v);
  const hoje = () => U().today();
  const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
  const periodo = (F, ano) => `<div class="grid grid-2">${F({ name: 'de', label: 'De', type: 'date', value: `${ano}-01-01` })}${F({ name: 'ate', label: 'Até', type: 'date', value: hoje() })}</div>`;

  // ---------------- Estoque ----------------
  ICM.reports.register('estoque_posicao', {
    title: 'Posição de estoque',
    steps: ['Lendo itens', 'Calculando saldos', 'Somando valores', 'Montando documento'],
    form: async F => F({ name: 'categoria', label: 'Categoria', type: 'select', options: [['', 'Todas'], ...Object.entries(ICM.C.CATEGORIAS_ESTOQUE).map(([k, v]) => [k, v.nome])] }),
    build: async ({ categoria }) => {
      const { sec, head, kpis, table, signs } = h();
      const itens = await api().estoque.itens({ categoria: categoria || undefined });
      const valor = itens.reduce((s, i) => s + i.saldo * (i.custo_medio || 0), 0);
      const repor = itens.filter(i => i.abaixo);
      let html = head('Posição de Estoque', `${categoria ? ICM.C.CATEGORIAS_ESTOQUE[categoria].nome : 'Todos os itens'} — posição em ${U().fmtDate(hoje())}`);
      html += kpis([[itens.length, 'Itens cadastrados'], [U().num(itens.reduce((s, i) => s + i.saldo, 0)), 'Unidades em estoque'], [R$(valor).replace(/,00$/, ''), 'Valor em estoque'], [repor.length, 'Itens a repor']]);
      if (repor.length) html += sec(`<h2>Itens a repor</h2>${table([{ t: 'Código' }, { t: 'Item' }, { t: 'Saldo', c: 1 }, { t: 'Mínimo', c: 1 }, { t: 'Local' }], repor.map(i => [i.codigo, `${i.nome}${i.variacao ? ' — ' + i.variacao : ''}`, `${U().num(i.saldo)} ${i.unidade}`, `${i.estoque_minimo} ${i.unidade}`, i.local || '']))}`);
      Object.entries(ICM.C.CATEGORIAS_ESTOQUE).forEach(([k, c]) => {
        const l = itens.filter(i => i.categoria === k); if (!l.length) return;
        html += sec(`<h2>${esc(c.nome)}</h2>${table([{ t: 'Código' }, { t: 'Item' }, { t: 'Local' }, { t: 'Saldo', c: 1 }, { t: 'Custo médio', c: 1 }, { t: 'Valor', c: 1 }], l.map(i => [i.codigo, `${i.nome}${i.variacao ? ' — ' + i.variacao : ''}`, i.local || '', `${U().num(i.saldo)} ${i.unidade}`, i.custo_medio ? R$(i.custo_medio) : '—', i.custo_medio ? R$(i.saldo * i.custo_medio) : '—']))}`);
      });
      html += signs('Responsável pelo almoxarifado', 'Coordenação');
      return { title: 'Posição de estoque', html, file: `posicao-estoque-${hoje()}` };
    }
  });

  ICM.reports.register('estoque_consumo', {
    title: 'Consumo por projeto',
    steps: ['Lendo saídas do período', 'Agrupando por projeto', 'Calculando valores', 'Montando documento'],
    form: async (F, { ano, optsP }) => F({ name: 'projeto_id', label: 'Projeto', type: 'select', options: [['', 'Todos os projetos'], ...optsP] }) + periodo(F, ano),
    build: async ({ projeto_id, de, ate }) => {
      const { sec, head, kpis, table, signs, declaracao } = h();
      de = de || `${hoje().slice(0, 4)}-01-01`; ate = ate || hoje();
      const itens = await api().estoque.itens();
      const custo = id => (itens.find(i => i.id === id) || {}).custo_medio || 0;
      const saidas = (await api().estoque.movimentos({ de, ate, tipo: 'saida' })).filter(m => !projeto_id || m.projeto_id === projeto_id);
      const projetos = await api().projetos.list();
      const grupos = [...new Set(saidas.map(m => m.projeto_id || ''))];
      const total = saidas.reduce((s, m) => s + m.quantidade * custo(m.item_id), 0);
      let html = head('Consumo de Materiais por Projeto', `${projeto_id ? (projetos.find(p => p.id === projeto_id) || {}).nome : 'Todos os projetos'} — ${U().fmtDate(de)} a ${U().fmtDate(ate)}`);
      html += kpis([[saidas.length, 'Saídas registradas'], [U().num(saidas.reduce((s, m) => s + m.quantidade, 0)), 'Unidades entregues'], [grupos.filter(Boolean).length, 'Projetos atendidos'], [R$(total).replace(/,00$/, ''), 'Valor consumido']]);
      grupos.forEach(pid => {
        const p = projetos.find(x => x.id === pid); const l = saidas.filter(m => (m.projeto_id || '') === pid);
        const tot = l.reduce((s, m) => s + m.quantidade * custo(m.item_id), 0);
        html += sec(`<h2>${esc(p ? p.nome : 'Uso institucional')}</h2>${p ? `<p style="font-size:11px;color:#5b6788">${esc(p.financiador || '')}${p.numero_termo ? ' · ' + esc(p.numero_termo) : ''}</p>` : ''}
          ${table([{ t: 'Data' }, { t: 'Item' }, { t: 'Qtd.', c: 1 }, { t: 'Destinatário' }, { t: 'Valor', c: 1 }], l.map(m => [U().fmtDate(m.data), `${m.item.nome}${m.item.variacao ? ' — ' + m.item.variacao : ''}`, `${m.quantidade} ${m.item.unidade || ''}`, m.destinatario || '', custo(m.item_id) ? R$(m.quantidade * custo(m.item_id)) : '—']))}
          <p style="text-align:right;font-weight:800">Total do projeto: ${esc(R$(tot))}</p>`);
      });
      if (!saidas.length) html += sec('<p>Nenhuma saída de estoque no período.</p>');
      html += declaracao() + signs('Responsável pelo almoxarifado', 'Coordenação');
      return { title: 'Consumo por projeto', html, file: `consumo-estoque-${de}-${ate}` };
    }
  });

  ICM.reports.register('estoque_uniformes', {
    title: 'Entrega de uniformes',
    steps: ['Lendo entregas', 'Vinculando alunos', 'Montando lista de recebimento'],
    form: async (F, { ano }) => periodo(F, ano),
    build: async ({ de, ate }) => {
      const { sec, head, kpis, table, signs } = h();
      de = de || `${hoje().slice(0, 4)}-01-01`; ate = ate || hoje();
      const saidas = (await api().estoque.movimentos({ de, ate, tipo: 'saida' })).filter(m => m.item.categoria === 'uniforme');
      const alunos = await api().raw('alunos');
      const nome = m => { const a = alunos.find(x => x.id === m.aluno_id); return a ? `${a.nome} (${a.matricula})` : (m.destinatario || '—'); };
      let html = head('Entrega de Uniformes', `${U().fmtDate(de)} a ${U().fmtDate(ate)}`);
      html += kpis([[saidas.length, 'Entregas'], [U().num(saidas.reduce((s, m) => s + m.quantidade, 0)), 'Peças entregues'], [new Set(saidas.map(m => m.aluno_id).filter(Boolean)).size, 'Alunos atendidos'], [new Set(saidas.map(m => m.item_id)).size, 'Modelos/tamanhos']]);
      html += sec(table([{ t: 'Data' }, { t: 'Aluno(a) / destinatário' }, { t: 'Peça' }, { t: 'Tamanho' }, { t: 'Qtd.', c: 1 }, { t: 'Assinatura de recebimento' }], saidas.sort((a, b) => a.data.localeCompare(b.data)).map(m => [U().fmtDate(m.data), nome(m), m.item.nome, m.item.variacao || '', m.quantidade, { html: '<span style="display:inline-block;width:150px;border-bottom:1px solid #1a2140">&nbsp;</span>' }])));
      html += signs('Responsável pela entrega', 'Coordenação');
      return { title: 'Entrega de uniformes', html, file: `uniformes-${de}-${ate}` };
    }
  });

  // ---------------- Equipe ----------------
  ICM.reports.register('equipe_quadro', {
    title: 'Quadro da equipe',
    steps: ['Lendo equipe', 'Conferindo contratos e documentos', 'Montando quadro'],
    build: async () => {
      const { sec, head, kpis, table, signs } = h();
      const l = (await api().equipe.list()).filter(p => p.status !== 'desligado');
      const projetos = await api().projetos.list();
      const salarios = ICM.auth.can('equipe.salarios');
      const comAlerta = l.filter(p => p.alertas.length);
      let html = head('Quadro da Equipe', `Posição em ${U().fmtDate(hoje())}`);
      html += kpis([[l.length, 'Profissionais ativos'], [Object.keys(ICM.C.VINCULOS).filter(k => l.some(p => p.vinculo === k)).length, 'Tipos de vínculo'], [U().num(l.reduce((s, p) => s + Number((p.contrato || {}).carga_semanal || 0), 0)) + 'h', 'Carga horária semanal'], [comAlerta.length, 'Com pendências']]);
      html += sec(`<h2>Profissionais</h2>${table([{ t: 'Nome' }, { t: 'Cargo' }, { t: 'Vínculo' }, { t: 'Admissão' }, { t: 'Carga/sem.', c: 1 }, { t: 'Projetos' }, ...(salarios ? [{ t: 'Remuneração', c: 1 }] : [])],
        l.map(p => [p.nome, p.cargo, ICM.C.VINCULOS[p.vinculo] || p.vinculo || '', p.admissao ? U().fmtDate(p.admissao) : '', (p.contrato || {}).carga_semanal ? (p.contrato.carga_semanal + 'h') : '', (p.projeto_ids || []).map(id => (projetos.find(x => x.id === id) || {}).nome).filter(Boolean).join(', '), ...(salarios ? [(p.contrato || {}).remuneracao ? R$(p.contrato.remuneracao) : '—'] : [])]))}`);
      const rateio = projetos.map(pr => ({ pr, n: l.filter(p => (p.projeto_ids || []).includes(pr.id)) })).filter(x => x.n.length);
      if (rateio.length) html += sec(`<h2>Equipe por projeto</h2>${table([{ t: 'Projeto' }, { t: 'Profissionais' }], rateio.map(x => [x.pr.nome, x.n.map(p => `${p.nome} (${p.cargo})`).join(', ')]))}`);
      if (comAlerta.length) html += sec(`<h2>Pendências de contrato e documentos</h2>${table([{ t: 'Profissional' }, { t: 'Pendência' }], comAlerta.flatMap(p => p.alertas.map(a => [p.nome, { html: `<span class="tag ${a.nivel === 'danger' ? 'danger' : 'warn'}">${esc(a.txt)}</span>` }])))}`);
      html += signs('Recursos humanos', 'Direção');
      return { title: 'Quadro da equipe', html, file: `quadro-equipe-${hoje()}` };
    }
  });

  ICM.reports.register('equipe_escala', {
    title: 'Escala da semana',
    steps: ['Lendo turnos', 'Incluindo aulas das turmas', 'Montando escala'],
    build: async () => {
      const { sec, head, table, signs } = h();
      const esc2 = await api().equipe.escalaSemana();
      let html = head('Escala Semanal da Equipe', `Válida a partir de ${U().fmtDate(hoje())}`);
      [1, 2, 3, 4, 5, 6, 0].forEach(d => {
        const l = esc2.filter(x => x.dia === d); if (!l.length) return;
        html += sec(`<h2>${DIAS[d]}</h2>${table([{ t: 'Horário' }, { t: 'Profissional' }, { t: 'Cargo' }, { t: 'Atividade' }, { t: 'Local' }], l.map(x => [`${x.inicio}–${x.fim}`, x.pessoa, x.cargo, x.atividade || '', x.local || '']))}`);
      });
      if (!esc2.length) html += sec('<p>Nenhum turno cadastrado.</p>');
      html += signs('Coordenação', 'Direção');
      return { title: 'Escala da semana', html, file: `escala-equipe-${hoje()}` };
    }
  });

  // Declaração de tempo de serviço: sai direto da ficha do colaborador (aba Tempo de serviço)
  ICM.reports.register('equipe_declaracao', {
    title: 'Declaração de tempo de serviço',
    steps: ['Lendo o histórico do colaborador', 'Somando os períodos', 'Montando a declaração'],
    build: async ({ id }) => {
      const { sec, head, table, signs } = h();
      const p = await api().equipe.get(id);
      if (!p) throw new Error('Colaborador não encontrado.');
      const t = api().equipe.tempoServico(p);
      if (t.incompleto) throw new Error(`Informe a data de desligamento de ${p.nome} antes de emitir a declaração.`);
      const ext = `${t.anos} ano(s), ${t.meses} mês(es) e ${t.dias} dia(s)`;
      const cpf = p.cpf ? `, portador(a) do CPF ${U().maskCPF(p.cpf)},` : '';
      const fimTexto = x => x.atual ? `Até ${U().fmtDate(hoje())}` : U().fmtDate(x.fim);
      let html = head('Declaração de Tempo de Serviço', `${p.nome} — emitida em ${U().fmtDate(hoje())}`);
      html += sec(`<p style="font-size:12.5px;line-height:1.6">Declaramos, para os devidos fins, que <b>${esc(p.nome)}</b>${cpf} prestou serviços ao Instituto das Montanhas, nas funções e períodos abaixo, totalizando <b>${esc(ext)}</b> de tempo de serviço.</p>`);
      html += sec(table([{ t: 'Função' }, { t: 'Vínculo' }, { t: 'Início' }, { t: 'Término' }], t.lista.map(x => [x.cargo || '—', ICM.C.VINCULOS[x.vinculo] || x.vinculo || '—', U().fmtDate(x.inicio), fimTexto(x)])));
      html += sec(`<p style="font-size:11px;color:#3a4669">O tempo é contado em dias corridos, de data a data. Quando há mais de um período, os que se sobrepõem são contados uma única vez.</p>`);
      html += signs('Recursos humanos', 'Direção');
      return { title: `Declaração — ${p.nome}`, html, file: `declaracao-tempo-servico-${p.id}` };
    }
  });

  // Contrato preenchido a partir de um modelo (Equipe → Modelos de contrato). Só a direção gera: a remuneração é restrita.
  ICM.reports.register('equipe_contrato', {
    title: 'Contrato',
    steps: ['Lendo o cadastro', 'Preenchendo o modelo', 'Montando o contrato'],
    build: async ({ id, modelo_id, extra, soCampos, soDoc }) => {
      const { sec, head, signs } = h();
      if (!ICM.auth.can('equipe.salarios')) throw new Error('Gerar o contrato é função da direção (a remuneração é restrita).');
      const p = await api().equipe.get(id);
      if (!p) throw new Error('Colaborador não encontrado.');
      const modelos = await api().equipe.modelosContrato();
      const m = modelos.find(x => x.id === modelo_id) || modelos[0];
      if (!m) throw new Error('Cadastre um modelo em Equipe → Modelos de contrato.');
      const c = p.contrato || {};
      const VAZIO = '______________________';
      const ok = v => v != null && String(v).trim() !== '';
      const projetos = (await api().projetos.list()).filter(x => (p.projeto_ids || []).includes(x.id)).map(x => x.nome).join(', ') || '—';
      const cpfFmt = v => { const d = String(v || '').replace(/\D/g, ''); return d.length === 11 ? d.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4') : (d ? String(v) : ''); };
      const cnpjFmt = v => { const d = String(v || '').replace(/\D/g, ''); return d.length === 14 ? d.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5') : (d ? String(v) : ''); };
      const cpf = cpfFmt(p.cpf);
      // Representante legal do Instituto: mandato vigente de presidente (Governança)
      let rep = null;
      try { rep = (await api().governanca.mandatos()).find(x => x.orgao === 'diretoria' && /presid/i.test(x.cargo || '') && !/vice/i.test(x.cargo || '') && x.status !== 'encerrado'); } catch (e) { rep = null; }
      // Turmas do professor (pelo login vinculado ao cadastro)
      const turmas = p.usuario_id ? (await api().turmas.list()).filter(t => t.professor_id === p.usuario_id && t.status !== 'encerrada') : [];
      const nomeDia = d => (DIAS[d] || '').toLowerCase();
      const diasTxt = ds => { const l = [...new Set(ds || [])].sort((x, y) => ((x + 6) % 7) - ((y + 6) % 7)).map(d => nomeDia(d) + (d === 0 || d === 6 ? '' : '-feira')); return l.length > 1 ? l.slice(0, -1).join(', ') + ' e ' + l[l.length - 1] : (l[0] || ''); };
      const minutos = t => { const [h1, m1] = String(t.inicio || '').split(':').map(Number), [h2, m2] = String(t.fim || '').split(':').map(Number); const v = (h2 * 60 + m2) - (h1 * 60 + m1); return v > 0 ? v : 0; };
      const durTxt = m => m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, '0') : ''}` : `${m} min`;
      const turmasTxt = turmas.map((t, i) => `Turma ${i + 1}: ${t.nome}${t.modalidade ? ' (' + t.modalidade + ')' : ''}${t.faixa ? ', ' + t.faixa : ''}${(t.dias || []).length ? ', ' + diasTxt(t.dias) : ''}${t.inicio && t.fim ? ', das ' + t.inicio + ' às ' + t.fim : ''}${t.local ? ', ' + t.local : ''}.`).join('\n');
      const semana = turmas.reduce((s, t) => s + (t.dias || []).length, 0);
      const durs = [...new Set(turmas.map(minutos).filter(Boolean))];
      // Vigência em meses (de data a data) e valor total estimado
      const ini = c.inicio || p.admissao, fim = c.fim;
      let meses = 0;
      if (ini && fim) { const a = U().parseD(ini), b = U().parseD(fim); if (a && b) { meses = (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth()) + (b.getDate() >= a.getDate() - 1 ? 1 : 0); if (meses < 1) meses = 1; } }
      const EXT = ['', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze', 'catorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove', 'vinte', 'vinte e um', 'vinte e dois', 'vinte e três', 'vinte e quatro'];
      const emp = p.empresa || {}, bc = p.banco || {};
      const campos = {
        nome: p.nome, cpf: cpf || VAZIO,
        cargo: p.cargo || '', vinculo: ICM.C.VINCULOS[p.vinculo] || p.vinculo || '', projetos,
        inicio: ini ? U().fmtDateLong(ini) : VAZIO, termino: fim ? U().fmtDateLong(fim) : 'prazo indeterminado',
        vigencia_meses: meses ? `${meses} (${EXT[meses] || meses}) ${meses === 1 ? 'mês' : 'meses'}` : '12 (doze) meses',
        carga: c.carga_semanal ? `${c.carga_semanal} horas` : 'a combinar',
        remuneracao: c.remuneracao != null ? U().money(c.remuneracao) : 'a combinar',
        valor_total: c.remuneracao != null && meses ? `${U().money(c.remuneracao * meses)} (${meses} ${meses === 1 ? 'mês' : 'meses'})` : 'a combinar',
        data: U().fmtDateLong(hoje()), instituicao: ICM.C.ORG.nome,
        contratante_razao: (ICM.C.ORG.razao || ICM.C.ORG.nome).toUpperCase(), contratante_cnpj: ICM.C.ORG.cnpj || VAZIO, contratante_endereco: ICM.C.ORG.endereco || VAZIO,
        representante: rep ? rep.nome : VAZIO, representante_cpf: rep && ok(rep.cpf) ? cpfFmt(rep.cpf) : VAZIO,
        representante_estado_civil: rep && ok(rep.estado_civil) ? rep.estado_civil : '______________ (estado civil)', representante_profissao: rep && ok(rep.profissao) ? rep.profissao : '______________ (profissão)',
        empresa_razao: ok(emp.razao) ? emp.razao : VAZIO, empresa_cnpj: ok(emp.cnpj) ? cnpjFmt(emp.cnpj) : VAZIO, empresa_endereco: ok(emp.endereco) ? emp.endereco : VAZIO,
        banco: ok(bc.banco) ? bc.banco : VAZIO, agencia: ok(bc.agencia) ? bc.agencia : VAZIO, conta: ok(bc.conta) ? bc.conta + (bc.tipo_conta && ICM.C.TIPOS_CONTA[bc.tipo_conta] ? ' (' + ICM.C.TIPOS_CONTA[bc.tipo_conta] + ')' : '') : VAZIO,
        pix: ok(bc.pix) ? bc.pix + (bc.tipo_pix && ICM.C.TIPOS_PIX[bc.tipo_pix] ? ' (' + ICM.C.TIPOS_PIX[bc.tipo_pix] + ')' : '') : VAZIO,
        turmas: turmasTxt || 'Turma 1: ______________________\nTurma 2: ______________________\nTurma 3: ______________________',
        instrumento: [...new Set(turmas.map(t => t.modalidade).filter(Boolean))].join(', ') || p.cargo || VAZIO,
        modalidade: turmas.length ? 'coletiva' : '______________ (individual / coletiva)',
        locais: [...new Set(turmas.map(t => t.local).filter(Boolean))].join('; ') || VAZIO,
        dias_semana: turmas.some(t => (t.dias || []).length) ? diasTxt(turmas.flatMap(t => t.dias || [])) : VAZIO,
        duracao: durs.length ? durs.map(durTxt).join(' ou ') + ' por aula' : VAZIO,
        cref: ok(p.cref) ? p.cref : VAZIO,
        testemunha1_nome: VAZIO, testemunha1_cpf: VAZIO, testemunha2_nome: VAZIO, testemunha2_cpf: VAZIO,
        nf_prazo: 'até o dia 10 do mês seguinte ao da prestação dos serviços', pagamento_prazo: 'dia 15 do mês seguinte ao da prestação dos serviços',
        qtd_aulas: semana ? `${semana} ${semana === 1 ? 'aula' : 'aulas'} por semana (cerca de ${Math.round(semana * 4.3)} por mês)` : VAZIO
      };
      // O que a direção digitou antes de gerar (tela "Gerar contrato") vale por cima do que veio do sistema
      Object.entries(extra || {}).forEach(([k, v]) => { if (v != null && String(v).trim() !== '') campos[k] = /cpf$/.test(k) ? cpfFmt(v) : /cnpj$/.test(k) ? cnpjFmt(v) : String(v).trim(); });
      if (soCampos) return { campos, modelo: m, vazio: VAZIO };
      const texto = String(m.texto || '').replace(/\{(\w+)\}/g, (_, k) => campos[k] != null ? campos[k] : `{${k}}`);
      const P = 'font-size:12.5px;line-height:1.6;margin:0 0 8px;text-align:justify';
      const paras = texto.split('\n').map(l => {
        const t = l.trim();
        if (!t) return '<p style="margin:0 0 4px">&nbsp;</p>';
        if (t === '---') return '<div style="break-before:page;page-break-before:always"></div>';
        if (t.startsWith('## ')) return `<p style="font-size:14px;font-weight:800;text-align:center;margin:0 0 8px">${esc(t.slice(3))}</p>`;
        if (/[A-ZÁ-Ú]/.test(t) && t === t.toUpperCase()) return `<p style="${P};font-weight:800;text-align:left">${esc(t)}</p>`;
        return `<p style="${P}">${esc(t)}</p>`;
      }).join('');
      if (soDoc) return { doc: `<div class="contrato-doc">${paras}</div>`, titulo: m.nome, modelo_id: m.id };
      let html = head(m.nome, `${p.nome} — ${campos.vinculo}`);
      html += sec(paras);
      if (m.assinaturas !== false) html += signs(`${p.nome} — Contratado(a)`, `${ICM.C.ORG.nome} — Direção`);
      return { title: `Contrato — ${p.nome}`, html, file: `contrato-${p.id}` };
    }
  });

  // ---------------- Comprovante de assinatura digital ----------------
  ICM.reports.register('assinatura_comprovante', {
    title: 'Comprovante de assinatura',
    steps: ['Lendo documento assinado', 'Conferindo integridade (hash)', 'Montando comprovante'],
    build: async ({ id }) => {
      const { sec, head, meta } = h();
      const x = (await api().raw('assinaturas')).find(s => s.id === id) || (ICM.auth.can('equipe.salarios') ? (await api().raw('contratos_assinatura')).find(s => s.id === id) : null);
      if (!x) throw new Error('Assinatura não encontrada.');
      const a = (x.equipe_id ? await api().equipe.get(x.equipe_id) : x.voluntario_id ? await api().voluntarios.get(x.voluntario_id) : await api().alunos.get(x.aluno_id)) || {};
      const titulo = x.equipe_id ? (x.titulo || 'Contrato') : (ICM.C.DOCS_ASSINATURA[x.tipo] || 'Documento');
      const conferido = x.doc_html && x.doc_hash ? (await U().sha256(x.doc_html)) === x.doc_hash : false;
      let html = head('Comprovante de Assinatura Eletrônica', `${titulo} — ${a.nome || ''}`);
      html += meta([['Documento', titulo], x.equipe_id ? ['Contratado(a)', a.nome || ''] : x.voluntario_id ? ['Voluntário(a)', a.nome || ''] : ['Aluno(a)', `${a.nome || ''} (${a.matricula || ''})`], ['Situação', x.status === 'assinado' ? 'Assinado' : x.status === 'recusado' ? 'Recusado' : x.status], ['Solicitado em', U().fmtDate(x.solicitado_em)],
        ['Assinado por', x.signatario_nome || '—'], ['CPF do signatário', x.signatario_cpf ? U().maskCPF(x.signatario_cpf) : '—'], ['Data e hora', x.assinado_em ? new Date(x.assinado_em).toLocaleString('pt-BR') : (x.recusado_em ? 'Recusado em ' + new Date(x.recusado_em).toLocaleString('pt-BR') : '—')], ['Dispositivo', (x.user_agent || '—').slice(0, 90)]]);
      if (x.status === 'recusado') html += sec(`<h2>Recusa</h2><p>${esc(x.motivo_recusa || 'Sem motivo informado.')}</p>`);
      if (x.doc_html) html += sec(`<h2>Texto assinado</h2><div style="border:1px solid #dbe5fb;border-radius:8px;padding:12px;font-size:11.5px">${x.doc_html}</div>`);
      if (x.assinatura_img) html += sec(`<h2>Assinatura</h2><img src="${esc(x.assinatura_img)}" alt="Assinatura" style="max-height:110px;border-bottom:1px solid #1a2140">`);
      if (x.doc_hash) html += sec(`<h2>Integridade</h2><p style="font-size:11px">Código do documento (SHA-256): <span class="hash" style="word-break:break-all">${esc(x.doc_hash)}</span><br>${conferido ? '<b style="color:#047857">✔ Conferido: o texto acima é exatamente o que foi assinado.</b>' : '<b style="color:#b91c1c">Atenção: não foi possível conferir a integridade do texto.</b>'}</p>
        <p style="font-size:11px;color:#3a4669">Assinatura eletrônica simples (Lei 14.063/2020, art. 4º, I), realizada por link individual enviado ao responsável, com identificação por nome e CPF, registro de data, hora e dispositivo e trilha de auditoria no ICM Sistema.</p>`);
      return { title: `Comprovante — ${titulo}`, html, file: `comprovante-assinatura-${x.id}` };
    }
  });

  // ---------------- Declaração de matrícula do aluno (turmas, dias/horários e assiduidade) ----------------
  ICM.reports.register('aluno_declaracao_matricula', {
    title: 'Declaração de matrícula',
    steps: ['Lendo matrículas e turmas', 'Calculando a assiduidade', 'Montando a declaração'],
    build: async ({ aluno_id }) => {
      const { sec, head, table, signs } = h();
      const a = await api().alunos.get(aluno_id);
      if (!a) throw new Error('Aluno não encontrado.');
      const ativas = (await api().alunos.turmas(aluno_id)).filter(m => m.status === 'ativo' && m.turma && m.turma.id);
      if (!ativas.length) throw new Error(`${a.nome} não está matriculado(a) em nenhuma turma ativa.`);
      const freq = await api().alunos.frequencia(aluno_id);
      const usuarios = await api().raw('usuarios');
      const hojeIso = U().today();
      const linhas = ativas.map(m => {
        const f = freq.find(x => x.turma && x.turma.id === m.turma.id) || { P: 0, F: 0, J: 0, total: 0, freq: null };
        const prof = usuarios.find(u => u.id === m.turma.professor_id) || {};
        return [m.turma.nome, m.projeto && m.projeto.nome || '—', prof.nome || 'a definir', ICM.pages._diasTxt(m.turma.dias || []), `${m.turma.inicio || ''}–${m.turma.fim || ''}`, U().fmtDate(m.entrada), f.P, f.F, f.J, f.total, f.freq === null || f.freq === undefined ? '—' : f.freq + '%'];
      });
      let html = head('Declaração de Matrícula', `${a.nome} — emitida em ${U().fmtDate(hojeIso)}`);
      html += sec(`<p style="font-size:12.5px;line-height:1.6">Declaramos, para os devidos fins, que <b>${esc(a.nome)}</b>, nascido(a) em ${esc(U().fmtDate(a.nascimento))}, matrícula <b>${esc(a.matricula)}</b>, está matriculado(a) no Instituto Cultural das Montanhas nas turmas abaixo, com a assiduidade registrada até ${esc(U().fmtDate(hojeIso))}.</p>`);
      html += sec(`<h2>Turmas e assiduidade</h2>${table([{ t: 'Turma' }, { t: 'Projeto' }, { t: 'Professor(a)' }, { t: 'Dias' }, { t: 'Horário' }, { t: 'Entrada' }, { t: 'Pres.', c: 1 }, { t: 'Faltas', c: 1 }, { t: 'Just.', c: 1 }, { t: 'Aulas', c: 1 }, { t: 'Frequência', c: 1 }], linhas)}`);
      html += sec(`<p style="font-size:10.5px;color:#3a4669">Assiduidade: presenças (P) e justificadas (J) sobre o total de aulas realizadas em cada turma. Não considera aulas planejadas.</p>`);
      html += signs('Secretaria', 'Coordenação');
      return { title: `Declaração de matrícula — ${a.nome}`, html, file: `declaracao-matricula-${a.matricula}` };
    }
  });
})();
