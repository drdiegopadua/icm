/* Painel do conselho: evolução trimestral (atendidos, frequência, evasão, custo por aluno, horas de aula
   e de voluntariado), com leitura automática do que melhorou ou piorou e versão para imprimir na reunião. */
(function () {
  ICM.pages = ICM.pages || {};
  const I = (n, s) => ICM.icon(n, s);
  const { esc, num, money } = ICM.util;
  const S = () => ICM.store;

  const TRI = (ano, t) => ({ ano, t, de: `${ano}-${String(t * 3 - 2).padStart(2, '0')}-01`, ate: `${ano}-${String(t * 3).padStart(2, '0')}-${t === 1 || t === 4 ? 31 : 30}`, nome: `${t}º tri/${String(ano).slice(2)}` + (ICM.util.today() <= `${ano}-${String(t * 3).padStart(2, '0')}-31` && ICM.util.today() >= `${ano}-${String(t * 3 - 2).padStart(2, '0')}-01` ? ' (parcial)' : '') });
  // Tira os trimestres do começo sem nenhuma aula registrada (antes de a organização usar o sistema)
  const comDados = l => { const i = l.findIndex(q => q.aulas > 0); return i < 0 ? l.slice(-1) : l.slice(Math.min(i, l.length - 1)); };
  function ultimos(n) {
    const hoje = ICM.util.today(); let ano = Number(hoje.slice(0, 4)), t = Math.ceil(Number(hoje.slice(5, 7)) / 3);
    const l = [];
    for (let i = 0; i < n; i++) { l.unshift(TRI(ano, t)); t--; if (!t) { t = 4; ano--; } }
    return l;
  }

  async function indicadores(q) {
    const dentro = d => d && d >= q.de && d <= q.ate;
    const aulas = await S().list('aulas', a => a.status === 'realizada' && dentro(a.data));
    const atend = new Set(); let P = 0, T = 0;
    aulas.forEach(a => Object.entries(a.presencas || {}).forEach(([id, v]) => { atend.add(id); T++; if (v !== 'F') P++; }));
    const saidas = await S().list('matriculas', m => m.status === 'saiu' && dentro(m.saida) && !/conclu/i.test(m.motivo_saida || ''));
    const evadidos = new Set(saidas.map(m => m.aluno_id)).size;
    const lan = await S().list('fin_lancamentos', l => dentro(l.data)).catch(() => []);
    const despesa = lan.filter(l => l.tipo === 'despesa' && l.status === 'pago').reduce((s, l) => s + Number(l.valor || 0), 0);
    const receita = lan.filter(l => l.tipo === 'receita' && ['recebido', 'pago'].includes(l.status)).reduce((s, l) => s + Number(l.valor || 0), 0);
    const vol = await S().list('voluntarios').catch(() => []);
    const horasVol = vol.reduce((s, v) => s + (v.horas || []).filter(h => dentro(h.data) && h.status !== 'pendente').reduce((x, h) => x + Number(h.horas || 0), 0), 0);
    const n = atend.size;
    return {
      ...q, atendidos: n, freq: T ? Math.round(P / T * 100) : null, evasao: n ? Math.round(evadidos / n * 1000) / 10 : null, evadidos,
      custo: n && despesa ? Math.round(despesa / n) : null, despesa, receita, aulas: aulas.length, horasAula: Math.round(aulas.reduce((s, a) => s + Number(a.horas || 0), 0)), horasVol: Math.round(horasVol)
    };
  }

  // O que mostrar e como ler cada número (melhor = sobe ou desce)
  const LINHAS = [
    ['atendidos', 'Atendidos no trimestre', v => num(v), 'sobe', 'crianças e jovens com pelo menos uma aula registrada'],
    ['freq', 'Frequência média', v => v == null ? '—' : v + '%', 'sobe', 'presenças ÷ chamadas feitas'],
    ['evasao', 'Evasão', v => v == null ? '—' : String(v).replace('.', ',') + '%', 'desce', 'saídas (exceto conclusão) ÷ atendidos'],
    ['custo', 'Custo por aluno', v => v == null ? '—' : money(v), 'desce', 'despesas pagas ÷ atendidos no trimestre'],
    ['horasAula', 'Horas de aula', v => num(v), 'sobe', 'soma das aulas realizadas'],
    ['horasVol', 'Horas de voluntariado', v => num(v), 'sobe', 'horas doadas e aprovadas'],
    ['receita', 'Recursos recebidos', v => money(v), 'sobe', 'receitas efetivamente recebidas']
  ];

  function seta(k, atual, ant, melhor) {
    if (atual == null || ant == null || ant === 0 && atual === 0) return { s: '', c: 'muted', d: 0 };
    const d = ant ? (atual - ant) / Math.abs(ant) * 100 : 100;
    if (Math.abs(d) < 2) return { s: '→', c: 'muted', d: 0 };
    const bom = (d > 0) === (melhor === 'sobe');
    return { s: d > 0 ? '▲' : '▼', c: bom ? 'ok' : 'bad', d: Math.round(d) };
  }

  function leitura(l) {
    const a = l[l.length - 1], b = l[l.length - 2]; if (!b) return [];
    const frases = [];
    LINHAS.forEach(([k, nome, f, melhor]) => {
      const x = seta(k, a[k], b[k], melhor); if (!x.d) return;
      frases.push({ bom: x.c === 'ok', t: `${nome} ${x.d > 0 ? 'subiu' : 'caiu'} ${Math.abs(x.d)}% em relação ao ${b.nome} (${f(b[k])} → ${f(a[k])}).` });
    });
    if (a.freq != null && a.freq < 75) frases.push({ bom: false, t: `Frequência abaixo de 75%: o acompanhamento de faltas (risco de evasão) deve ser prioridade.` });
    return frases.sort((x, y) => Number(x.bom) - Number(y.bom));
  }

  ICM.pages.conselho = async function (el) {
    ICM.app.setCrumbs([['Início', '#/'], ['Painel do conselho']]);
    el.innerHTML = `<div class="skeleton" style="height:320px"></div>`;
    const l = comDados(await Promise.all(ultimos(5).map(indicadores)));
    const a = l[l.length - 1], b = l[l.length - 2];
    const frases = leitura(l);
    el.innerHTML = `
      <div class="page-head"><div><h1 class="page-title">Painel do conselho</h1><div class="page-sub">Evolução trimestral da organização, calculada sozinha a partir das chamadas, matrículas e do financeiro. Leve impresso para a reunião.</div></div>
        <div class="row wrap"><button class="btn btn-primary" data-print>${I('printer', 18)} Imprimir para a reunião</button></div></div>
      <div class="grid grid-4 mb-4 stagger">${LINHAS.slice(0, 4).map(([k, nome, f, melhor, exp]) => { const x = seta(k, a[k], b && b[k], melhor); return `
        <div class="card stat"><div class="val">${f(a[k])}</div><div class="lbl">${esc(nome)} · ${esc(a.nome)}</div>
          <div class="small ${x.c === 'ok' ? 'text-ok' : x.c === 'bad' ? 'text-bad' : 'muted'}" style="margin-top:4px">${x.s ? `${x.s} ${Math.abs(x.d)}% vs. ${esc(b.nome)}` : `<span class="muted">${esc(exp)}</span>`}</div></div>`; }).join('')}</div>
      ${frases.length ? `<div class="card mb-4"><div class="section-title">${I('sparkles', 18)} Leitura do trimestre</div><ul class="col" style="gap:6px;margin:0;padding-left:18px">${frases.map(f => `<li class="${f.bom ? 'text-ok' : 'text-bad'}"><span style="color:var(--text)">${esc(f.t)}</span></li>`).join('')}</ul></div>` : ''}
      <div class="card"><div class="table-wrap"><table class="table"><thead><tr><th>Indicador</th>${l.map(q => `<th class="c">${esc(q.nome)}</th>`).join('')}<th>Como é calculado</th></tr></thead><tbody>
        ${LINHAS.map(([k, nome, f, melhor, exp]) => `<tr><td><b>${esc(nome)}</b></td>${l.map((q, i) => { const x = i ? seta(k, q[k], l[i - 1][k], melhor) : { s: '' }; return `<td class="c" style="white-space:nowrap">${f(q[k])} ${x.s ? `<span class="small ${x.c === 'ok' ? 'text-ok' : x.c === 'bad' ? 'text-bad' : 'muted'}">${x.s}</span>` : ''}</td>`; }).join('')}<td class="small muted">${esc(exp)}</td></tr>`).join('')}
      </tbody></table></div></div>
      <div class="small muted mt-4">▲▼ verde = melhorou, vermelho = piorou (para evasão e custo, cair é melhor). O trimestre atual ainda está em andamento.</div>`;
    el.querySelector('[data-print]').addEventListener('click', () => ICM.reports.generate('painel_conselho', {}));
  };

  ICM.reports.register('painel_conselho', {
    title: 'Painel do conselho',
    steps: ['Lendo chamadas e matrículas', 'Somando o financeiro', 'Comparando os trimestres'],
    build: async () => {
      const { sec, head, kpis, table, barChart, signs } = ICM.reports.h;
      const l = comDados(await Promise.all(ultimos(5).map(indicadores)));
      const a = l[l.length - 1];
      const frases = leitura(l);
      let html = head('Painel do conselho', `Evolução trimestral · ${l[0].nome} a ${a.nome}`);
      html += kpis([[num(a.atendidos), 'atendidos'], [a.freq == null ? '—' : a.freq + '%', 'frequência'], [a.evasao == null ? '—' : String(a.evasao).replace('.', ',') + '%', 'evasão'], [a.custo == null ? '—' : money(a.custo), 'custo por aluno']]);
      html += sec(`<h2>Indicadores por trimestre</h2>${table([{ t: 'Indicador' }, ...l.map(q => ({ t: q.nome, c: 1 }))], LINHAS.map(([k, nome, f]) => [nome, ...l.map(q => f(q[k]))]))}`);
      html += sec(`<h2>Atendidos por trimestre</h2>${barChart(l.map(q => ({ l: q.nome, v: q.atendidos })))}`);
      html += sec(`<h2>Frequência média (%)</h2>${barChart(l.map(q => ({ l: q.nome, v: q.freq || 0, lbl: q.freq == null ? '—' : q.freq + '%' })))}`);
      if (frases.length) html += sec(`<h2>Leitura</h2><ul>${frases.map(f => `<li>${esc(f.t)}</li>`).join('')}</ul>`);
      html += sec(`<p style="font-size:9pt;color:#666">Como é calculado: ${LINHAS.map(([, nome, , , exp]) => `<b>${esc(nome)}</b> = ${esc(exp)}`).join('; ')}.</p>`);
      html += signs('Coordenação', 'Presidência do conselho');
      return { title: 'Painel do conselho', html, file: `painel-conselho-${a.nome.replace(/\W/g, '-')}` };
    }
  });
})();
