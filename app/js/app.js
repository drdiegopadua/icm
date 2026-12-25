/* App do Instituto Cultural das Montanhas — protótipo (SPA com rotas por hash). */

const $ = (sel, root = document) => root.querySelector(sel);
const view = $("#view");

/* ---------- Ícones (traço) ---------- */
const ICONS = {
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
  calendar: '<rect x="3" y="4.5" width="18" height="16.5" rx="3"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/>',
  news: '<path d="M4 5h13v14a2 2 0 0 0 2 2H6a2 2 0 0 1-2-2z"/><path d="M17 9h3v10a2 2 0 0 1-4 0"/><path d="M8 9h5M8 13h5M8 17h3"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
  bell: '<path d="M6 16V11a6 6 0 1 1 12 0v5l2 2H4z"/><path d="M10 21h4"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  heart: '<path d="M12 20s-7.5-4.6-9.2-9.4C1.6 7.3 3.8 4 7.2 4c2 0 3.5 1.1 4.8 2.8C13.3 5.1 14.8 4 16.8 4c3.4 0 5.6 3.3 4.4 6.6C19.5 15.4 12 20 12 20z"/>',
  pen: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 6l4 4"/>',
  chat: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9.5h8M8 12.5h5"/>',
  shield: '<path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  chev: '<path d="M9 5l7 7-7 7"/>',
  chevL: '<path d="M15 5l-7 7 7 7"/>',
  pin: '<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  people: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.9-3.5 3.4-5.5 6.5-5.5s5.6 2 6.5 5.5"/><path d="M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.8c1.8.7 3 2.4 3.5 5.2"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  whatsapp: '<path d="M4 20l1.3-4A8 8 0 1 1 8 18.7z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1.2-1.4-2-1-1 .8a4 4 0 0 1-2.1-2.1l.8-1-1-2z"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M4 7l8 6 8-6"/>',
  doc: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>',
  logout: '<path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4"/><path d="M10 16l-4-4 4-4M6 12h10"/>',
  bus: '<rect x="4" y="3.5" width="16" height="14" rx="3"/><path d="M4 11h16M8 17.5V20M16 17.5V20"/><circle cx="8" cy="14.3" r=".9" fill="currentColor"/><circle cx="16" cy="14.3" r=".9" fill="currentColor"/>',
  star: '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>',
  instagram: '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r=".9" fill="currentColor"/>',
  mountain: '<path d="M2 20l6.5-11 4 6 3-4.5L22 20z"/><path d="M8.5 9l1.8 3"/>',
  music: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
  book: '<path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v17H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M4 19.5V4.5M8 7h8M8 11h6"/>',
  map: '<path d="M9 4 3 6.5v13.5l6-2.5 6 2.5 6-2.5V4l-6 2.5z"/><path d="M9 4v13.5M15 6.5V20"/>',
  flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
};
const icon = (name, extra = "") =>
  `<svg data-i="${name}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${ICONS[name] || ""}</svg>`;

document.querySelectorAll("[data-icon]").forEach((el) => { el.outerHTML = icon(el.dataset.icon); });
$("#btn-voltar").innerHTML = icon("back");
$("#btn-avisos").innerHTML = icon("bell");

/* ---------- Serra em camadas (identidade visual das montanhas) ---------- */
// Notas musicais que sobem devagar atrás do texto da capa (decorativas, sem leitura de tela)
const NOTA_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>';
const NOTAS = [
  { x: 8, d: 13, a: 0, t: 26 }, { x: 22, d: 16, a: 3, t: 18 }, { x: 40, d: 14, a: 6, t: 30 }, { x: 58, d: 18, a: 1.5, t: 22 },
  { x: 72, d: 15, a: 8, t: 28 }, { x: 86, d: 17, a: 4.5, t: 20 }, { x: 33, d: 19, a: 10, t: 16 }, { x: 64, d: 12, a: 11, t: 24 },
];
const notasHtml = () => `<div class="notas" aria-hidden="true">${NOTAS.map((n) => `<span class="nota" style="left:${n.x}%;--d:${n.d}s;--a:-${n.a}s;width:${n.t}px;height:${n.t}px">${NOTA_SVG}</span>`).join("")}</div>`;

/* Serra viva (capas): 3 camadas de montanha que deslizam devagar em loop, cada uma num ritmo.
   O perfil repete a cada 400 unidades, então o loop não tem emenda. */
function perfilSerra(seed, base, amp) {
  const W = 400, ondas = [[1, 1], [2, .7], [3, .5], [5, .3], [8, .18], [13, .1]];
  const soma = ondas.reduce((t, o) => t + o[1], 0);
  const fase = ondas.map((_, i) => ((Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453) % 1 + 1) % 1 * Math.PI);
  // Picos pontudos: soma de "cristas" (1 - |seno|)
  const y = (x) => base - amp * Math.pow(ondas.reduce((t, [k, a], i) => t + a * (1 - Math.abs(Math.sin(Math.PI * k * x / W + fase[i]))), 0) / soma, 1.3);
  let d = "M0 90";
  for (let x = 0; x <= W * 2; x += 4) d += ` L${x} ${y(x).toFixed(1)}`;
  return d + ` L${W * 2} 90Z`;
}
function serraViva(cls) {
  const c = [[2, 70, 56, .18, "lenta"], [5, 80, 36, .32, "media"], [9, 88, 16, .55, "rapida"]];
  return `<svg class="serra serra-viva ${cls}" viewBox="0 0 400 90" preserveAspectRatio="none" aria-hidden="true">
    ${c.map(([sd, b, a, op, v]) => `<g class="sv-${v}"><path d="${perfilSerra(sd, b, a)}" fill="currentColor" opacity="${op}"/></g>`).join("")}
  </svg>`;
}
function serra(cls = "") {
  if (/serra-hero/.test(cls)) return serraViva(cls);
  return `<svg class="serra ${cls}" viewBox="0 0 400 90" preserveAspectRatio="none" aria-hidden="true">
    <path d="M0 62 L38 40 L62 52 L96 22 L128 46 L150 36 L188 58 L222 30 L246 18 L262 26 L300 52 L332 40 L364 56 L400 44 V90 H0Z" fill="currentColor" opacity=".18"/>
    <path d="M0 74 L30 60 L70 70 L112 48 L150 66 L196 52 L232 70 L270 58 L314 72 L352 60 L400 70 V90 H0Z" fill="currentColor" opacity=".32"/>
    <path d="M0 84 L48 76 L96 82 L150 74 L210 84 L262 76 L318 84 L370 78 L400 82 V90 H0Z" fill="currentColor" opacity=".55"/>
  </svg>`;
}

/* ---------- Utilitários ---------- */
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const absUrl = (u) => (!u ? "" : /^https?:\/\//i.test(u) ? u : `${SITE}/${String(u).replace(/^\/+/, "")}`);
const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const MESES_LONGOS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const DIAS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const DIAS_LONGOS = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
const parseData = (s) => { const [y, m, d] = String(s).slice(0, 10).split("-").map(Number); return new Date(y, m - 1, d); };
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const fmtData = (s) => { const d = parseData(s); return `${d.getDate()} ${MESES[d.getMonth()]} ${d.getFullYear()}`; };
const waLink = (txt) => `https://wa.me/${INSTITUTO.whatsapp}?text=${encodeURIComponent(txt)}`;
const turma = (id) => TURMAS.find((t) => t.id === id);
const projeto = (id) => PROJETOS.find((p) => p.id === id);
const hoje = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };

function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove("show"), 2600);
}

async function copiar(texto, msg) {
  try { await navigator.clipboard.writeText(texto); toast(msg); } catch { toast("Não foi possível copiar."); }
}

function sheet(html) {
  const bg = document.createElement("div");
  bg.className = "sheet-backdrop";
  bg.innerHTML = `<div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div>${html}</div>`;
  bg.addEventListener("click", (e) => { if (e.target === bg || e.target.closest("[data-close]")) bg.remove(); });
  $("#app").appendChild(bg);
  return bg;
}

const protoNote = (txt) => `<div class="proto-note">${icon("info")}<span>${txt}</span></div>`;
const modoNote = () => (DB.modo === "demo" ? protoNote("Modo demonstração: dados fictícios, nada é enviado nem guardado depois que o app é fechado.") : "");

// Imagens que falham somem (sem atributos onerror inline — a CSP bloqueia).
document.addEventListener("error", (e) => { if (e.target.tagName === "IMG") e.target.style.visibility = "hidden"; }, true);

// Remove scripts, iframes e atributos perigosos do HTML vindo do blog.
function sanitize(html) {
  const doc = new DOMParser().parseFromString(`<div>${html}</div>`, "text/html");
  doc.querySelectorAll("script,style,iframe,object,embed,form,link,meta,input,button,svg").forEach((n) => n.remove());
  doc.querySelectorAll("*").forEach((n) => {
    [...n.attributes].forEach((a) => {
      const nome = a.name.toLowerCase();
      const okAttr = ["href", "src", "alt", "title"].includes(nome);
      if (!okAttr) n.removeAttribute(a.name);
      else if ((nome === "href" || nome === "src") && !/^(https?:|\/|[a-z0-9])/i.test(a.value.trim())) n.removeAttribute(a.name);
      else if (/^\s*(javascript|data|vbscript):/i.test(a.value)) n.removeAttribute(a.name);
    });
    if (n.tagName === "IMG") { n.setAttribute("src", absUrl(n.getAttribute("src"))); n.setAttribute("loading", "lazy"); }
    if (n.tagName === "A") { n.setAttribute("target", "_blank"); n.setAttribute("rel", "noopener noreferrer"); }
  });
  return doc.body.firstChild.innerHTML;
}

/* ---------- Blog (API pública do site) ---------- */
// As notícias vêm direto do blog do site. A lista baixada vale por 5 minutos;
// depois disso (ou quando o app volta para a tela) busca de novo.
const cacheNoticias = new Map();
const VALIDADE_NOTICIAS = 5 * 60 * 1000;
async function buscarNoticias({ categoria = "", limit = 20 } = {}) {
  const chave = `${categoria}|${limit}`;
  const guardado = cacheNoticias.get(chave);
  if (guardado && Date.now() - guardado.em < VALIDADE_NOTICIAS) return guardado.posts;
  const qs = new URLSearchParams({ page: "1", limit: String(limit) });
  if (categoria) qs.set("categoria", categoria);
  const r = await fetch(`${BLOG_API}?${qs}`, { credentials: "omit", referrerPolicy: "no-referrer", cache: "no-cache" });
  if (!r.ok) throw new Error("blog " + r.status);
  const posts = (await r.json()).posts || [];
  cacheNoticias.set(chave, { posts, em: Date.now() });
  return posts;
}

// App voltou para a tela depois de um tempo: descarta a lista e atualiza a tela atual,
// se ela mostra notícias.
let saiuDaTelaEm = 0;
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") { saiuDaTelaEm = Date.now(); return; }
  if (saiuDaTelaEm && Date.now() - saiuDaTelaEm > 60000) {
    cacheNoticias.clear();
    const rota = (location.hash.replace(/^#\/?/, "") || "inicio").split(/[/?]/)[0];
    if (["inicio", "noticias", "aulas"].includes(rota)) render();
  }
});
async function buscarNoticia(slug) {
  const r = await fetch(`${BLOG_API}?slug=${encodeURIComponent(slug)}`, { credentials: "omit", referrerPolicy: "no-referrer" });
  if (!r.ok) throw new Error("post " + r.status);
  const j = await r.json();
  return j.post || j;
}
const catNome = (c) => CATEGORIAS[c] || "Instituto";
const newsItem = (p) => `<a class="news-item" href="#/noticia/${encodeURIComponent(p.slug)}">
    <img src="${esc(absUrl(p.capa_url))}" alt="" loading="lazy">
    <div><div class="news-meta"><span class="cat">${esc(catNome(p.categoria))}</span><span>${fmtData(p.publicado_em)}</span></div>
    <h3>${esc(p.titulo)}</h3></div></a>`;
const newsFeature = (p) => `<a class="news-feature" href="#/noticia/${encodeURIComponent(p.slug)}">
    <img src="${esc(absUrl(p.capa_url))}" alt="" loading="lazy">
    <div class="nf-body"><div class="news-meta"><span class="cat">${esc(catNome(p.categoria))}</span><span>${fmtData(p.publicado_em)}</span></div>
    <h3>${esc(p.titulo)}</h3><p>${esc((p.resumo || "").slice(0, 140))}…</p></div></a>`;
const skeletonNews = (n = 3) => Array.from({ length: n }, () => `<div class="skeleton" style="height:100px"></div>`).join("");

/* ---------- Sessão ---------- */
let USUARIO = null;
let ALUNOS = [];
let alunoSel = 0;
let PAPEL = null;
const ehEquipe = () => PAPEL === "coordenacao" || PAPEL === "transporte";

async function carregarSessao() {
  USUARIO = await DB.usuario();
  PAPEL = USUARIO ? await DB.meuPapel().catch(() => null) : null;
  ALUNOS = USUARIO ? await DB.meusAlunos().catch(() => []) : [];
  if (alunoSel >= ALUNOS.length) alunoSel = 0;
}
const alunoAtual = () => ALUNOS[alunoSel] || null;

// Aulas do aluno numa data (respeitando feriados e recessos do calendário letivo).
function diaSemAula(d) {
  const s = iso(d);
  return CALENDARIO_LETIVO.find((e) => (e.tipo === "feriado" || e.tipo === "recesso") && s >= e.inicio && s <= (e.fim || e.inicio));
}
function aulasDoDia(aluno, d) {
  if (!aluno || aluno.status !== "ativa" || diaSemAula(d)) return [];
  return aluno.turmas.map(turma).filter((t) => t && t.dias.includes(d.getDay())).sort((a, b) => a.inicio.localeCompare(b.inicio));
}
function proximaAula(aluno) {
  const agora = new Date();
  for (let i = 0; i < 21; i++) {
    const d = hoje(); d.setDate(d.getDate() + i);
    for (const t of aulasDoDia(aluno, d)) {
      const [h, m] = t.inicio.split(":").map(Number);
      const quando = new Date(d); quando.setHours(h, m);
      if (quando > agora) return { t, d };
    }
  }
  return null;
}
const rotuloDia = (d) => {
  const dif = Math.round((d - hoje()) / 864e5);
  return dif === 0 ? "Hoje" : dif === 1 ? "Amanhã" : `${DIAS_LONGOS[d.getDay()]}, ${d.getDate()} ${MESES[d.getMonth()]}`;
};

/* =====================================================================
   TELAS
   ===================================================================== */

function telaInicio() {
  const aluno = alunoAtual();
  const prox = aluno && aluno.status === "ativa" ? proximaAula(aluno) : null;
  const apres = APRESENTACOES.filter((a) => parseData(a.data) >= hoje()).slice(0, 3);
  const inscricoes = PROJETOS.filter((p) => p.novo && !p.oculto).slice(0, 3);
  const nome = USUARIO ? (aluno ? aluno.nome.split(" ")[0] : "família") : "";

  view.innerHTML = `
    <section class="hero hero-serra capa">
      <img src="img/capa-orquestra.jpg" alt="" fetchpriority="high" decoding="async">
      ${notasHtml()}
      <span class="eyebrow">${nome ? `Olá, ${esc(nome)}` : "Nas trilhas da cultura"}</span>
      <h2>Transformando vidas nas<br><em>montanhas capixabas.</em></h2>
      <p>Música, coral, orquestra e esporte — gratuitos, em Afonso Cláudio.</p>
      ${serra("serra-hero")}
    </section>

    <nav class="quick" aria-label="Atalhos">
      <a href="#/matricula" class="gold"><span class="q-ico">${icon("pen")}</span>Matrícula</a>
      <a href="#/calendario"><span class="q-ico">${icon("calendar")}</span>Calendário</a>
      <a href="#/van"><span class="q-ico">${icon("bus")}</span>Van</a>
      <a href="#/doar"><span class="q-ico">${icon("heart")}</span>Doar</a>
    </nav>

    ${!USUARIO ? `<section class="home-cta">
      <a class="btn gold block" href="#/matricula">${icon("pen")} Quero me matricular</a>
      <p class="small muted">Gratuito · inscrição online em poucos passos</p>
      <a class="home-entrar" href="#/entrar">Já sou aluno(a)? Entrar</a>
    </section>` : ""}

    ${USUARIO && aluno ? `<a class="card resumo-atalho" href="#/resumo">${icon("calendar")}<div class="grow"><b>Resumo do mês</b><span class="small muted">Frequência, faltas, avisos e comunicados</span></div><span aria-hidden="true">›</span></a>` : ""}
    ${USUARIO && aluno ? `<a class="card resumo-atalho" href="#/estudar">${icon("book")}<div class="grow"><b>Estudar em casa</b><span class="small muted">Partituras, músicas para ensaiar e tarefas das turmas</span></div><span aria-hidden="true">›</span></a>` : ""}
    ${USUARIO && aluno ? `<div id="home-faltas"></div>` : ""}

    ${prox ? `<section class="section">
      <div class="section-head"><h2>Próxima parada da trilha</h2><a href="#/aulas">Minhas aulas</a></div>
      <a class="card trilha-card" href="#/aulas">
        <div class="tc-alt">${icon("mountain")}</div>
        <div><span class="eyebrow">${rotuloDia(prox.d)} · ${prox.t.inicio}</span>
        <div class="tc-tit">${esc(prox.t.nome)}</div>
        <div class="small muted">${esc(prox.t.local)}</div></div>
      </a></section>` : ""}

    ${aluno && (aluno.comunicados || []).length ? `<section class="section">
      <div class="section-head"><h2>Avisos para você</h2></div>
      ${aluno.comunicados.slice(0, 2).map((c) => `<div class="card aviso-card"><b>${esc(c.titulo)}</b><p class="small muted">${esc(c.texto)}</p></div>`).join("")}
    </section>` : ""}

    ${inscricoes.length ? `<section class="section">
      <div class="section-head"><h2>Inscrições abertas</h2><a href="#/projetos">Ver todos</a></div>
      <div class="col-list">${inscricoes.map((p) => `<a class="card row-between" href="#/projeto/${p.id}" style="gap:14px">
        <img src="${esc(p.foto)}" alt="" class="thumb">
        <div style="flex:1"><span class="chip gold">${esc(p.tag)}</span>
        <div style="font-weight:800;margin-top:8px">${esc(p.nome)}</div>
        <div class="small muted">${esc(p.publico)}</div></div>
        ${icon("chev", 'style="width:18px;color:var(--muted)"')}
      </a>`).join("")}</div>
    </section>` : ""}

    <section class="section">
      <div class="section-head"><h2>Últimas notícias</h2><a href="#/noticias">Ver todas</a></div>
      <div id="home-news" class="news-list">${skeletonNews(3)}</div>
    </section>

    <section class="section">
      <div class="section-head"><h2>Projetos</h2><a href="#/projetos">Ver todos</a></div>
      <div class="hscroll">${PROJETOS.filter((p) => !p.oculto).slice(0, 7).map(projCard).join("")}</div>
    </section>

    <section class="section" style="margin-top:8px">
      <div class="section-head"><h2>Próximas apresentações</h2><a href="#/calendario?aba=apresentacoes">Calendário</a></div>
      ${apres.map(apresHtml).join("")}
    </section>

    <section class="section" style="margin-top:8px">
      <div class="stats">${NUMEROS.map((n) => `<div class="stat"><strong>${n.valor}</strong><span>${n.rotulo}</span></div>`).join("")}</div>
    </section>

    <div class="rodape-serra">${serra()}<p><b>Instituto Cultural das Montanhas</b><br>Afonso Cláudio · Espírito Santo</p></div>`;

  buscarNoticias({ limit: 4 }).then((posts) => {
    const box = $("#home-news");
    if (box) box.innerHTML = posts.length ? newsFeature(posts[0]) + posts.slice(1).map(newsItem).join("") : `<p class="muted small">Nenhuma notícia por enquanto.</p>`;
  }).catch(() => { const box = $("#home-news"); if (box) box.innerHTML = `<p class="muted small">Não foi possível carregar as notícias agora.</p>`; });

  if (USUARIO && aluno) {
    Promise.all([DB.faltas(aluno), DB.pedidos(aluno).catch(() => null)]).then(([f, ped]) => {
      const box = $("#home-faltas");
      if (!box || !f) return;
      const analise = new Set((ped?.itens || []).filter((p) => p.tipo === "justificativa" && p.status === "pendente").map((p) => p.aula_id));
      (f.faltas || []).forEach((x) => { x.emAnalise = analise.has(x.id); });
      box.innerHTML = faltasHtml(f, aluno);
      box.querySelectorAll("[data-just]").forEach((b) => b.addEventListener("click", () => {
        const form = box.querySelector(`[data-form="${b.dataset.just}"]`); form.hidden = !form.hidden;
      }));
      box.querySelectorAll("[data-enviar-just]").forEach((b) => b.addEventListener("click", async () => {
        const id = b.dataset.enviarJust;
        const texto = box.querySelector(`[data-motivo="${id}"]`).value.trim();
        if (texto.length < 5) { toast("Escreva o motivo (mínimo 5 caracteres)."); return; }
        b.disabled = true;
        try { const r = await DB.justificarFalta(aluno, id, texto); toast(r?.pendente ? "Justificativa enviada. A secretaria vai conferir." : "Falta justificada. Obrigado!"); render(); }
        catch (err) { toast(err.message); b.disabled = false; }
      }));
    }).catch(() => {});
  }
}

function faltasHtml(f, aluno) {
  const primeiro = (aluno.nome || "").split(" ")[0];
  const alertas = (f.seguidas || []).map((s) => s.nivel === "danger"
    ? `<div class="alerta-falta danger">${icon("info")}<div><b>Atenção: ${s.n} faltas seguidas em ${esc(s.turma)}</b><p>${esc(primeiro)} está em <b>risco de perder a vaga</b>. Procure a coordenação do Instituto para conversar.</p></div></div>`
    : `<div class="alerta-falta warn">${icon("info")}<div><b>${s.n} faltas seguidas em ${esc(s.turma)}</b><p>Entre em contato com a coordenação para combinarmos como ajudar.</p></div></div>`).join("");
  const faltas = (f.faltas || []).length ? `<div class="card"><div class="section-head"><h2>Justificar faltas</h2></div>
    <p class="small muted">Faltas dos últimos 30 dias que não foram justificadas na chamada. Informe o motivo; a secretaria confere e responde.</p>
    ${f.faltas.map((x) => `<div class="falta-item"><div class="grow"><b>${esc(fmtData(x.data))}</b> <span class="small muted">${esc(x.turma)}${x.inicio ? " · " + esc(x.inicio) : ""}</span></div>
      ${x.emAnalise ? `<span class="chip warn">Em análise</span></div>` : `<button class="btn" data-just="${esc(x.id)}">Justificar</button>
      <form class="falta-form" data-form="${esc(x.id)}" hidden>
        <textarea data-motivo="${esc(x.id)}" rows="2" placeholder="Ex.: consulta médica, viagem com a família…"></textarea>
        <button class="btn gold" data-enviar-just="${esc(x.id)}" type="button">Enviar justificativa</button>
      </form></div>`}`).join("")}</div>` : "";
  return alertas + faltas;
}

const projCard = (p) => `<a class="proj-card" href="#/projeto/${p.id}">
    <img src="${esc(p.foto)}" alt="" loading="lazy">
    <div class="pc-body"><span class="chip outline">${esc(areaNome(p.area))}</span><strong>${esc(p.nome)}</strong></div>
  </a>`;

function apresHtml(a) {
  const d = parseData(a.data);
  const passou = d < hoje();
  return `<div class="event ${passou ? "passou" : "evento"}">
    <div class="ev-date"><strong>${d.getDate()}</strong><span>${MESES[d.getMonth()]}</span></div>
    <div style="min-width:0;flex:1"><h3>${esc(a.titulo)}</h3><p>${esc([a.grupo, a.local, a.hora].filter(Boolean).join(" · "))}</p></div>
    ${passou ? `<span class="chip">Realizada</span>` : `<button class="icon-btn add" data-lembrar="${esc(a.titulo)}" aria-label="Lembrar">${icon("bell")}</button>`}
  </div>`;
}

/* ----- Aulas do aluno ----- */
function telaAulas() {
  if (!USUARIO) return telaPedirLogin("Entre para ver as aulas, dias e horários do seu aluno.", "aulas");
  if (!ALUNOS.length && PAPEL === "equipe") { view.innerHTML = `<div class="auth"><div class="success"><div class="ok">${icon("mountain")}</div><h2>Acesso da equipe</h2><p class="muted">As turmas e aulas da equipe ficam no Sistema ICM.</p></div></div>`; return; }
  if (!ALUNOS.length) return vazioMatricula();
  const aluno = alunoAtual();
  const semana = Array.from({ length: 7 }, (_, i) => { const d = hoje(); d.setDate(d.getDate() + i); return d; });
  let dia = 0;

  const render = () => {
    const d = semana[dia];
    const aulas = aulasDoDia(aluno, d);
    const folga = diaSemAula(d);
    const cats = [...new Set(aluno.turmas.map((t) => projeto(turma(t)?.projeto)?.categoria).filter((c) => CATEGORIAS[c]))];

    view.innerHTML = `
      ${seletorAluno()}
      ${aluno.status !== "ativa" ? `<div class="card gold mt-16"><span class="eyebrow">Matrícula em análise</span><div style="font-weight:800;margin-top:6px">Protocolo ${esc(aluno.protocolo || "")}</div><p class="small muted" style="margin:4px 0 0">A secretaria confere os dados e confirma a vaga pelo WhatsApp. As aulas aparecem aqui assim que a matrícula for ativada.</p></div>` : ""}
      <div class="week mt-16">${semana.map((s, i) => `<button class="${i === dia ? "on" : ""} ${aulasDoDia(aluno, s).length ? "has" : ""}" data-dia="${i}">${DIAS[s.getDay()]}<strong>${s.getDate()}</strong></button>`).join("")}</div>

      <div class="section-head"><h2>${rotuloDia(d)}</h2></div>
      ${folga ? `<div class="card inset folga">${icon("flag")}<div><b>${esc(folga.titulo)}</b><br><span class="small muted">Sem aulas neste dia.</span></div></div>`
        : aulas.length ? aulas.map((t) => `<div class="aula">
            <div class="aula-hora"><strong>${t.inicio}</strong><span>${t.fim}</span></div>
            <div class="aula-body"><span class="chip ${t.ensaio ? "gold" : ""}">${esc(projeto(t.projeto)?.nome || "")}</span>
              <h3>${esc(t.nome)}</h3>
              <p>${icon("pin")} ${esc(t.local)}</p>${t.professor ? `<p>${icon("user")} ${esc(t.professor)}</p>` : ""}</div></div>`).join("")
        : `<div class="card inset folga">${icon("mountain")}<div><b>Dia livre</b><br><span class="small muted">Nenhuma aula de ${esc(aluno.nome.split(" ")[0])} neste dia.</span></div></div>`}

      <div id="avisos-aula"></div>
      <section class="section">
        <div class="section-head"><h2>Grade semanal</h2></div>
        <div class="grade">${[1, 2, 3, 4, 5, 6].map((wd) => {
          const ts = aluno.turmas.map(turma).filter((t) => t && t.dias.includes(wd));
          return `<div class="grade-dia ${ts.length ? "tem" : ""} ${wd === hoje().getDay() ? "hoje" : ""}"><span>${DIAS[wd]}</span>${ts.map((t) => `<b>${t.inicio}</b><small>${esc(t.nome.split(" — ")[0])}</small>`).join("") || "<small>—</small>"}</div>`;
        }).join("")}</div>
      </section>

      ${aluno.status === "ativa" ? `<section class="section">
        <div class="section-head"><h2>Altitude da frequência</h2></div>
        <div class="card altitude">
          ${serra("serra-alt")}
          ${altitude(aluno)}
        </div>
      </section>` : ""}

      ${(aluno.comunicados || []).length ? `<section class="section"><div class="section-head"><h2>Avisos do Instituto</h2></div>
        ${aluno.comunicados.map((c) => `<div class="card inset mb-14"><b>${esc(c.titulo)}</b><p class="small muted" style="margin:6px 0 0">${esc(c.texto)}</p></div>`).join("")}</section>` : ""}

      ${cats.length ? `<section class="section"><div class="section-head"><h2>Notícias dos seus projetos</h2></div><div id="aluno-news" class="news-list">${skeletonNews(2)}</div></section>` : ""}
      ${modoNote()}`;

    view.querySelectorAll("[data-dia]").forEach((b) => b.addEventListener("click", () => { dia = Number(b.dataset.dia); render(); }));
    contar(view);
    desenharAvisosAula(aluno, d, aulas);
    ligarSeletorAluno(render);
    if (cats.length) {
      Promise.all(cats.map((c) => buscarNoticias({ categoria: c, limit: 3 }).catch(() => [])))
        .then((ls) => {
          const box = $("#aluno-news");
          if (!box) return;
          const posts = ls.flat().sort((a, b) => b.publicado_em.localeCompare(a.publicado_em)).slice(0, 4);
          box.innerHTML = posts.length ? posts.map(newsItem).join("") : `<p class="muted small">Ainda não há notícias destes projetos.</p>`;
        });
    }
  };
  render();
}

function altitude(aluno) {
  const f = aluno.frequencia || {};
  const total = (f.P || 0) + (f.F || 0) + (f.J || 0);
  if (!total) return `<div class="alt-num"><strong>—</strong><span>ainda sem aulas registradas em ${esc(f.ano || "")}</span></div>`;
  const pct = Math.round((((f.P || 0) + (f.J || 0)) / total) * 100);
  return `<div class="alt-cume" style="--pct:${Math.max(4, pct)}%">${serra("serra-alt-cheia")}</div>
          <div class="alt-num"><strong data-conta="${pct}" data-suf="%">${pct}%</strong><span>de presença em ${esc(f.ano || "")}</span></div>
          <div class="alt-meta"><span class="chip ${pct >= 75 ? "gold" : ""}">${pct >= 75 ? "Sem alertas" : "Atenção às faltas"}</span><span class="small muted">${f.P || 0} presença${f.P === 1 ? "" : "s"} · ${f.F || 0} falta${f.F === 1 ? "" : "s"}${f.J ? ` · ${f.J} justificada${f.J === 1 ? "" : "s"}` : ""}</span></div>`;
}

/* ----- Aviso de ausência: a família avisa antes da aula (até 14 dias) ----- */
const MOTIVOS_AUSENCIA = ["Doença", "Consulta ou exame", "Compromisso familiar", "Trabalho", "Viagem", "Outro motivo"];
async function desenharAvisosAula(aluno, d, aulas) {
  const box = document.getElementById("avisos-aula");
  if (!box || !aluno || !aulas.length) return;
  const dataIso = iso(d);
  const limite = hoje(); limite.setDate(limite.getDate() + 14);
  const podeAvisar = dataIso >= iso(hoje()) && dataIso <= iso(limite);
  if (!podeAvisar) { box.innerHTML = ""; return; }
  const r = await DB.avisosAusencia(aluno);
  if (!box.isConnected) return;
  const avisos = (r && r.itens) || [];
  box.innerHTML = `<section class="section">${aulas.map((t) => {
    const av = avisos.find((x) => x.turma_id === t.id && x.data === dataIso);
    if (av) return `<div class="card inset small" style="margin-bottom:10px">Você avisou que não vai à <b>${esc(t.nome)}</b>${av.motivo ? ` · ${esc(av.motivo)}` : ""}.</div>`;
    return `<form class="card inset" data-aviso="${esc(t.id)}" style="margin-bottom:10px">
      <div class="small bold" style="margin-bottom:8px">Não vai à ${esc(t.nome)} neste dia?</div>
      <select class="input" aria-label="Motivo da ausência"><option value="">Escolha o motivo</option>${MOTIVOS_AUSENCIA.map((m) => `<option>${esc(m)}</option>`).join("")}</select>
      <button class="btn block" style="margin-top:10px" type="submit">Avisar a escola</button>
    </form>`;
  }).join("")}</section>`;
  box.querySelectorAll("[data-aviso]").forEach((form) => form.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const motivo = form.querySelector("select").value;
    if (!motivo) return toast("Escolha o motivo.");
    const btn = form.querySelector("button"); btn.disabled = true;
    const res = await DB.avisarAusencia(aluno, form.dataset.aviso, dataIso, motivo);
    if (!res || res.erro) { btn.disabled = false; return toast(res?.erro || "Não foi possível enviar agora."); }
    toast("Aviso enviado. Obrigado!");
    desenharAvisosAula(aluno, d, aulas);
  }));
}

/* ----- Perguntas frequentes (só o que o próprio App faz) ----- */
const FAQ = [
  { p: "Como vejo as minhas aulas?", r: "Em Aulas, escolha o dia da semana. A grade semanal mostra os horários de todas as turmas do aluno." },
  { p: "Como aviso que não vou à aula?", r: "Em Aulas, no dia da aula, escolha o motivo e toque em Avisar a escola. Vale para os próximos 14 dias, até o começo da aula." },
  { p: "Como justifico uma falta?", r: "Em Aulas, toque na falta que deseja justificar, escreva o motivo e envie. A secretaria confere e responde; acompanhe em Perfil, Meus pedidos." },
  { p: "Como troco o ponto da van?", r: "No Perfil, em Trocar ponto de embarque, escolha o novo ponto e envie. A troca vale depois que a secretaria aceitar." },
  { p: "Como acompanho a van?", r: "Em Van, o trajeto aparece no mapa. Com os avisos no celular ativados, você recebe um aviso quando a van se aproxima do seu ponto." },
  { p: "Como atualizo telefone ou endereço?", r: "No Perfil, em Atualizar cadastro. A secretaria confere e atualiza o cadastro." },
  { p: "Como peço a declaração de matrícula?", r: "No Perfil, em Serviços da família, toque em Declaração de matrícula." },
  { p: "Como faço uma reclamação ou sugestão?", r: "Em Ouvidoria. Você recebe um número de protocolo para acompanhar a resposta." },
  { p: "As pesquisas são anônimas?", r: "Sim. As respostas são enviadas sem nome nem matrícula, e o Instituto só vê o conjunto." },
  { p: "Como mudo o tamanho da letra?", r: "No Perfil, em Tamanho da letra, escolha Normal, Maior ou Muito maior." }
];

function seletorAluno() {
  if (ALUNOS.length < 2) return `<div class="aluno-head"><span class="avatar">${esc(alunoAtual().nome[0])}</span><div><b>${esc(alunoAtual().nome)}</b><span class="small muted">${esc(alunoAtual().matricula)}</span></div></div>`;
  return `<div class="chips-scroll" style="margin-bottom:0">${ALUNOS.map((a, i) => `<button class="${i === alunoSel ? "on" : ""}" data-aluno="${i}">${esc(a.nome.split(" ")[0])}</button>`).join("")}</div>`;
}
function ligarSeletorAluno(render) {
  view.querySelectorAll("[data-aluno]").forEach((b) => b.addEventListener("click", () => { alunoSel = Number(b.dataset.aluno); render(); }));
}
function vazioMatricula() {
  view.innerHTML = `<div class="auth"><div class="success"><div class="ok">${icon("mountain")}</div><h2>Nenhum aluno ainda</h2>
    <p class="muted">Faça a matrícula para ver aulas, horários e a van.</p>
    <a class="btn gold block" style="margin-top:22px" href="#/matricula">Fazer matrícula ${icon("arrow")}</a></div></div>`;
}

/* ----- Calendário letivo e de apresentações ----- */
function telaCalendario(params) {
  let aba = params.get("aba") === "apresentacoes" ? "apresentacoes" : "letivo";
  const h = hoje();
  let ano = h.getFullYear(), mes = h.getMonth();

  const eventosDoMes = () => {
    const ini = iso(new Date(ano, mes, 1)), fim = iso(new Date(ano, mes + 1, 0));
    if (aba === "letivo") return CALENDARIO_LETIVO.filter((e) => e.inicio <= fim && (e.fim || e.inicio) >= ini);
    return APRESENTACOES.filter((a) => a.data >= ini && a.data <= fim);
  };
  const marcasDoDia = (s) => aba === "letivo"
    ? CALENDARIO_LETIVO.filter((e) => s >= e.inicio && s <= (e.fim || e.inicio)).map((e) => e.tipo)
    : APRESENTACOES.filter((a) => a.data === s).map(() => "apresentacao");

  const render = () => {
    const primeiro = new Date(ano, mes, 1);
    const dias = new Date(ano, mes + 1, 0).getDate();
    const cel = [];
    for (let i = 0; i < primeiro.getDay(); i++) cel.push(`<span></span>`);
    for (let d = 1; d <= dias; d++) {
      const s = iso(new Date(ano, mes, d));
      const m = marcasDoDia(s);
      const cls = [s === iso(h) ? "hoje" : "", m.includes("feriado") || m.includes("recesso") ? "off" : "", m.length ? "tem " + m[0] : ""].join(" ");
      cel.push(`<span class="${cls}">${d}</span>`);
    }
    const evs = eventosDoMes();
    view.innerHTML = `
      <div class="seg"><button class="${aba === "letivo" ? "on" : ""}" data-aba="letivo">Letivo</button><button class="${aba === "apresentacoes" ? "on" : ""}" data-aba="apresentacoes">Apresentações</button></div>
      <div class="cal card mt-16">
        <div class="cal-head"><button class="icon-btn" data-mes="-1" aria-label="Mês anterior">${icon("chevL")}</button>
          <strong>${MESES_LONGOS[mes]} ${ano}</strong>
          <button class="icon-btn" data-mes="1" aria-label="Próximo mês">${icon("chev")}</button></div>
        <div class="cal-grid cal-dows">${DIAS.map((d) => `<span>${d[0]}</span>`).join("")}</div>
        <div class="cal-grid">${cel.join("")}</div>
        <div class="cal-legenda">${aba === "letivo"
          ? `<span><i class="lg marco"></i>Marco</span><span><i class="lg feriado"></i>Feriado</span><span><i class="lg recesso"></i>Recesso</span><span><i class="lg reuniao"></i>Reunião</span>`
          : `<span><i class="lg apresentacao"></i>Apresentação</span>`}</div>
      </div>
      <div class="month-label">${MESES_LONGOS[mes]} · ${evs.length} ${evs.length === 1 ? "item" : "itens"}</div>
      ${evs.length ? (aba === "letivo" ? evs.map(letivoHtml).join("") : evs.map(apresHtml).join(""))
        : `<p class="muted small">Nada programado neste mês.</p>`}
      ${aba === "letivo" ? protoNote("Calendário letivo proposto para 2026 — datas a confirmar com a coordenação. Feriados municipais de Afonso Cláudio ainda não incluídos.") : protoNote("Apresentações realizadas vêm das notícias do site; as futuras são ilustrativas.")}`;
    view.querySelectorAll("[data-aba]").forEach((b) => b.addEventListener("click", () => { aba = b.dataset.aba; render(); }));
    view.querySelectorAll("[data-mes]").forEach((b) => b.addEventListener("click", () => {
      mes += Number(b.dataset.mes);
      if (mes < 0) { mes = 11; ano--; } if (mes > 11) { mes = 0; ano++; }
      render();
    }));
  };
  render();
}
function letivoHtml(e) {
  const d = parseData(e.inicio);
  const periodo = e.fim ? `${d.getDate()} ${MESES[d.getMonth()]} a ${parseData(e.fim).getDate()} ${MESES[parseData(e.fim).getMonth()]}` : DIAS_LONGOS[d.getDay()];
  const rot = { feriado: "Feriado", marco: "Marco", recesso: "Recesso", reuniao: "Reunião" }[e.tipo];
  return `<div class="event letivo-${e.tipo}"><div class="ev-date"><strong>${d.getDate()}</strong><span>${MESES[d.getMonth()]}</span></div>
    <div style="flex:1;min-width:0"><h3>${esc(e.titulo)}</h3><p>${periodo}</p></div><span class="chip">${rot}</span></div>`;
}

/* ----- Van em tempo real ----- */
let pararVan = null;
let pararPainel = null;
let leafletPronto = null;
function carregarLeaflet() {
  if (window.L) return Promise.resolve();
  if (leafletPronto) return leafletPronto;
  leafletPronto = new Promise((ok, erro) => {
    const css = document.createElement("link");
    css.rel = "stylesheet"; css.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
    css.integrity = "sha384-sHL9NAb7lN7rfvG5lfHpm643Xkcjzp4jFvuavGOndn6pjVqS6ny56CAt3nsEVT4H"; css.crossOrigin = "anonymous";
    const js = document.createElement("script");
    js.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
    js.integrity = "sha384-cxOPjt7s7Iz04uaHJceBmS+qpjv2JkIHNVcuOrM+YHwZOmJGBXI00mdUXEq65HTH"; js.crossOrigin = "anonymous";
    js.onload = ok; js.onerror = () => { leafletPronto = null; erro(new Error("mapa")); };
    document.head.append(css, js);
  });
  return leafletPronto;
}

async function telaVan() {
  if (!USUARIO) return telaPedirLogin("A localização da van é exclusiva para famílias de alunos matriculados que usam o transporte.", "van");
  const aluno = ALUNOS.find((a) => a.usaVan && a.status === "ativa") || (ehEquipe() ? { pontoVan: null } : null);
  if (!aluno) {
    view.innerHTML = `<div class="auth"><div class="success"><div class="ok">${icon("bus")}</div><h2>Van indisponível</h2>
      <p class="muted">O mapa aparece para alunos com matrícula ativa que usam o transporte gratuito. Para incluir a van, fale com a secretaria.</p>
      <a class="btn block" style="margin-top:22px" href="${waLink("Olá! Gostaria de incluir o transporte (van) para meu filho(a).")}" target="_blank" rel="noopener noreferrer">${icon("whatsapp")} Falar com a secretaria</a></div></div>`;
    return;
  }
  view.innerHTML = `
    <div class="mapa-wrap"><div id="mapa" class="mapa" role="img" aria-label="Mapa de Afonso Cláudio com a posição da van"></div>
      <div class="mapa-status" id="van-status">${icon("bus")}<span>Localizando a van…</span></div></div>
    ${ehEquipe() ? `<div class="card painel-rota mt-16" id="painel-rota"><div class="skeleton" style="height:90px"></div></div>` : ""}
    ${ehEquipe() ? guiaMotorista() : ""}
    <div class="card eta-card mt-16">
      <div><span class="eyebrow" id="eta-ponto">${aluno.pontoVan ? `Seu ponto · ${esc(aluno.pontoVan)}` : "Destino"}</span><div class="eta-num" id="eta">—</div><div class="small muted" id="eta-sub">aguardando a van</div></div>
      <div class="eta-ico">${icon("pin")}</div>
    </div>
    <section class="section">
      <div class="section-head"><h2 id="rota-nome"></h2><span class="small muted" id="rota-km"></span></div>
      <ol class="paradas" id="paradas"></ol>
    </section>
    <div class="proto-note">${icon("shield")}<span>A posição da van só é visível para famílias de alunos ativos que usam o transporte, e só enquanto a rota está em andamento. O app não guarda histórico de trajetos. Paradas intermediárias provisórias.${DB.modo === "demo" ? " <b>Demonstração:</b> a van percorre as ruas reais em velocidade acelerada." : ""}</span></div>`;

  try { await carregarLeaflet(); } catch {
    $("#mapa").innerHTML = `<p class="muted small" style="padding:20px">Não foi possível carregar o mapa. Verifique sua conexão.</p>`;
    return;
  }
  if (!$("#mapa")) return;

  const mapa = L.map("mapa", { zoomControl: false, attributionControl: true, fadeAnimation: false }).setView([-20.079, -41.123], 14);
  // Mapa do OpenStreetMap, escurecido via CSS (.mapa .leaflet-tile-pane) para o tema do app.
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
  }).addTo(mapa);
  L.control.zoom({ position: "bottomright" }).addTo(mapa);
  const vanMarker = L.marker([-20.079, -41.123], {
    icon: L.divIcon({ className: "", html: `<span class="pin-van">${icon("bus")}</span>`, iconSize: [40, 40], iconAnchor: [20, 20] }),
    zIndexOffset: 1000, title: "Van do Instituto",
  });
  // A van desliza até a nova posição (em vez de pular de ponto em ponto). Saltos grandes (> 2 km) ou
  // quem prefere menos movimento no aparelho: vai direto.
  let vanAnim = 0;
  const moverVan = (lat, lng) => {
    cancelAnimationFrame(vanAnim);
    if (!mapa.hasLayer(vanMarker)) { vanMarker.setLatLng([lat, lng]).addTo(mapa); return; }
    const de = vanMarker.getLatLng();
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || de.distanceTo([lat, lng]) > 2000) { vanMarker.setLatLng([lat, lng]); return; }
    const t0 = performance.now(), dur = 1800;
    const passo = (t) => {
      const k = Math.min(1, (t - t0) / dur), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      vanMarker.setLatLng([de.lat + (lat - de.lat) * e, de.lng + (lng - de.lng) * e]);
      if (k < 1) vanAnim = requestAnimationFrame(passo);
    };
    vanAnim = requestAnimationFrame(passo);
  };

  // Desenha a rota (ida ou volta) conforme a que estiver em andamento.
  let rotaId = null, rota, paradas, minha, segPorPonto, linha = null, marcadores = [];
  const desenharRota = (id) => {
    if (id === rotaId || !ROTAS_VAN[id]) return;
    rotaId = id; rota = ROTAS_VAN[id]; paradas = rota.paradas;
    // Família: o ponto do aluno. Equipe: o destino final da rota.
    minha = paradas.find((p) => p.nome === aluno.pontoVan) || paradas[paradas.length - 1];
    segPorPonto = rota.duracaoSeg / (rota.pontos.length - 1);
    linha?.remove(); marcadores.forEach((m) => m.remove()); marcadores = [];
    linha = L.polyline(rota.pontos, { color: "#c9a55a", weight: 4, opacity: .85 }).addTo(mapa);
    mapa.fitBounds(linha.getBounds(), { padding: [24, 24] });
    paradas.forEach((p) => {
      const sede = p.nome.startsWith("Sede");
      marcadores.push(L.marker(rota.pontos[p.i], {
        icon: L.divIcon({ className: "", html: `<span class="pin-parada ${p === minha ? "minha" : ""} ${sede ? "sede" : ""}"></span>`, iconSize: [16, 16], iconAnchor: [8, 8] }),
        title: p.nome,
      }).addTo(mapa).bindTooltip(p.nome, { direction: "top", offset: [0, -8] }));
    });
    $("#rota-nome").textContent = rota.nome;
    $("#rota-km").textContent = `${(rota.distanciaM / 1000).toFixed(1)} km`;
    $("#eta-ponto").textContent = aluno.pontoVan ? `Seu ponto · ${minha.nome}` : `Destino · ${minha.nome}`;
    $("#paradas").innerHTML = paradas.map((p) => `<li data-i="${p.i}" class="${p === minha ? "minha" : ""}"><i></i><div><b>${esc(p.nome)}</b><span></span></div></li>`).join("");
  };
  desenharRota(ROTA_PADRAO);

  // Índice do ponto mais próximo da rota (para posições reais vindas do Supabase).
  const indiceMaisProximo = (lat, lng) => {
    let bi = 0, bd = Infinity;
    rota.pontos.forEach(([a, b], i) => { const d = (a - lat) ** 2 + (b - lng) ** 2; if (d < bd) { bd = d; bi = i; } });
    return bi;
  };

  if (ehEquipe()) painelRota();
  // Equipe: ao trocar a rota no seletor, o mapa mostra o trajeto escolhido (antes só mudava ao iniciar)
  view.addEventListener("change", (ev) => { if (ev.target.id === "sel-rota" && ROTAS_VAN[ev.target.value]) desenharRota(ev.target.value); });

  pararVan = DB.assinarVan((pos) => {
    if (!$("#mapa")) return;
    const st = $("#van-status");
    if (!pos.em_rota) {
      cancelAnimationFrame(vanAnim); vanMarker.remove();
      st.innerHTML = `${icon("bus")}<span>Van fora de rota no momento</span>`;
      $("#eta").textContent = "—";
      $("#eta").classList.remove("chegando");
      $("#eta-sub").textContent = "aguardando a van";
      view.querySelectorAll("#paradas li").forEach((li) => { li.classList.remove("feita"); li.querySelector("span").textContent = ""; });
      return;
    }
    if (pos.rota_id) desenharRota(pos.rota_id);
    moverVan(pos.lat, pos.lng);
    const idx = pos.indice ?? indiceMaisProximo(pos.lat, pos.lng);
    const seg = Math.round((Date.now() - new Date(pos.atualizado_em)) / 1000);
    st.innerHTML = `<span class="ao-vivo"></span><span>Ao vivo · atualizado ${seg < 5 ? "agora" : `há ${seg}s`}</span>`;

    const faltaMin = (alvo) => Math.max(0, Math.round(((alvo - idx) * segPorPonto) / 60));
    if (idx <= minha.i) {
      const m = faltaMin(minha.i);
      $("#eta").textContent = m <= 1 ? "Chegando!" : `${m} min`;
      $("#eta").classList.toggle("chegando", m <= 1);
      const prox = paradas.find((p) => p.i > idx);
      $("#eta-sub").textContent = prox ? `próxima parada: ${prox.nome}` : "";
    } else {
      $("#eta").textContent = "Já passou";
      $("#eta").classList.remove("chegando");
      $("#eta-sub").textContent = `a van seguiu para ${paradas[paradas.length - 1].nome}`;
    }
    view.querySelectorAll("#paradas li").forEach((li) => {
      const i = Number(li.dataset.i);
      li.classList.toggle("feita", i < idx);
      li.querySelector("span").textContent = i < idx ? "passou" : `~${faltaMin(i)} min`;
    });
  }, aluno);
}

/* ----- Guia do motorista: como funciona a van e como ligar o celular ----- */
function guiaMotorista() {
  const passos = (lista) => `<ol class="guia-passos">${lista.map((t) => `<li>${t}</li>`).join("")}</ol>`;
  return `<details class="card guia-van mt-16">
    <summary><span class="eyebrow">Motorista · como funciona a van</span></summary>
    <div class="guia-corpo">
      <p class="small muted">A van aparece para as famílias só enquanto a rota estiver iniciada no app e o celular estiver enviando a localização.</p>
      <h4>1. Antes de sair</h4>
      ${passos([
        "Instale o app gratuito <b>Traccar Client</b> no celular (Play Store no Android ou App Store no iPhone).",
        "Peça à coordenação o <b>código do aparelho</b>. Ele é pessoal, aparece uma vez só e não deve ser passado a outra pessoa.",
        "No Traccar Client, preencha: <b>Device identifier</b> = o código do aparelho; <b>Server URL</b> = <code>https://syzqaxqwzgcjompqlhjg.supabase.co/functions/v1/van-posicao</code>; <b>Frequency</b> = 10 segundos; <b>Distance</b> = 0; <b>Accuracy</b> = High.",
        "Dê permissão de localização <b>o tempo todo</b> e desative a economia de bateria para o Traccar Client.",
      ])}
      <h4>2. Ao sair</h4>
      ${passos([
        "Aqui no app, na aba Van, escolha a rota (ida ou volta) e toque em <b>Iniciar rota</b>.",
        "Ligue o <b>Traccar Client</b> no botão de envio. A van aparece no mapa das famílias.",
      ])}
      <h4>3. Ao chegar</h4>
      ${passos([
        "Toque em <b>Encerrar rota</b> aqui no app. A van some do mapa das famílias na hora.",
        "Desligue o Traccar Client.",
      ])}
      <h4>Se algo der errado</h4>
      <ul class="guia-passos">
        <li><b>“Aguardando o GPS”:</b> confira se o Traccar Client está ligado e com a localização liberada.</li>
        <li><b>“Último sinal há X min”:</b> o celular perdeu o sinal ou o GPS. Desligue e ligue o Traccar Client.</li>
        <li><b>Van não aparece para as famílias:</b> confira se a rota foi iniciada aqui no app. Sem rota iniciada, o GPS é ignorado.</li>
        <li><b>Celular perdido ou trocado:</b> avise a coordenação para bloquear o código do aparelho.</li>
      </ul>
      <p class="small muted">Não é preciso fazer login no Traccar Client. A posição só é guardada atual, sem histórico do trajeto.</p>
    </div>
  </details>`;
}

/* ----- Patrimônio pelo App (só coordenação/administração) ----- */
const CAT_PAT = { informatica: "Informática", climatizacao: "Climatização", eletrodomestico: "Eletrodomésticos", audio_video: "Áudio e vídeo", instrumento: "Instrumentos musicais", esportivo: "Material esportivo", jardinagem: "Ferramentas e jardinagem", mobiliario: "Mobiliário", outro: "Outros" };
const ESTADO_PAT = { novo: "Novo", bom: "Bom", regular: "Regular", ruim: "Ruim", inservivel: "Inservível" };
const DEVOLUCAO_PAT = { bom: "Voltou em bom estado", ruim: "Voltou com avaria", inservivel: "Ficou inservível", extraviado: "Não foi devolvido (extravio)" };
const opcoes = (mapa, sel) => Object.entries(mapa).map(([k, v]) => `<option value="${k}" ${k === sel ? "selected" : ""}>${esc(v)}</option>`).join("");

// Reduz a foto antes de enviar (cabe no banco e carrega rápido)
async function comprimirFoto(file, max = 1024, qualidade = 0.75) {
  const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = URL.createObjectURL(file); });
  const k = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", qualidade);
}

async function telaPatrimonio() {
  if (!USUARIO) return telaPedirLogin("Entre para ver o patrimônio.", "patrimonio");
  if (PAPEL !== "coordenacao") {
    view.innerHTML = `<div class="card inset folga">${icon("shield")}<div><b>Acesso restrito</b><br><span class="small muted">Esta área é só para a coordenação e a administração.</span></div></div>`;
    return;
  }
  view.innerHTML = `<section class="section"><div class="section-head"><h2>Patrimônio</h2><button class="btn btn-sm" id="pat-novo">+ Cadastrar bem</button></div><div id="pat-corpo"><div class="skeleton" style="height:120px"></div></div></section>`;
  $("#pat-novo").addEventListener("click", formCadastrar);
  listarPatrimonio();
}

const corpoPat = () => $("#pat-corpo");

async function listarPatrimonio() {
  const r = await DB.patrimonioLista();
  if (!corpoPat()) return;
  if (r?.erro || r?.erro === undefined && !r?.itens) { corpoPat().innerHTML = `<p class="muted small">${esc(r?.erro || "Sem resposta do servidor.")}</p>`; return; }
  if (r.erro) { corpoPat().innerHTML = `<p class="muted small">${esc(r.erro)}</p>`; return; }
  const itens = r.itens || [];
  if (!itens.length) { corpoPat().innerHTML = `<p class="muted small">Nenhum bem cadastrado ainda. Toque em “Cadastrar bem”.</p>`; return; }
  corpoPat().innerHTML = itens.map((i) => {
    const disp = i.situacao === "ativo" ? Math.max(0, i.quantidade - i.emprestados) : 0;
    return `<button class="card row-between" data-pat="${esc(i.id)}" style="width:100%;text-align:left;margin-bottom:10px;gap:14px">
      <div><b>${esc(i.nome)}</b><div class="small muted">${esc(i.tombo || "")} · ${esc(CAT_PAT[i.categoria] || "")}</div>
      <div class="small muted">${esc(i.local || "Sem local")} · ${esc(ESTADO_PAT[i.estado] || i.estado || "")}</div></div>
      <div style="text-align:right"><div class="small"><b>${disp}</b> de ${i.quantidade} disp.</div><div class="small muted">${i.qtd_fotos} foto(s)</div></div></button>`;
  }).join("");
  corpoPat().querySelectorAll("[data-pat]").forEach((b) => b.addEventListener("click", () => detalhePatrimonio(b.dataset.pat)));
}

async function detalhePatrimonio(id) {
  corpoPat().innerHTML = `<div class="skeleton" style="height:160px"></div>`;
  const r = await DB.patrimonioDetalhe(id);
  if (!corpoPat()) return;
  if (!r || r.erro || !r.item) { corpoPat().innerHTML = `<p class="muted small">${esc(r?.erro || "Não foi possível abrir este bem.")}</p><button class="btn ghost" id="pat-voltar">Voltar</button>`; $("#pat-voltar").addEventListener("click", listarPatrimonio); return; }
  const it = r.item, emps = r.emprestimos || [];
  // Fotos podem estar no Storage (referência "sb:") ou, as mais antigas, dentro do registro
  const links = await DB.assinarFotos((it.fotos || []).map((f) => f.src || f.imagem));
  const fotoSrc = (f) => { const s = f.src || f.imagem || ""; return s.startsWith("sb:") ? (links[s] || "") : s; };
  const ativos = emps.filter((e) => e.status === "ativo");
  const disp = it.situacao === "ativo" ? Math.max(0, it.quantidade - ativos.reduce((s, e) => s + e.quantidade, 0)) : 0;
  corpoPat().innerHTML = `
    <button class="btn ghost btn-sm" id="pat-voltar" style="margin-bottom:12px">← Voltar à lista</button>
    <div class="card"><span class="eyebrow">${esc(it.tombo || "")}</span>
      <h3 style="margin:6px 0 8px">${esc(it.nome)}</h3>
      <div class="small muted">${esc(CAT_PAT[it.categoria] || "")}${it.marca ? " · " + esc(it.marca) : ""}${it.modelo ? " " + esc(it.modelo) : ""}</div>
      <div class="small" style="margin-top:8px">Estado: <b>${esc(ESTADO_PAT[it.estado] || it.estado || "—")}</b> · Local: ${esc(it.local || "—")} · Disponível: <b>${disp}</b> de ${it.quantidade}</div>
      ${it.emprestavel && disp > 0 && it.situacao === "ativo" ? `<button class="btn gold block" style="margin-top:12px" id="pat-emprestar">Emprestar</button>` : ""}
    </div>

    <section class="section"><div class="section-head"><h2>Estado do bem (fotos)</h2></div>
      ${(it.fotos || []).length ? `<div class="pat-fotos">${it.fotos.slice().reverse().map((f) => `<figure class="pat-foto"><img src="${esc(fotoSrc(f))}" alt="${esc(f.legenda || "Foto do bem")}"><figcaption><b>${f.unidade ? `Unidade ${esc(f.unidade)}${f.legenda ? " · " : ""}` : ""}${esc(f.legenda || (f.unidade ? "" : "Sem legenda"))}</b><span class="xs muted">${esc(f.data || "")} · ${esc(f.autor || "")}</span></figcaption></figure>`).join("")}</div>` : `<p class="small muted">Nenhuma foto ainda.</p>`}
      <div class="card inset" style="margin-top:12px"><label class="small bold">Nova foto</label>
        <input type="file" accept="image/*" id="pat-foto-arq" style="margin:8px 0">
        ${it.quantidade > 1 ? `<select class="input" id="pat-foto-uni" style="margin-bottom:8px"><option value="">Todas / geral</option>${Array.from({ length: it.quantidade }, (_, k) => `<option value="${k + 1}">Unidade ${k + 1}</option>`).join("")}</select>` : ""}
        <input class="input" id="pat-foto-leg" maxlength="200" placeholder="Legenda (opcional): ex.: kimono com mancha na manga">
        <button class="btn block" style="margin-top:10px" id="pat-foto-env" disabled>Enviar foto</button>
        <p class="small muted" id="pat-foto-msg" aria-live="polite"></p></div>
    </section>

    <section class="section"><div class="section-head"><h2>Empréstimos em aberto</h2></div>
      ${ativos.length ? ativos.map((e) => `<div class="card inset" style="margin-bottom:10px">
        <b>${esc(e.tomador)}</b> · ${e.quantidade}x · ${esc(e.numero || "")}
        <div class="small muted">Saiu ${esc(e.data_saida || "")} · devolver até ${esc(e.previsao || "—")}</div>
        <div class="field" style="margin-top:10px"><label class="small">Como voltou?</label><select id="dev-est-${esc(e.id)}">${opcoes(DEVOLUCAO_PAT, "bom")}</select></div>
        <input class="input" id="dev-obs-${esc(e.id)}" maxlength="300" placeholder="Observação (opcional)" style="margin-top:8px">
        <button class="btn gold block" style="margin-top:10px" data-receber="${esc(e.id)}">Registrar devolução</button>
      </div>`).join("") : `<p class="small muted">Nenhum empréstimo em aberto.</p>`}
    </section>`;

  $("#pat-voltar").addEventListener("click", listarPatrimonio);
  $("#pat-emprestar")?.addEventListener("click", () => formEmprestar(it, disp));
  const arq = $("#pat-foto-arq"), env = $("#pat-foto-env"), msg = $("#pat-foto-msg");
  arq.addEventListener("change", () => { env.disabled = !arq.files[0]; });
  env.addEventListener("click", async () => {
    env.disabled = true; msg.textContent = "Enviando foto…";
    try {
      const imagem = await comprimirFoto(arq.files[0]);
      const up = await DB.patrimonioEnviarFoto(it.id, imagem);
      if (up.erro) { msg.textContent = up.erro; env.disabled = false; return; }
      const r2 = await DB.patrimonioFoto({ item_id: it.id, src: up.ref, unidade: $("#pat-foto-uni")?.value || null, legenda: $("#pat-foto-leg").value.trim() });
      if (r2?.erro) { msg.textContent = r2.erro; env.disabled = false; return; }
      toast("Foto guardada."); detalhePatrimonio(it.id);
    } catch (e) { msg.textContent = "Não foi possível ler esta foto. Tente outra."; env.disabled = false; }
  });
  corpoPat().querySelectorAll("[data-receber]").forEach((b) => b.addEventListener("click", async () => {
    const id = b.dataset.receber;
    b.disabled = true;
    const r2 = await DB.patrimonioReceber({ emprestimo_id: id, estado_devolucao: $(`#dev-est-${id}`).value, obs: $(`#dev-obs-${id}`).value.trim() });
    if (r2?.erro) { b.disabled = false; return toast(r2.erro); }
    toast("Devolução registrada."); detalhePatrimonio(it.id);
  }));
}

function formCadastrar() {
  corpoPat().innerHTML = `
    <button class="btn ghost btn-sm" id="pat-voltar" style="margin-bottom:12px">← Voltar à lista</button>
    <form class="card" id="pat-form">
      <span class="eyebrow">Cadastrar bem</span>
      <label class="small bold" style="display:flex;flex-direction:column;gap:6px;margin-top:12px">Nome do bem<input class="input" name="nome" required maxlength="120" placeholder="Ex.: Violino 4/4"></label>
      <label class="small bold" style="display:flex;flex-direction:column;gap:6px;margin-top:12px">Categoria<select class="input" name="categoria">${opcoes(CAT_PAT, "outro")}</select></label>
      <label class="small bold" style="display:flex;flex-direction:column;gap:6px;margin-top:12px">Quantidade<input class="input" name="quantidade" type="number" min="1" value="1"></label>
      <label class="small bold" style="display:flex;flex-direction:column;gap:6px;margin-top:12px">Marca<input class="input" name="marca" maxlength="80"></label>
      <label class="small bold" style="display:flex;flex-direction:column;gap:6px;margin-top:12px">Modelo<input class="input" name="modelo" maxlength="80"></label>
      <label class="small bold" style="display:flex;flex-direction:column;gap:6px;margin-top:12px">Nº de série<input class="input" name="numero_serie" maxlength="80"></label>
      <label class="small bold" style="display:flex;flex-direction:column;gap:6px;margin-top:12px">Local<input class="input" name="local" maxlength="120" placeholder="Sala, almoxarifado…"></label>
      <label class="small bold" style="display:flex;flex-direction:column;gap:6px;margin-top:12px">Estado de conservação<select class="input" name="estado">${opcoes(ESTADO_PAT, "bom")}</select></label>
      <label class="small bold" style="display:flex;align-items:center;gap:10px;margin-top:12px"><input type="checkbox" name="emprestavel"> Pode ser emprestado</label>
      <label class="small bold" style="display:flex;flex-direction:column;gap:6px;margin-top:12px">Observações<textarea class="input" name="observacoes" rows="2" maxlength="500"></textarea></label>
      <button class="btn gold block" style="margin-top:16px" type="submit">Cadastrar</button>
      <p class="small muted" id="pat-msg" aria-live="polite"></p>
    </form>`;
  $("#pat-voltar").addEventListener("click", listarPatrimonio);
  $("#pat-form").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const f = ev.currentTarget, btn = f.querySelector("button[type=submit]");
    const p = Object.fromEntries(new FormData(f).entries());
    p.emprestavel = f.querySelector("[name=emprestavel]").checked;
    p.quantidade = Number(p.quantidade || 1);
    btn.disabled = true;
    const r = await DB.patrimonioCadastrar(p);
    if (r?.erro) { btn.disabled = false; $("#pat-msg").textContent = r.erro; return; }
    toast(`Bem cadastrado: ${r.tombo}`); listarPatrimonio();
  });
}

async function formEmprestar(item, disp) {
  const alunos = (await DB.patrimonioAlunos())?.alunos || [];
  const previsao = (() => { const d = hoje(); d.setDate(d.getDate() + 30); return iso(d); })();
  corpoPat().innerHTML = `
    <button class="btn ghost btn-sm" id="pat-voltar" style="margin-bottom:12px">← Voltar ao bem</button>
    <form class="card" id="emp-form">
      <span class="eyebrow">Emprestar · ${esc(item.nome)}</span>
      <label class="small bold" style="display:flex;flex-direction:column;gap:6px;margin-top:12px">Quem vai pegar
        <select class="input" name="tipo"><option value="aluno">Aluno(a)</option><option value="terceiro">Pessoa de fora ou instituição</option></select></label>
      <div data-t="aluno"><label class="small bold" style="display:flex;flex-direction:column;gap:6px;margin-top:12px">Aluno(a)
        <select class="input" name="aluno_id"><option value="">Selecione…</option>${alunos.map((a) => `<option value="${esc(a.id)}">${esc(a.nome)} — ${esc(a.matricula || "")}</option>`).join("")}</select></label></div>
      <div data-t="terceiro" hidden>
        <label class="small bold" style="display:flex;flex-direction:column;gap:6px;margin-top:12px">Nome<input class="input" name="t_nome" maxlength="120"></label>
        <label class="small bold" style="display:flex;flex-direction:column;gap:6px;margin-top:12px">CPF / CNPJ<input class="input" name="t_doc" maxlength="30"></label>
        <label class="small bold" style="display:flex;flex-direction:column;gap:6px;margin-top:12px">Telefone<input class="input" name="t_tel" maxlength="30"></label>
      </div>
      <label class="small bold" style="display:flex;flex-direction:column;gap:6px;margin-top:12px">Quantidade (disponível: ${disp})<input class="input" name="quantidade" type="number" min="1" max="${disp}" value="1"></label>
      <label class="small bold" style="display:flex;flex-direction:column;gap:6px;margin-top:12px">Devolver até<input class="input" name="previsao" type="date" value="${previsao}"></label>
      <label class="small bold" style="display:flex;flex-direction:column;gap:6px;margin-top:12px">Estado na saída<select class="input" name="estado_saida">${opcoes(ESTADO_PAT, "bom")}</select></label>
      <label class="small bold" style="display:flex;flex-direction:column;gap:6px;margin-top:12px">Finalidade<input class="input" name="finalidade" maxlength="200" placeholder="Ex.: estudo em casa, evento…"></label>
      <button class="btn gold block" style="margin-top:16px" type="submit">Registrar empréstimo</button>
      <p class="small muted" id="emp-msg" aria-live="polite"></p>
    </form>`;
  const form = $("#emp-form");
  const trocarTipo = () => { const t = form.querySelector("[name=tipo]").value; form.querySelector('[data-t="aluno"]').hidden = t !== "aluno"; form.querySelector('[data-t="terceiro"]').hidden = t !== "terceiro"; };
  form.querySelector("[name=tipo]").addEventListener("change", trocarTipo);
  $("#pat-voltar").addEventListener("click", () => detalhePatrimonio(item.id));
  form.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const btn = form.querySelector("button[type=submit]");
    const v = Object.fromEntries(new FormData(form).entries());
    const p = { item_id: item.id, tipo: v.tipo, aluno_id: v.aluno_id || null, quantidade: Number(v.quantidade || 1), previsao: v.previsao, estado_saida: v.estado_saida, finalidade: v.finalidade || "", data_saida: iso(hoje()),
      terceiro: { nome: v.t_nome || "", documento: v.t_doc || "", telefone: v.t_tel || "" } };
    btn.disabled = true;
    const r = await DB.patrimonioEmprestar(p);
    if (r?.erro) { btn.disabled = false; $("#emp-msg").textContent = r.erro; return; }
    toast(`Empréstimo ${r.numero} registrado.`); detalhePatrimonio(item.id);
  });
}

/* ----- Painel do transporte: iniciar e encerrar rota ----- */
async function painelRota() {
  const box = $("#painel-rota");
  if (!box) return;
  const hora = (iso) => new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  let rotas;
  try { rotas = await DB.rotas(); } catch (err) { box.innerHTML = `<p class="muted small">${esc(err.message)}</p>`; return; }
  if (!$("#painel-rota")) return;
  const andamento = rotas.find((r) => r.em_andamento);

  if (!andamento) {
    box.innerHTML = `
      <span class="eyebrow">Transporte · rota parada</span>
      <div class="field mt-12" style="margin-bottom:14px"><label for="sel-rota">Qual rota vai fazer?</label>
        <select id="sel-rota">${rotas.map((r) => `<option value="${esc(r.id)}">${esc(r.nome)}</option>`).join("")}</select></div>
      <button class="btn gold block" id="btn-iniciar">${icon("flag")} Iniciar rota</button>
      <p class="small muted" style="margin:12px 0 0">Depois de iniciar, ligue o <b style="color:var(--text-2)">Traccar Client</b>. Sem rota iniciada, nenhuma posição aparece para as famílias.</p>`;
    $("#btn-iniciar").addEventListener("click", async (e) => {
      e.currentTarget.disabled = true;
      try { await DB.iniciarRota($("#sel-rota").value); toast("Rota iniciada! Ligue o Traccar."); painelRota(); }
      catch (err) { e.currentTarget.disabled = false; toast(err.message); }
    });
    return;
  }

  const sinal = await DB.ultimaPosicao().catch(() => null);
  if (!$("#painel-rota")) return;
  const seg = sinal ? Math.round((Date.now() - new Date(sinal.atualizado_em)) / 1000) : null;
  const gps = DB.modo === "demo" ? `<span class="ao-vivo"></span> GPS simulado`
    : seg === null ? `<span class="ponto-alerta"></span> Aguardando o GPS — o Traccar está ligado?`
    : seg > 60 ? `<span class="ponto-alerta"></span> Último sinal há ${Math.round(seg / 60)} min — confira o Traccar`
    : `<span class="ao-vivo"></span> GPS chegando · há ${seg}s`;
  box.innerHTML = `
    <div class="row-between"><span class="eyebrow">Rota em andamento</span><span class="chip gold">desde ${hora(andamento.iniciada_em)}</span></div>
    <div class="tc-tit" style="margin-top:8px">${esc(andamento.nome)}</div>
    <p class="small gps-linha">${gps}</p>
    <button class="btn block" id="btn-encerrar" style="margin-top:14px">${icon("check")} Encerrar rota</button>`;
  $("#btn-encerrar").addEventListener("click", () => {
    const bg = sheet(`<h3>Encerrar a rota?</h3>
      <p class="muted">A van some do mapa das famílias na hora. Depois, desligue o Traccar no celular.</p>
      <div class="btn-row" style="margin-top:18px"><button class="btn ghost" data-close>Voltar</button><button class="btn gold" style="flex:1" data-sim>Encerrar</button></div>`);
    bg.querySelector("[data-sim]").addEventListener("click", async (e) => {
      e.currentTarget.disabled = true;
      try { await DB.encerrarRota(andamento.id); bg.remove(); toast("Rota encerrada. Desligue o Traccar."); painelRota(); }
      catch (err) { e.currentTarget.disabled = false; toast(err.message); }
    });
  });
  clearTimeout(pararPainel);
  pararPainel = setTimeout(painelRota, 10000);
}

/* ----- Matrícula (assistente em etapas) ----- */
function telaMatricula(params) {
  const d = { projetoId: params.get("projeto") || "", turmaId: "", usaVan: false, pontoVan: "", cadUnico: false, autorizaImagem: false, aceiteLgpd: false };
  let passo = 0;
  const PASSOS = ["Responsável", "Aluno", "Turma", "Transporte", "Termos"];

  const campos = {
    0: () => `
      <div class="field"><label for="m-resp">Nome do responsável</label><input id="m-resp" autocomplete="name" maxlength="120" value="${esc(d.respNome || "")}"></div>
      <div class="field"><label for="m-par">Parentesco</label><select id="m-par">${["Mãe", "Pai", "Avó/Avô", "Tio(a)", "Responsável legal", "O próprio aluno (maior de idade)"].map((p) => `<option ${d.parentesco === p ? "selected" : ""}>${p}</option>`).join("")}</select></div>
      <div class="field"><label for="m-tel">WhatsApp</label><input id="m-tel" type="tel" inputmode="tel" autocomplete="tel" maxlength="20" placeholder="(27) 9 0000-0000" value="${esc(d.respTel || "")}"></div>`,
    1: () => `
      <div class="field"><label for="m-aluno">Nome completo do aluno</label><input id="m-aluno" maxlength="120" value="${esc(d.alunoNome || "")}"></div>
      <div class="field"><label for="m-nasc">Data de nascimento</label><input id="m-nasc" type="date" max="${iso(hoje())}" value="${esc(d.nascimento || "")}"></div>
      <div class="field"><label for="m-escola">Escola</label><input id="m-escola" maxlength="120" placeholder="Escola onde estuda" value="${esc(d.escola || "")}"></div>
      <div class="field"><label for="m-serie">Ano / série</label><input id="m-serie" maxlength="40" placeholder="Ex.: 6º ano" value="${esc(d.serie || "")}"></div>
      <div class="field"><label>A família tem CadÚnico?</label><div class="pills" data-bool="cadUnico"><button type="button" class="${d.cadUnico ? "on" : ""}" data-v="1">Sim</button><button type="button" class="${!d.cadUnico ? "on" : ""}" data-v="0">Não</button></div>
      <span class="hint">Só perguntamos sim ou não. Não pedimos número de NIS nem documentos pelo app.</span></div>`,
    2: () => `
      <div class="field"><label for="m-proj">Projeto</label><select id="m-proj"><option value="">Escolha…</option>${PROJETOS.filter((p) => !p.oculto).map((p) => `<option value="${p.id}" ${d.projetoId === p.id ? "selected" : ""}>${esc(p.nome)}</option>`).join("")}</select></div>
      <div id="m-turmas" class="turma-opcoes"></div>`,
    3: () => `
      <div class="field"><label>Vai usar a van gratuita?</label><div class="pills" data-bool="usaVan"><button type="button" class="${d.usaVan ? "on" : ""}" data-v="1">Sim</button><button type="button" class="${!d.usaVan ? "on" : ""}" data-v="0">Não</button></div></div>
      <div class="field" id="m-ponto-wrap" ${d.usaVan ? "" : "hidden"}><label for="m-ponto">Ponto de embarque</label><select id="m-ponto">${ROTAS_VAN[ROTA_PADRAO].paradas.filter((p) => !p.nome.startsWith("Sede") && !p.nome.startsWith("Instituto")).map((p) => `<option ${d.pontoVan === p.nome ? "selected" : ""}>${esc(p.nome)}</option>`).join("")}</select></div>`,
    4: () => `
      <label class="check"><input type="checkbox" id="m-lgpd" ${d.aceiteLgpd ? "checked" : ""}><span>Li e aceito o <a href="#/privacidade" target="_blank">termo de uso de dados</a>. Os dados servem só para a matrícula, frequência, transporte e prestação de contas dos projetos (LGPD).</span></label>
      <label class="check"><input type="checkbox" id="m-img" ${d.autorizaImagem ? "checked" : ""}><span>Autorizo o uso de imagem do aluno em fotos e vídeos de divulgação do Instituto. <em>(opcional)</em></span></label>
      <div class="resumo card inset mt-16">
        <span class="eyebrow">Resumo</span>
        <p><b>${esc(d.alunoNome || "—")}</b> · ${esc(projeto(d.projetoId)?.nome || "—")}<br>
        <span class="muted">${esc(turma(d.turmaId)?.nome || "—")} · ${turma(d.turmaId) ? turma(d.turmaId).dias.map((x) => DIAS[x]).join(" e ") + " " + turma(d.turmaId).inicio : ""}</span><br>
        <span class="muted">Van: ${d.usaVan ? esc(d.pontoVan) : "não"}</span></p>
      </div>`,
  };

  const coletar = () => {
    const v = (id) => $("#" + id)?.value.trim() ?? "";
    if (passo === 0) Object.assign(d, { respNome: v("m-resp"), parentesco: v("m-par"), respTel: v("m-tel") });
    if (passo === 1) Object.assign(d, { alunoNome: v("m-aluno"), nascimento: v("m-nasc"), escola: v("m-escola"), serie: v("m-serie") });
    if (passo === 2) d.projetoId = v("m-proj");
    if (passo === 3) d.pontoVan = d.usaVan ? v("m-ponto") : "";
    if (passo === 4) { d.aceiteLgpd = $("#m-lgpd").checked; d.autorizaImagem = $("#m-img").checked; }
  };
  const validar = () => {
    if (passo === 0) {
      if (d.respNome.length < 3) return "Informe o nome do responsável.";
      if (d.respTel.replace(/\D/g, "").length < 10) return "Informe um WhatsApp válido com DDD.";
    }
    if (passo === 1) {
      if (d.alunoNome.split(/\s+/).length < 2) return "Informe o nome completo do aluno.";
      if (!d.nascimento || parseData(d.nascimento) >= hoje()) return "Informe a data de nascimento.";
    }
    if (passo === 2 && !d.turmaId) return "Escolha a turma.";
    if (passo === 4 && !d.aceiteLgpd) return "É preciso aceitar o termo de uso de dados.";
    return "";
  };

  const renderTurmas = () => {
    const box = $("#m-turmas");
    if (!box) return;
    const ts = TURMAS.filter((t) => t.projeto === d.projetoId && !t.ensaio);
    box.innerHTML = !d.projetoId ? "" : ts.length ? ts.map((t) => `<button type="button" class="turma-op ${d.turmaId === t.id ? "on" : ""}" data-turma="${t.id}">
        <b>${esc(t.nome)}</b><span>${t.dias.map((x) => DIAS_LONGOS[x]).join(" e ")} · ${t.inicio}–${t.fim}</span>
        <span>${esc(t.local)}</span><em>${t.vagas == null ? "Inscrições abertas" : t.vagas > 0 ? `${t.vagas} vaga${t.vagas > 1 ? "s" : ""}` : "Lista de espera"}</em></button>`).join("")
      : `<p class="muted small">Sem turmas abertas neste projeto. Fale com a secretaria.</p>`;
    box.querySelectorAll("[data-turma]").forEach((b) => b.addEventListener("click", () => { d.turmaId = b.dataset.turma; renderTurmas(); }));
  };

  const render = () => {
    view.innerHTML = `
      <div class="passos">${PASSOS.map((p, i) => `<span class="${i < passo ? "feito" : i === passo ? "atual" : ""}"><i>${i < passo ? icon("check") : i + 1}</i><small>${p}</small></span>`).join("")}</div>
      <div class="trilha-prog"><i style="width:${(passo / (PASSOS.length - 1)) * 100}%"></i>${serra("serra-prog")}</div>
      <h2 class="passo-tit">${["Quem é o responsável?", "Sobre o aluno", "Escolha a turma", "Transporte", "Termos e confirmação"][passo]}</h2>
      <form id="f-mat" novalidate>${campos[passo]()}
        <div class="btn-row mt-16" style="margin-top:24px">
          ${passo > 0 ? `<button type="button" class="btn ghost" id="m-voltar">${icon("chevL")}</button>` : ""}
          <button type="submit" class="btn gold" style="flex:1">${passo < PASSOS.length - 1 ? "Continuar" : "Enviar matrícula"} ${icon("arrow")}</button>
        </div>
      </form>
      ${modoNote()}`;
    view.scrollTop = 0;
    view.querySelectorAll("[data-bool]").forEach((g) => g.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
      d[g.dataset.bool] = b.dataset.v === "1";
      g.querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b));
      if (g.dataset.bool === "usaVan") $("#m-ponto-wrap").hidden = !d.usaVan;
    })));
    if (passo === 2) {
      renderTurmas();
      $("#m-proj").addEventListener("change", (e) => { d.projetoId = e.target.value; d.turmaId = ""; renderTurmas(); });
    }
    $("#m-voltar")?.addEventListener("click", () => { coletar(); passo--; render(); });
    $("#f-mat").addEventListener("submit", async (e) => {
      e.preventDefault();
      coletar();
      const erro = validar();
      if (erro) return toast(erro);
      if (passo < PASSOS.length - 1) { passo++; return render(); }
      const btn = e.submitter || e.target.querySelector("[type=submit]"); btn.disabled = true;
      try {
        const protocolo = await DB.solicitarMatricula(d);
        sucesso("Inscrição enviada!", `Protocolo <b style="color:var(--gold)">${esc(protocolo)}</b>.<br>A secretaria vai conferir os dados e confirmar a vaga de <b>${esc(d.alunoNome.split(" ")[0])}</b> pelo WhatsApp. Depois da matrícula, você recebe o código para acompanhar pelo app.`);
      } catch (err) { btn.disabled = false; toast(err.message); }
    });
  };
  render();
}

/* ----- Login por usuário e senha ----- */
function telaPedirLogin(motivo, voltar) {
  view.innerHTML = `
    <div class="auth">
      <div class="auth-serra">${serra()}</div>
      <img class="auth-logo" src="icons/logo-transparente.png" alt="Instituto Cultural das Montanhas">
      <h2>Entrar</h2>
      <p class="sub">${esc(motivo)}</p>
      <div class="seg" style="margin-bottom:18px">
        <button type="button" class="on" data-modo="familia">Família</button>
        <button type="button" data-modo="van">Motorista</button>
      </div>
      <form id="f-login" novalidate>
        <div data-campos="familia">
          <div class="input-wrap">${icon("user")}<input id="l-matricula" autocapitalize="characters" spellcheck="false" autocomplete="off" placeholder="Matrícula do aluno" maxlength="40"></div>
          <div class="input-wrap">${icon("lock")}<input id="l-codigo" type="password" autocapitalize="characters" spellcheck="false" autocomplete="off" placeholder="Código de acesso" maxlength="40"></div>
          <label class="check mt-12"><input type="checkbox" id="l-lembrar"><span>Manter neste aparelho. Só marque se o celular for seu.</span></label>
          <p class="small muted" style="margin:12px 0 0">O código é o mesmo do Portal da Família. Não tem? <a href="${waLink("Olá! Preciso do código de acesso do app do Instituto.")}" target="_blank" rel="noopener noreferrer">Peça à secretaria</a>.</p>
        </div>
        <div data-campos="van" hidden>
          <div class="input-wrap">${icon("user")}<input id="l-usuario" type="email" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="E-mail" maxlength="254"></div>
          <div class="input-wrap">${icon("lock")}<input id="l-senha" type="password" autocomplete="current-password" placeholder="Senha" maxlength="128"></div>
        </div>
        <button class="btn block" type="submit" style="margin-top:22px">Entrar ${icon("arrow")}</button>
      </form>
      ${DB.modo === "demo" ? protoNote("Demonstração: qualquer matrícula e código entram com a família de exemplo.") : ""}
    </div>`;
  let modoLogin = "familia";
  view.querySelectorAll("[data-modo]").forEach((b) => b.addEventListener("click", () => {
    modoLogin = b.dataset.modo;
    view.querySelectorAll("[data-modo]").forEach((x) => x.classList.toggle("on", x === b));
    view.querySelectorAll("[data-campos]").forEach((c) => { c.hidden = c.dataset.campos !== modoLogin; });
  }));
  $("#f-login").addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = e.submitter || e.target.querySelector("[type=submit]");
    btn.disabled = true;
    const senha = modoLogin === "familia" ? $("#l-codigo") : $("#l-senha");
    try {
      if (modoLogin === "familia") await DB.entrarFamilia($("#l-matricula").value, senha.value, $("#l-lembrar").checked);
      else await DB.entrar($("#l-usuario").value, senha.value);
      senha.value = "";
      await carregarSessao(); atualizarPontoSino(true);
      toast("Bem-vindo(a)!");
      if (location.hash === `#/${voltar}`) render(); else location.hash = `#/${voltar}`;
    } catch (err) {
      btn.disabled = false;
      senha.value = "";
      senha.focus();
      toast(err.message);
    }
  });
}

/* ----- Perfil ----- */
function telaPerfil() {
  if (!USUARIO) return telaPedirLogin("Entre para ver seus alunos, carteirinhas e matrículas.", "perfil");
  view.innerHTML = `
    <div class="perfil-topo">${serra("serra-perfil")}<img src="icons/logo-transparente.png" alt="Instituto Cultural das Montanhas"></div>
    ${ehEquipe() ? `<div class="card gold"><span class="eyebrow">Acesso da equipe</span><div style="font-weight:800;margin-top:6px">${PAPEL === "coordenacao" ? "Coordenação" : "Transporte"}</div><p class="small muted" style="margin:4px 0 12px">Você vê a van em tempo real e pode iniciar e encerrar as rotas.</p><a class="btn gold block" href="#/van">${icon("bus")} Operar a van</a>${PAPEL === "coordenacao" ? `<a class="btn block" style="margin-top:10px" href="#/patrimonio">${icon("shield")} Patrimônio</a>` : ""}</div>` : ""}
    <section class="section">
      <div class="section-head"><h2>Meus alunos</h2></div>
      ${ALUNOS.length ? ALUNOS.map((a, i) => `
        <div class="id-card mb-14">
          ${serra("serra-id")}
          <div class="id-top"><span class="eyebrow">Carteirinha digital</span><span class="chip ${a.status === "ativa" ? "gold" : ""}">${a.status === "ativa" ? "Ativa" : "Em análise"}</span></div>
          <h3>${esc(a.nome)}</h3>
          <div class="id-sub">${a.turmas.map((t) => esc(turma(t)?.nome || "")).join(" · ")}</div>
          <div class="id-bottom"><div><small>Matrícula</small><b>${esc(a.matricula)}</b>${a.usaVan ? `<small style="margin-top:10px">Van</small><b style="color:var(--text)">${esc(a.pontoVan)}</b>` : ""}</div>
          ${a.status === "ativa" ? `<div class="qr" aria-label="QR da carteirinha">${qrFake(a.matricula)}</div>` : ""}</div>
          ${a.usaVan ? `<details class="ponto-troca" style="margin-top:12px"><summary class="small"><b>Trocar ponto de embarque</b></summary>
            <form data-ponto="${esc(a.id)}" style="margin-top:10px"><div class="field"><label for="pt-${esc(a.id)}">Ponto de embarque</label>
            <select id="pt-${esc(a.id)}"><option value="" disabled ${ROTAS_VAN[ROTA_PADRAO].paradas.some((p) => p.nome === a.pontoVan) ? "" : "selected"}>Escolha seu ponto</option>${ROTAS_VAN[ROTA_PADRAO].paradas.filter((p) => !p.nome.startsWith("Sede") && !p.nome.startsWith("Instituto")).map((p) => `<option ${a.pontoVan === p.nome ? "selected" : ""}>${esc(p.nome)}</option>`).join("")}</select></div>
            <button class="btn gold block" type="submit">Pedir a troca</button><p class="small muted" style="margin:8px 0 0">O ponto só muda depois que a secretaria aceitar.</p></form></details>` : ""}
        </div>
        <div data-pedidos="${i}"></div>
        <div class="conq" data-conq="${i}"></div>
        <div class="pesq" data-pesq="${i}"></div>`).join("") : `<p class="muted small">Nenhum aluno cadastrado.</p>`}
      <a class="btn gold block" href="#/matricula">${icon("pen")} Nova matrícula</a>
      ${ehEquipe() ? "" : `<a class="btn ghost block" style="margin-top:12px" href="#/entrar">${icon("people")} Adicionar outro aluno</a>`}
    </section>
    <section class="section">
      <div class="card"><span class="eyebrow">Tamanho da letra</span>
        <div class="letra-btns" role="group" aria-label="Tamanho da letra">
          <button type="button" data-letra="0" aria-pressed="${letraAtual() === 0}">Normal</button>
          <button type="button" data-letra="1" aria-pressed="${letraAtual() === 1}">Maior</button>
          <button type="button" data-letra="2" aria-pressed="${letraAtual() === 2}">Muito maior</button>
        </div>
      </div>
    </section>
    <section class="section">
      <div class="card"><span class="eyebrow">Atualizar cadastro</span>
        <p class="small muted" style="margin:6px 0 14px">Preencha só o que mudou. A secretaria confere e atualiza o cadastro.</p>
        <form data-cadastro class="cad-form">
          <label>Telefone do responsável<input name="responsavel.telefone" inputmode="tel" maxlength="20" placeholder="(27) 99999-9999"></label>
          <label>CEP<input name="endereco.cep" inputmode="numeric" maxlength="9" placeholder="00000-000"></label>
          <label>Logradouro (rua)<input name="endereco.logradouro" maxlength="120"></label>
          <label>Número<input name="endereco.numero" maxlength="20"></label>
          <label>Bairro<input name="endereco.bairro" maxlength="120"></label>
          <label>Escola<input name="escolaridade.escola" maxlength="120"></label>
          <button class="btn block" style="margin-top:16px" type="submit">Enviar para a secretaria</button>
          <p class="small muted" data-cadastro-msg aria-live="polite" style="margin:10px 0 0"></p>
        </form>
      </div>
    </section>
    <section class="section">
      <div class="card"><span class="eyebrow">Perguntas frequentes</span>
        <input class="input" type="search" data-faq-busca placeholder="Buscar: van, falta, cadastro…" aria-label="Buscar nas perguntas" style="margin:10px 0 6px">
        <div data-faq>${FAQ.map((f) => `<details class="faq-item"><summary>${esc(f.p)}</summary><p class="small muted">${esc(f.r)}</p></details>`).join("")}</div>
      </div>
    </section>
    <section class="section">
      <a class="card row-between" href="#/servicos" style="gap:14px"><div><b>Serviços da família</b><div class="small muted">Declaração de matrícula, autorizações e instrumentos</div></div>${icon("chev", 'class="chev"')}</a>
    </section>
    <section class="section">
      <div class="card" id="push-card"><span class="eyebrow">Avisos no celular</span>
        <p class="small muted" style="margin:6px 0 14px">Receba aviso de aula cancelada, mudança de horário e comunicados do Instituto.</p>
        <button class="btn" data-push type="button">Ativar avisos</button>
        <p class="small muted" id="push-msg" style="margin:10px 0 0" aria-live="polite"></p>
      </div>
    </section>
    <section class="section">
      <div class="section-head"><h2>Instituto</h2></div>
      <div class="list">
        <a href="#/sobre"><span class="li-ico">${icon("mountain")}</span><div class="li-txt"><strong>O Instituto</strong><span>História, montanhas, equipe e transparência</span></div>${icon("chev", 'class="chev"')}</a>
        <a href="#/projetos"><span class="li-ico">${icon("music")}</span><div class="li-txt"><strong>Projetos</strong><span>Cultura e esporte</span></div>${icon("chev", 'class="chev"')}</a>
        <a href="#/noticias"><span class="li-ico">${icon("news")}</span><div class="li-txt"><strong>Notícias</strong><span>Direto do blog do Instituto</span></div>${icon("chev", 'class="chev"')}</a>
        <a href="#/doar"><span class="li-ico">${icon("heart")}</span><div class="li-txt"><strong>Doar</strong><span>PIX, FIA e Nota Premiada</span></div>${icon("chev", 'class="chev"')}</a>
        <a href="#/ouvidoria"><span class="li-ico">${icon("chat")}</span><div class="li-txt"><strong>Ouvidoria</strong><span>Elogios, dúvidas e reclamações</span></div>${icon("chev", 'class="chev"')}</a>
        <a href="#/privacidade"><span class="li-ico">${icon("shield")}</span><div class="li-txt"><strong>Privacidade e segurança</strong><span>Como protegemos os seus dados</span></div>${icon("chev", 'class="chev"')}</a>
        <a href="#" data-sair><span class="li-ico">${icon("logout")}</span><div class="li-txt"><strong>Sair</strong><span>${esc(USUARIO.email || "Sair deste aparelho")}</span></div>${icon("chev", 'class="chev"')}</a>
      </div>
    </section>
    ${modoNote()}`;
  view.querySelector("[data-push]")?.addEventListener("click", ativarAvisos);
  view.querySelector("[data-faq-busca]")?.addEventListener("input", (ev) => {
    const q = ev.target.value.trim().toLowerCase();
    view.querySelectorAll(".faq-item").forEach((el) => { el.style.display = !q || el.textContent.toLowerCase().includes(q) ? "" : "none"; });
  });
  view.querySelector("[data-cadastro]")?.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const form = ev.currentTarget, msg = form.querySelector("[data-cadastro-msg]"), btn = form.querySelector("button");
    const campos = {};
    form.querySelectorAll("input[name]").forEach((i) => { const v = i.value.trim(); if (v) campos[i.name] = v; });
    if (!Object.keys(campos).length) { msg.textContent = "Preencha pelo menos um campo."; return; }
    btn.disabled = true; msg.textContent = "Enviando…";
    const res = await DB.solicitarAtualizacao(alunoAtual(), campos);
    btn.disabled = false;
    if (!res || res.erro) { msg.textContent = res?.erro || "Não foi possível enviar agora."; return; }
    form.reset(); msg.textContent = "Pedido enviado. A secretaria vai confirmar.";
    const al = alunoAtual(); carregarPedidos(al, view.querySelector(`[data-pedidos="${ALUNOS.indexOf(al)}"]`));
  });
  view.querySelectorAll("[data-letra]").forEach((b) => b.addEventListener("click", () => {
    localStorage.setItem("icm.letra", b.dataset.letra);
    aplicarLetra();
    telaPerfil();
  }));
  ALUNOS.forEach((aluno, i) => {
    carregarPedidos(aluno, view.querySelector(`[data-pedidos="${i}"]`));
    const conq = view.querySelector(`[data-conq="${i}"]`);
    if (conq) carregarConquistas(aluno, conq);
    const pesq = view.querySelector(`[data-pesq="${i}"]`);
    if (pesq) carregarPesquisas(aluno, pesq);
  });
  view.querySelectorAll("[data-ponto]").forEach((f) => f.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const aluno = ALUNOS.find((x) => x.id === f.dataset.ponto);
    const ponto = f.querySelector("select").value;
    if (!ponto) return toast("Escolha o seu ponto de embarque.");
    const btn = f.querySelector("button"); btn.disabled = true;
    const r = await DB.atualizarPontoVan(aluno, ponto);
    btn.disabled = false;
    if (!r || r.erro) return toast(r?.erro || "Não foi possível salvar o ponto.");
    if (r.pendente) toast("Pedido enviado. O ponto muda quando a secretaria aceitar.");
    else { aluno.pontoVan = ponto; toast("Ponto de embarque atualizado"); }
    telaPerfil();
  }));
  view.querySelector("[data-sair]").addEventListener("click", async (e) => {
    e.preventDefault();
    await DB.sair(); await carregarSessao(); atualizarPontoSino(true);
    toast("Você saiu da sua conta."); location.hash = "#/inicio";
  });
}

/* ----- Meus pedidos: o que a família pediu e a resposta da secretaria ----- */
const CAMPOS_PEDIDO = { "van.ponto": "Ponto da van", "responsavel.telefone": "Telefone", "endereco.cep": "CEP", "endereco.logradouro": "Rua", "endereco.numero": "Número", "endereco.bairro": "Bairro", "escolaridade.escola": "Escola" };
async function carregarPedidos(aluno, box) {
  if (!box) return;
  const r = await DB.pedidos(aluno).catch(() => null);
  if (!box.isConnected || !r || r.erro || !(r.itens || []).length) return;
  const st = { pendente: ["Em análise", "warn"], aplicada: ["Aceito", "ok"], recusada: ["Recusado", ""] };
  box.innerHTML = `<div class="card mb-14"><span class="eyebrow">Meus pedidos</span>${r.itens.slice(0, 8).map((p) => {
    const [txt, cls] = st[p.status] || [p.status, ""];
    const oque = p.tipo === "justificativa" ? `Justificar a falta de ${fmtData(p.data)}` : Object.entries(p.campos || {}).map(([k, v]) => `${CAMPOS_PEDIDO[k] || k}: ${v}`).join(" · ");
    return `<div class="resumo-turma"><div class="grow"><b class="small">${esc(oque)}</b><div class="xs muted">Enviado em ${esc(fmtData(String(p.criado_em).slice(0, 10)))}${p.motivo_recusa ? ` · ${esc(p.motivo_recusa)}` : ""}</div></div><span class="chip ${cls}">${esc(txt)}</span></div>`;
  }).join("")}</div>`;
}

/* ----- Tamanho da letra (guardado neste aparelho) ----- */
function letraAtual() { return Math.min(2, Math.max(0, parseInt(localStorage.getItem("icm.letra") || "0", 10) || 0)); }
function aplicarLetra() { document.documentElement.dataset.letra = String(letraAtual()); }

/* ----- Conquistas do aluno: calculadas a partir da frequência ----- */
const CONQUISTAS = [
  { nome: "Primeira aula", ok: (t) => t.presencas >= 1, dica: "Vá à primeira aula" },
  { nome: "10 aulas presentes", ok: (t) => t.presencas >= 10, dica: "Chegue a 10 presenças" },
  { nome: "Sem faltas", ok: (t) => t.aulas >= 5 && t.faltas === 0, dica: "Termine um mês sem faltas" },
  { nome: "Frequência de 90%", ok: (t) => t.aulas >= 5 && (t.presencas + t.justificadas) / t.aulas >= 0.9, dica: "Mantenha 90% de frequência" },
];
async function carregarConquistas(aluno, box) {
  const r = await DB.servicoFamilia(aluno, "app_declaracao");
  if (!r || r.erro || !r.turmas) return;
  const t = r.turmas.reduce((acc, x) => ({
    presencas: acc.presencas + (x.presencas || 0), faltas: acc.faltas + (x.faltas || 0),
    justificadas: acc.justificadas + (x.justificadas || 0), aulas: acc.aulas + (x.aulas || 0) }),
    { presencas: 0, faltas: 0, justificadas: 0, aulas: 0 });
  box.innerHTML = `<div class="conq-card"><span class="eyebrow">Conquistas de ${esc(aluno.nome.split(" ")[0])}</span>
    <div class="conq-lista">${CONQUISTAS.map((c, k) => `<span class="conq-item ${c.ok(t) ? "ok" : ""}" style="--k:${k}">
      <i aria-hidden="true">${c.ok(t) ? "★" : "☆"}</i><span><b>${esc(c.nome)}</b><small>${c.ok(t) ? "Conquistada" : esc(c.dica)}</small></span></span>`).join("")}</div></div>`;
}

/* ----- Pesquisa de satisfação (a mesma do ICM; a resposta é anônima) ----- */
const ESCALA_LABELS = ["Péssimo", "Ruim", "Regular", "Bom", "Ótimo"];
async function carregarPesquisas(aluno, box) {
  const r = await DB.pesquisasAbertas(aluno);
  if (!r || r.erro || !(r.itens || []).length) return;
  r.itens.forEach((p) => {
    const valores = {};
    const card = document.createElement("div");
    card.className = "card pesq-card mb-14";
    card.innerHTML = `<span class="eyebrow">Sua opinião</span>
      <h3 style="margin:8px 0 12px">${esc(p.titulo)}</h3>
      ${(p.perguntas || []).map((q, k) => `<div class="pesq-q" data-qid="${esc(q.id)}" data-tipo="${esc(q.tipo)}" style="margin-bottom:14px">
        <div class="bold small" style="margin-bottom:8px">${k + 1}. ${esc(q.texto)}</div>
        ${q.tipo === "nps" ? `<div class="nota-btns">${Array.from({ length: 11 }, (_, n) => `<button type="button" data-v="${n}">${n}</button>`).join("")}</div>
          <div class="xs muted" style="display:flex;justify-content:space-between;margin-top:4px"><span>Nada provável</span><span>Muito provável</span></div>`
        : q.tipo === "escala" ? `<div class="nota-btns">${ESCALA_LABELS.map((t, n) => `<button type="button" data-v="${n + 1}" title="${t}">${n + 1}</button>`).join("")}</div>
          <div class="xs muted" style="margin-top:4px">${ESCALA_LABELS.join(" · ")}</div>`
        : q.tipo === "sim_nao" ? `<div class="nota-btns"><button type="button" data-v="sim">Sim</button><button type="button" data-v="nao">Não</button></div>`
        : `<textarea class="input" rows="2" maxlength="500" placeholder="Opcional"></textarea>`}
      </div>`).join("")}
      <button class="btn gold block" type="button" data-enviar>Enviar resposta</button>`;
    box.appendChild(card);
    card.querySelectorAll(".pesq-q").forEach((el) => {
      const qid = el.dataset.qid, tipo = el.dataset.tipo;
      el.querySelectorAll("[data-v]").forEach((b) => b.addEventListener("click", () => {
        const v = b.dataset.v === "sim" || b.dataset.v === "nao" ? b.dataset.v : Number(b.dataset.v);
        valores[qid] = v;
        el.querySelectorAll("[data-v]").forEach((x) => x.classList.toggle("on", x === b));
      }));
      const ta = el.querySelector("textarea");
      if (ta) ta.addEventListener("input", () => { valores[qid] = ta.value.trim(); });
      el.dataset.tipo = tipo;
    });
    card.querySelector("[data-enviar]").addEventListener("click", async (ev) => {
      const obrigatorias = [...card.querySelectorAll(".pesq-q")].filter((el) => el.dataset.tipo !== "texto");
      if (obrigatorias.some((el) => valores[el.dataset.qid] === undefined)) return toast("Responda todas as perguntas.");
      ev.currentTarget.disabled = true;
      const res = await DB.responderPesquisa(aluno, p.id, valores);
      if (!res || res.erro) { ev.currentTarget.disabled = false; return toast(res?.erro || "Não foi possível enviar agora."); }
      toast("Obrigado por responder!");
      card.remove();
    });
  });
}

/* ----- Projetos, notícias, doação, ouvidoria (conteúdo público) ----- */
function telaProjetos(params) {
  let area = params.get("area") || "todos";
  const render = () => {
    const visiveis = PROJETOS.filter((p) => !p.oculto);
    const areas = ["todos", ...new Set(visiveis.map((p) => p.area))];
    if (!areas.includes(area)) area = "todos";
    const lista = visiveis.filter((p) => area === "todos" || p.area === area);
    view.innerHTML = `
      <div class="seg">${areas.map((a) => `<button class="${a === area ? "on" : ""}" data-area="${esc(a)}">${esc(a === "todos" ? "Todos" : areaNome(a))}</button>`).join("")}</div>
      <div class="proj-list">${lista.map((p) => `<a class="proj-row" href="#/projeto/${p.id}">
          <img src="${esc(p.foto)}" alt="" loading="lazy">
          <div><span class="chip ${p.novo ? "gold" : ""}">${esc(p.tag)}</span><strong>${esc(p.nome)}</strong><p>${esc(p.resumo)}</p></div></a>`).join("")}</div>
      ${protoNote("Todos os projetos são <b>gratuitos</b>. A matrícula organiza as turmas e o transporte.")}`;
    view.querySelectorAll("[data-area]").forEach((b) => b.addEventListener("click", () => { area = b.dataset.area; render(); }));
  };
  render();
}

function telaProjeto(id) {
  const p = projeto(id);
  if (!p) return naoEncontrado();
  const ts = TURMAS.filter((t) => t.projeto === p.id);
  view.innerHTML = `
    <div class="cover"><img src="${esc(p.foto)}" alt="">${serra("serra-cover")}
      <div class="cv-body"><span class="chip outline">${esc(p.tag)}</span><h2>${esc(p.nome)}</h2></div></div>
    <p style="color:var(--text-2)">${esc(p.texto)}</p>
    <div class="info-list mt-16">
      ${p.publico ? `<div>${icon("people")}<div><small>Público</small><span>${esc(p.publico)}</span></div></div>` : ""}
      ${p.local ? `<div>${icon("pin")}<div><small>Local</small><span>${esc(p.local)}</span></div></div>` : ""}
    </div>
    ${ts.length ? `<section class="section"><div class="section-head"><h2>Turmas e horários</h2></div>
      ${ts.map((t) => `<div class="aula"><div class="aula-hora"><strong>${t.inicio}</strong><span>${t.fim}</span></div><div class="aula-body"><h3>${esc(t.nome)}</h3><p>${icon("calendar")} ${t.dias.map((x) => DIAS_LONGOS[x]).join(" e ")}</p><p>${icon("pin")} ${esc(t.local)}</p>${t.professor ? `<p>${icon("user")} ${esc(t.professor)}</p>` : ""}</div></div>`).join("")}</section>` : ""}
    <div class="btn-row" style="margin-top:26px">
      <a class="btn gold block" href="#/matricula?projeto=${p.id}">Fazer matrícula ${icon("arrow")}</a>
      <a class="btn ghost block" href="${waLink(`Olá! Gostaria de saber mais sobre o projeto ${p.nome}.`)}" target="_blank" rel="noopener noreferrer">${icon("whatsapp")} Tirar dúvidas</a>
    </div>
    <section class="section" id="proj-news-sec"><div class="section-head"><h2>Notícias do projeto</h2></div><div id="proj-news" class="news-list">${skeletonNews(2)}</div></section>`;
  if (!CATEGORIAS[p.categoria]) return $("#proj-news-sec").remove();
  buscarNoticias({ categoria: p.categoria, limit: 3 }).then((posts) => {
    const box = $("#proj-news"); if (!box) return;
    if (!posts.length) $("#proj-news-sec").remove(); else box.innerHTML = posts.map(newsItem).join("");
  }).catch(() => $("#proj-news-sec")?.remove());
}

function telaNoticias() {
  let cat = "";
  const cats = ["", "geral", "orquestra-jonice-tristao", "corais-das-montanhas", "musicalizacao-agricola", "scfv", "voleibol-feminino", "artes-marciais", "basquete"];
  view.innerHTML = `<div class="chips-scroll">${cats.map((c) => `<button class="${c === cat ? "on" : ""}" data-cat="${c}">${c ? catNome(c) : "Todas"}</button>`).join("")}</div><div id="news-box" class="news-list"></div>`;
  const carregar = async () => {
    const box = $("#news-box");
    box.innerHTML = skeletonNews(5);
    try {
      const posts = await buscarNoticias({ categoria: cat, limit: 20 });
      if (!$("#news-box")) return;
      box.innerHTML = posts.length ? newsFeature(posts[0]) + posts.slice(1).map(newsItem).join("") : `<p class="muted">Sem notícias nesta categoria.</p>`;
    } catch { box.innerHTML = `<p class="muted">Não foi possível carregar as notícias.</p>`; }
  };
  view.querySelectorAll("[data-cat]").forEach((b) => b.addEventListener("click", () => {
    cat = b.dataset.cat;
    view.querySelectorAll("[data-cat]").forEach((x) => x.classList.toggle("on", x === b));
    carregar();
  }));
  carregar();
}

async function telaNoticia(slug) {
  view.innerHTML = `<div class="skeleton" style="height:240px;margin:-8px -18px 0;border-radius:0"></div><div class="skeleton mt-16" style="height:28px"></div><div class="skeleton mt-12" style="height:160px"></div>`;
  const hashAtual = location.hash;
  try {
    const p = await buscarNoticia(slug);
    if (location.hash !== hashAtual) return;
    view.innerHTML = `<article class="article">
      ${p.capa_url ? `<div class="article-cover"><img src="${esc(absUrl(p.capa_url))}" alt=""></div>` : ""}
      <div class="news-meta" style="margin-top:14px"><span class="cat">${esc(catNome(p.categoria))}</span><span>${fmtData(p.publicado_em)}</span></div>
      <h1>${esc(p.titulo)}</h1>
      ${p.resumo ? `<p class="lead">${esc(p.resumo)}</p>` : ""}
      <div class="body">${sanitize(p.conteudo || "")}</div>
      <button class="btn block mt-16" id="btn-share">Compartilhar ${icon("arrow")}</button></article>`;
    $("#btn-share").addEventListener("click", async () => {
      const url = `${SITE}/blog-post.html?slug=${encodeURIComponent(slug)}`;
      if (navigator.share) { try { await navigator.share({ title: p.titulo, url }); } catch { /* cancelado */ } } else copiar(url, "Link copiado!");
    });
  } catch { view.innerHTML = `<div class="success"><div class="ok">${icon("news")}</div><h2>Ops!</h2><p class="muted">Não conseguimos abrir esta notícia.</p></div>`; }
}

function telaDoar() {
  view.innerHTML = `
    <section class="hero hero-serra" style="min-height:220px">
      <img src="${img("orquestra-1.jpg")}" alt="">
      <span class="eyebrow">Faça parte dessa história</span>
      <h2>Uma oportunidade pode <em>mudar uma vida.</em></h2>
      ${serra("serra-hero")}
    </section>
    <section class="card section">
      <span class="eyebrow">Doe pelo PIX</span>
      <div style="font-weight:800;margin-top:8px">${INSTITUTO.nome}</div>
      <div class="pix-box"><code>${INSTITUTO.cnpj}</code><button class="icon-btn" id="btn-pix" aria-label="Copiar chave PIX" style="color:var(--gold)">${icon("copy")}</button></div>
      <p class="small muted" style="margin:0">Chave PIX: CNPJ. No app do seu banco, cole a chave, informe o valor e <b style="color:var(--text-2)">confira o nome do Instituto antes de confirmar</b>. O Instituto nunca pede doação por outra chave.</p>
    </section>
    <section class="section">
      <div class="section-head"><h2>Outras formas de apoiar</h2></div>
      <div class="list">
        <a href="#" data-info="fia"><span class="li-ico">${icon("star")}</span><div class="li-txt"><strong>FIA — Imposto de Renda</strong><span>Destine parte do seu IR à infância</span></div>${icon("chev", 'class="chev"')}</a>
        <a href="#" data-info="nota"><span class="li-ico">${icon("doc")}</span><div class="li-txt"><strong>Nota Premiada Capixaba</strong><span>CPF na nota apoia o Instituto</span></div>${icon("chev", 'class="chev"')}</a>
        <a href="${waLink("Olá! Tenho interesse em ser patrocinador do Instituto.")}" target="_blank" rel="noopener noreferrer"><span class="li-ico">${icon("people")}</span><div class="li-txt"><strong>Seja patrocinador</strong><span>Empresas e leis de incentivo</span></div>${icon("chev", 'class="chev"')}</a>
      </div>
    </section>`;
  $("#btn-pix").addEventListener("click", () => copiar(INSTITUTO.cnpj.replace(/\D/g, ""), "Chave PIX copiada!"));
  view.querySelectorAll("[data-info]").forEach((el) => el.addEventListener("click", (e) => {
    e.preventDefault();
    if (el.dataset.info === "fia") sheet(`<h3>FIA · Infância e adolescência</h3><p class="muted">A destinação de parte do Imposto de Renda aos Fundos dos Direitos da Criança e do Adolescente fortalece iniciativas como as do Instituto, conforme as regras aplicáveis. Siga as orientações do CMDCA de Afonso Cláudio.</p><button class="btn block mt-16" data-close>Entendi</button>`);
    else sheet(`<h3>Nota Premiada Capixaba</h3><p class="muted">Cadastre-se no programa e escolha <b style="color:var(--text)">Instituto Tres Pontoes de Acao Social e Cultural - Instituto Cultural das Montanhas</b> como entidade apoiada. Depois, é só pedir CPF na nota.</p><button class="btn block mt-16" data-close>Entendi</button>`);
  }));
}

function telaOuvidoria() {
  view.innerHTML = `
    <div class="auth" style="justify-content:flex-start;padding-top:4px">
      <h2>Fale com o Instituto</h2>
      <p class="sub">Elogios, sugestões, dúvidas ou reclamações. Todas as mensagens são lidas pela coordenação.</p>
      <form id="f-ouv" novalidate>
        <div class="field"><label>Tipo de mensagem</label><div class="pills" data-pills>${["Elogio", "Sugestão", "Dúvida", "Reclamação"].map((t, i) => `<button type="button" class="${i === 0 ? "on" : ""}">${t}</button>`).join("")}</div></div>
        <div class="field"><label>Quer se identificar?</label><div class="seg"><button type="button" class="on" data-id="sim">Sim</button><button type="button" data-id="nao">Anônimo</button></div></div>
        <div id="ident-campos">
          <div class="field"><label for="o-nome">Nome</label><input id="o-nome" maxlength="120"></div>
          <div class="field"><label for="o-cont">E-mail ou telefone</label><input id="o-cont" maxlength="120"></div>
        </div>
        <div class="field"><label for="o-msg">Mensagem</label><textarea id="o-msg" maxlength="2000"></textarea></div>
        <button class="btn gold block" type="submit">Enviar mensagem ${icon("arrow")}</button>
      </form>
      <section class="section">
        <div class="section-head"><h2>Outros canais</h2></div>
        <div class="list">
          <a href="${waLink("Olá, tudo bem? Gostaria de saber mais sobre o Instituto Cultural das Montanhas")}" target="_blank" rel="noopener noreferrer"><span class="li-ico">${icon("whatsapp")}</span><div class="li-txt"><strong>WhatsApp</strong><span>${INSTITUTO.telefone}</span></div>${icon("chev", 'class="chev"')}</a>
          <a href="mailto:${INSTITUTO.ouvidoria}"><span class="li-ico">${icon("mail")}</span><div class="li-txt"><strong>E-mail da ouvidoria</strong><span>${INSTITUTO.ouvidoria}</span></div>${icon("chev", 'class="chev"')}</a>
          <a href="${INSTITUTO.instagram}" target="_blank" rel="noopener noreferrer"><span class="li-ico">${icon("instagram")}</span><div class="li-txt"><strong>Instagram</strong><span>@institutodasmontanhas</span></div>${icon("chev", 'class="chev"')}</a>
          <div class="li"><span class="li-ico">${icon("pin")}</span><div class="li-txt"><strong>Sede</strong><span>${INSTITUTO.endereco}</span></div></div>
        </div>
      </section>
      <section class="section">
        <div class="section-head"><h2>Acompanhar uma mensagem</h2></div>
        <div class="card">
          <div class="field"><label for="o-proto">Número do protocolo</label><input id="o-proto" maxlength="20" placeholder="OUV-2026-ABC123" autocapitalize="characters"></div>
          <button class="btn block" type="button" id="btn-proto">Consultar</button>
          <div id="proto-res" class="mt-16"></div>
        </div>
      </section>
    </div>`;
  view.querySelectorAll("[data-pills] button").forEach((b, _, all) => b.addEventListener("click", () => all.forEach((x) => x.classList.toggle("on", x === b))));
  view.querySelectorAll("[data-id]").forEach((b) => b.addEventListener("click", () => {
    view.querySelectorAll("[data-id]").forEach((x) => x.classList.toggle("on", x === b));
    $("#ident-campos").hidden = b.dataset.id === "nao";
  }));
  $("#f-ouv").addEventListener("submit", async (e) => {
    e.preventDefault();
    const msg = $("#o-msg").value.trim();
    if (msg.length < 10) return toast("Escreva uma mensagem com pelo menos 10 caracteres.");
    const tipo = view.querySelector("[data-pills] button.on")?.textContent.trim() || "Elogio";
    const identificado = view.querySelector("[data-id].on")?.dataset.id === "sim";
    const btn = e.target.querySelector("button[type=submit]");
    btn.disabled = true;
    const r = await DB.ouvidoriaEnviar({ tipo, mensagem: msg, identificado, nome: $("#o-nome")?.value, contato: $("#o-cont")?.value });
    btn.disabled = false;
    if (!r || r.erro || !r.protocolo) return toast(r?.erro || "Não foi possível enviar. Tente de novo.");
    sucesso("Mensagem recebida!", `Guarde o número do protocolo para acompanhar: <b>${esc(r.protocolo)}</b>. A coordenação vai ler e responder.`, "#/ouvidoria", "Nova mensagem", "check");
  });
  $("#btn-proto").addEventListener("click", async () => {
    const p = $("#o-proto").value.trim();
    if (!p) return toast("Digite o número do protocolo.");
    const box = $("#proto-res");
    box.innerHTML = `<p class="small muted">Consultando…</p>`;
    const r = await DB.ouvidoriaConsultar(p);
    if (!r || r.erro) { box.innerHTML = `<p class="small">${esc(r?.erro || "Não foi possível consultar.")}</p>`; return; }
    box.innerHTML = `<div class="card inset"><b>${esc(r.protocolo)}</b> · ${esc(r.tipo)}
      <div class="small muted">Recebida em ${esc(dataCompleta(r.criado_em))} · atualizada em ${esc(dataCompleta(r.atualizado_em))}</div>
      <div style="margin-top:8px"><span class="chip gold">${esc(STATUS_OUV[r.status] || r.status)}</span></div>
      ${r.resposta ? `<p style="margin:10px 0 0"><b>Resposta:</b> ${esc(r.resposta)}</p>` : `<p class="small muted" style="margin:10px 0 0">Ainda sem resposta.</p>`}</div>`;
  });
}

const STATUS_OUV = { recebida: "Recebida", em_analise: "Em análise", respondida: "Respondida", encerrada: "Encerrada" };
// "2026-03-10" ou "2026-03-10 14:20" -> "10/03/2026" ou "10/03/2026 às 14:20"
function dataCompleta(s) {
  if (!s) return "";
  const [d, t] = String(s).split(" ");
  const [y, m, dd] = d.split("-");
  return dd && m && y ? `${dd}/${m}/${y}${t ? " às " + t : ""}` : String(s);
}

/* ----- Resumo do mês para a família ----- */
const NOME_MES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
function nomeMes(ym) { const [a, m] = ym.split("-"); const n = NOME_MES[Number(m) - 1]; return `${n[0].toUpperCase()}${n.slice(1)} de ${a}`; }
function mesAtual() { const d = hoje(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; }
function mudaMes(ym, n) { const [a, m] = ym.split("-").map(Number); const d = new Date(a, m - 1 + n, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; }

/* Números que contam do zero até o valor (frequência, presenças...) */
function contar(raiz) {
  const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
  raiz.querySelectorAll("[data-conta]").forEach((el) => {
    const fim = Number(el.dataset.conta), suf = el.dataset.suf || "";
    if (!isFinite(fim) || calmo || fim === 0) return;
    const t0 = performance.now(), dur = 1100;
    const passo = (t) => { const k = Math.min(1, (t - t0) / dur); el.textContent = Math.round(fim * (1 - Math.pow(1 - k, 3))) + suf; if (k < 1) requestAnimationFrame(passo); };
    el.textContent = "0" + suf; requestAnimationFrame(passo);
  });
}

/* Confete discreto: 100% de presença no mês. Aparece uma vez por aluno e mês neste aparelho. */
function festejar(chave) {
  try { if (localStorage.getItem(chave)) return; localStorage.setItem(chave, "1"); } catch (e) { /* modo privado: festeja mesmo assim */ }
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const cores = ["#f5c542", "#5bd38a", "#5aa9ff", "#ff7aa8", "#ffffff"];
  for (let i = 0; i < 36; i++) {
    const c = document.createElement("i");
    c.className = "confete";
    c.style.left = Math.random() * 100 + "vw";
    c.style.background = cores[i % cores.length];
    c.style.animationDelay = Math.random() * 0.5 + "s";
    c.style.animationDuration = 1.8 + Math.random() * 1.2 + "s";
    c.style.setProperty("--gira", (Math.random() > .5 ? 1 : -1) * (360 + Math.random() * 360) + "deg");
    c.style.setProperty("--x", (Math.random() * 80 - 40) + "px");
    document.body.appendChild(c);
    setTimeout(() => c.remove(), 3600);
  }
}

function telaResumo(params) {
  if (!ALUNOS.length) {
    view.innerHTML = `<div class="auth"><h2>Resumo do mês</h2><p class="sub">Entre com a matrícula e o código do aluno para ver a frequência, as faltas e os comunicados do mês.</p><a class="btn gold block" href="#/entrar">Entrar</a></div>`;
    return;
  }
  const atual = mesAtual();
  const pedido = params?.get?.("mes") || "";
  let mes = /^\d{4}-\d{2}$/.test(pedido) && pedido <= atual ? pedido : atual;
  const desenhar = () => {
    view.innerHTML = `<div class="resumo-mes-nav">
        <button class="btn" data-mes="-1" aria-label="Mês anterior">‹</button>
        <h2>${esc(nomeMes(mes))}</h2>
        <button class="btn" data-mes="1" aria-label="Próximo mês" ${mes >= atual ? "disabled" : ""}>›</button></div>
      <div class="col-list">${ALUNOS.map((a, i) => `<section class="card" data-res="${i}"><span class="eyebrow">${esc(a.nome)}</span>
        <div class="skeleton" style="height:120px;margin-top:12px"></div></section>`).join("")}</div>`;
    view.querySelectorAll("[data-mes]").forEach((b) => b.addEventListener("click", () => { mes = mudaMes(mes, Number(b.dataset.mes)); desenhar(); }));
    ALUNOS.forEach((a, i) => carregarResumo(a, mes, view.querySelector(`[data-res="${i}"]`)));
  };
  desenhar();
}

async function carregarResumo(a, mes, box) {
  const r = await DB.resumoMes(a, mes);
  if (!box.isConnected) return;
  const cab = `<span class="eyebrow">${esc(a.nome)}</span>`;
  if (r.erro) { box.innerHTML = `${cab}<p class="small muted" style="margin-top:8px">${esc(r.erro)}</p>`; return; }
  const turmas = r.turmas || [], faltas = r.faltas || [], aus = r.ausencias || [], com = r.comunicados || [];
  const tot = turmas.reduce((s, t) => ({ aulas: s.aulas + t.aulas, P: s.P + t.P, F: s.F + t.F, J: s.J + t.J }), { aulas: 0, P: 0, F: 0, J: 0 });
  const freq = tot.aulas ? Math.round((tot.P + tot.J) / tot.aulas * 100) : null;
  const primeiro = (a.nome || "").split(" ")[0];
  const frase = !tot.aulas ? "Nenhuma aula com chamada neste mês."
    : tot.F === 0 ? `${esc(primeiro)} não teve faltas sem justificativa neste mês. Parabéns!`
    : tot.F >= 3 ? `${esc(primeiro)} teve ${tot.F} faltas sem justificativa. Procure a coordenação para combinarmos como ajudar.`
    : `${esc(primeiro)} teve ${tot.F} falta(s) sem justificativa neste mês.`;
  box.innerHTML = `${cab}
    <div class="resumo-total"><div><strong ${freq == null ? "" : `data-conta="${freq}" data-suf="%"`}>${freq == null ? "—" : freq + "%"}</strong><span>frequência</span></div>
      <div><strong data-conta="${tot.P}">${tot.P}</strong><span>presenças</span></div><div><strong class="${tot.F ? "txt-danger" : ""}" data-conta="${tot.F}">${tot.F}</strong><span>faltas</span></div>
      <div><strong data-conta="${tot.J}">${tot.J}</strong><span>justificadas</span></div></div>
    <p class="small" style="margin:10px 0 0">${frase}</p>
    ${turmas.length > 1 || (turmas.length && turmas[0].aulas) ? `<h3 class="resumo-sub">Por turma</h3>${turmas.map((t) => `<div class="resumo-turma"><div class="grow"><b>${esc(t.turma)}</b>
        <div class="small muted">${t.aulas} aula(s) · ${t.P} presença(s) · ${t.F} falta(s) · ${t.J} justificada(s)</div>
        <div class="resumo-barra"><span style="width:${t.freq ?? 0}%"></span></div></div><b>${t.freq == null ? "—" : t.freq + "%"}</b></div>`).join("")}` : ""}
    ${faltas.length ? `<h3 class="resumo-sub">Faltas</h3>${faltas.map((f) => `<div class="small resumo-linha"><b>${esc(dataCompleta(f.data))}</b> · ${esc(f.turma)} ${f.justificada ? `<span class="chip">justificada</span>` : `<span class="chip warn">sem justificativa</span>`}</div>`).join("")}
      ${faltas.some((f) => !f.justificada) && mes >= mudaMes(mesAtual(), -1) ? `<p class="small muted">Para justificar, use o quadro "Justificar faltas" na tela inicial (faltas dos últimos 30 dias).</p>` : ""}` : ""}
    ${aus.length ? `<h3 class="resumo-sub">Avisos de ausência enviados</h3>${aus.map((x) => `<div class="small resumo-linha"><b>${esc(dataCompleta(x.data))}</b>${x.turma ? " · " + esc(x.turma) : ""}${x.motivo ? ` — ${esc(x.motivo)}` : ""}</div>`).join("")}` : ""}
    <h3 class="resumo-sub">Comunicados do mês</h3>
    ${freq === 100 ? `<div class="resumo-festa">🎉 <b>100% de presença!</b> ${esc(primeiro)} foi a todas as aulas do mês.</div>` : ""}
    ${com.length ? com.map((c) => `<details class="resumo-com"><summary><b>${esc(c.titulo || "Comunicado")}</b> <span class="xs muted">${esc(dataCompleta(String(c.em).slice(0, 10)))}</span></summary><p class="small">${esc(c.texto || "")}</p></details>`).join("") : `<p class="small muted">Nenhum comunicado neste mês.</p>`}`;
  contar(box);
  if (freq === 100) festejar(`icm_festa_${a.matricula || a.nome}_${mes}`);
}

/* ---------- Estudar em casa: apostila online de cada turma (montada pelo professor no ICM) ---------- */
const ESTUDADO = "icmapp-estudado";
const estudados = () => { try { return new Set(JSON.parse(localStorage.getItem(ESTUDADO) || "[]")); } catch { return new Set(); } };
const marcarEstudado = (id, sim) => { const s = estudados(); sim ? s.add(id) : s.delete(id); try { localStorage.setItem(ESTUDADO, JSON.stringify([...s].slice(-500))); } catch {} };
const urlMaterial = (a) => (a && a.path ? `${APP_CONFIG.supabaseUrl}/storage/v1/object/public/materiais/${String(a.path).split("/").map(encodeURIComponent).join("/")}` : "");
const linkSeguro = (u) => (/^https?:\/\/\S+$/i.test(String(u || "").trim()) ? String(u).trim() : "");
const ICONE_MATERIAL = { pdf: "doc", audio: "music", imagem: "star", link: "arrow", texto: "pen" };

function telaEstudar() {
  if (!ALUNOS.length) {
    view.innerHTML = `<div class="auth"><h2>Estudar em casa</h2><p class="sub">Entre com a matrícula e o código do aluno para ver as partituras, músicas e tarefas que os professores prepararam.</p><a class="btn gold block" href="#/entrar">Entrar</a></div>`;
    return;
  }
  view.innerHTML = `<p class="small muted" style="margin:0 0 12px">Os professores montam aqui o material de cada turma, na ordem de estudo. Marque o que já estudou.</p>
    <div class="col-list">${ALUNOS.map((a, i) => `<section class="card" data-est="${i}"><span class="eyebrow">${esc(a.nome)}</span>
    <div class="skeleton" style="height:120px;margin-top:12px"></div></section>`).join("")}</div>`;
  ALUNOS.forEach((a, i) => carregarEstudar(a, view.querySelector(`[data-est="${i}"]`)));
}

async function carregarEstudar(a, box) {
  const r = await DB.apostilas(a);
  if (!box.isConnected) return;
  const cab = `<span class="eyebrow">${esc(a.nome)}</span>`;
  if (r.erro) { box.innerHTML = `${cab}<p class="small muted" style="margin-top:8px">${esc(r.erro)}</p>`; return; }
  const turmas = (r.turmas || []).filter((t) => (t.itens || []).length);
  if (!turmas.length) { box.innerHTML = `${cab}<p class="small muted" style="margin-top:8px">Ainda não há material de estudo nas turmas de ${esc((a.nome || "").split(" ")[0])}.</p>`; return; }
  const feitos = estudados(), d0 = hoje(), hojeIso = `${d0.getFullYear()}-${String(d0.getMonth() + 1).padStart(2, "0")}-${String(d0.getDate()).padStart(2, "0")}`;
  box.innerHTML = cab + turmas.map((t) => `<h3 class="resumo-sub">${esc(t.turma)}</h3>
    <ol class="estudo-lista">${t.itens.map((x, n) => {
      const url = x.tipo === "link" ? linkSeguro(x.url) : urlMaterial(x.arquivo);
      const chave = `${t.turma_id}:${x.id}`, feito = feitos.has(chave);
      const prazo = x.prazo ? `<span class="chip${x.prazo < hojeIso ? "" : " warn"}">Estudar até ${esc(fmtData(x.prazo))}</span>` : "";
      const acao = !url ? "" : x.tipo === "audio" ? `<audio controls preload="none" src="${esc(url)}"></audio>`
        : x.tipo === "imagem" ? `<a href="${esc(url)}" target="_blank" rel="noopener"><img class="estudo-img" loading="lazy" src="${esc(url)}" alt="${esc(x.titulo || "")}"></a>`
        : `<a class="btn ghost" href="${esc(url)}" target="_blank" rel="noopener">${icon(x.tipo === "pdf" ? "doc" : "arrow")} ${x.tipo === "pdf" ? "Abrir PDF" : "Abrir link"}</a>`;
      return `<li class="estudo-item${feito ? " feito" : ""}"><span class="estudo-num">${n + 1}</span><div class="grow">
        <div class="estudo-tit">${icon(ICONE_MATERIAL[x.tipo] || "doc")}<b>${esc(x.titulo || "")}</b></div>
        ${x.descricao ? `<p class="small" style="white-space:pre-wrap;margin:6px 0 0">${esc(x.descricao)}</p>` : ""}
        ${prazo ? `<div style="margin-top:6px">${prazo}</div>` : ""}
        ${acao ? `<div class="estudo-acao">${acao}</div>` : ""}
        <label class="estudo-feito"><input type="checkbox" data-feito="${esc(chave)}" ${feito ? "checked" : ""}> Já estudei</label></div></li>`;
    }).join("")}</ol>`).join("");
  box.querySelectorAll("[data-feito]").forEach((c) => c.addEventListener("change", () => { marcarEstudado(c.dataset.feito, c.checked); c.closest(".estudo-item").classList.toggle("feito", c.checked); }));
}

function telaServicos() {
  if (!ALUNOS.length) {
    view.innerHTML = `<div class="auth"><h2>Serviços da família</h2><p class="sub">Entre com a matrícula e o código do aluno para ver a declaração, as autorizações e os instrumentos.</p><a class="btn gold block" href="#/entrar">Entrar</a></div>`;
    return;
  }
  view.innerHTML = `<div class="col-list">${ALUNOS.map((a, i) => `<section class="card" data-srv="${i}">
    <span class="eyebrow">${esc(a.nome)}</span><div class="skeleton" style="height:120px;margin-top:12px"></div></section>`).join("")}</div>`;
  ALUNOS.forEach((a, i) => carregarServicos(a, view.querySelector(`[data-srv="${i}"]`)));
}

async function carregarServicos(a, box) {
  const [aut, emp] = await Promise.all([DB.servicoFamilia(a, "app_autorizacoes"), DB.servicoFamilia(a, "app_emprestimos")]);
  const autHtml = aut.erro ? `<p class="small muted">${esc(aut.erro)}</p>`
    : (aut.itens || []).length ? aut.itens.map((i) => `<div class="card inset mb-14"><b>${esc(i.titulo)}</b>
        <p class="small muted" style="margin:6px 0">${esc(i.texto)}</p>
        ${i.prazo ? `<div class="small">Responder até ${esc(dataCompleta(i.prazo))}</div>` : ""}
        ${i.status === "assinada"
          ? `<div class="chip gold" style="margin-top:8px">Autorizado por ${esc(i.assinada_por)} em ${esc(dataCompleta(i.assinada_em))}</div>`
          : `<form data-aut="${esc(i.id)}" style="margin-top:10px"><div class="field"><label>Nome completo de quem autoriza</label><input maxlength="120" required></div>
             <button class="btn gold block" type="submit">Autorizar</button></form>`}</div>`).join("")
    : `<p class="small muted">Nenhuma autorização por enquanto.</p>`;
  const empHtml = emp.erro ? `<p class="small muted">${esc(emp.erro)}</p>`
    : (emp.itens || []).length ? emp.itens.map((e) => `<div class="card inset mb-14"><b>${esc(e.item)}</b> · ${esc(e.quantidade)}x
        <div class="small muted">Retirado em ${esc(dataCompleta(e.data_saida))} · ${e.data_devolucao ? "devolvido em " + esc(dataCompleta(e.data_devolucao)) : "com o aluno"}</div></div>`).join("")
    : `<p class="small muted">Nenhum instrumento emprestado.</p>`;

  box.innerHTML = `<span class="eyebrow">${esc(a.nome)}</span>
    <div class="section-head" style="margin-top:14px"><h2>Declaração de matrícula</h2></div>
    <button class="btn block" type="button" data-decl>Gerar declaração (salvar em PDF)</button>
    <div class="section-head" style="margin-top:18px"><h2>Autorizações</h2></div>${autHtml}
    <div class="section-head" style="margin-top:18px"><h2>Instrumentos emprestados</h2></div>${empHtml}`;

  box.querySelector("[data-decl]").addEventListener("click", async (ev) => {
    ev.currentTarget.disabled = true;
    const r = await DB.servicoFamilia(a, "app_declaracao");
    ev.currentTarget.disabled = false;
    if (!r || r.erro) return toast(r?.erro || "Não foi possível gerar a declaração.");
    abrirDeclaracao(r);
  });
  box.querySelectorAll("[data-aut]").forEach((f) => f.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const nome = f.querySelector("input").value.trim();
    const btn = f.querySelector("button"); btn.disabled = true;
    const r = await DB.servicoFamilia(a, "app_autorizar", { p_id: f.dataset.aut, p_nome: nome });
    if (!r || r.erro) { btn.disabled = false; return toast(r?.erro || "Não foi possível registrar."); }
    toast("Autorização registrada. Obrigado!");
    carregarServicos(a, box);
  }));
}

// Abre a declaração numa janela própria, pronta para "Salvar como PDF" pela impressora do aparelho
function abrirDeclaracao(r) {
  const linhas = r.turmas.map((t) => `<tr><td>${esc(t.turma)}</td><td>${esc(t.projeto)}</td><td>${(t.dias || []).map((d) => DIAS[d]).join(", ")}</td>
    <td>${esc(t.inicio || "")}–${esc(t.fim || "")}</td><td>${esc(dataCompleta(t.entrada))}</td><td>${t.presencas}</td><td>${t.faltas}</td><td>${t.justificadas}</td><td>${t.aulas}</td></tr>`).join("");
  const w = window.open("", "_blank");
  if (!w) return toast("O navegador bloqueou a janela. Permita pop-ups para este site.");
  w.document.write(`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Declaração de matrícula</title>
    <style>body{font-family:Georgia,serif;margin:40px;color:#111}h1{font-size:20px;text-align:center}table{width:100%;border-collapse:collapse;font-size:12px;margin-top:18px}
    td,th{border:1px solid #999;padding:6px;text-align:left}p{line-height:1.6;font-size:14px}.assina{margin-top:60px;text-align:center;font-size:13px}</style></head><body>
    <h1>Declaração de matrícula</h1>
    <p>Declaramos, para os devidos fins, que <b>${esc(r.aluno.nome)}</b>, nascido(a) em ${esc(dataCompleta(r.aluno.nascimento))}, matrícula <b>${esc(r.aluno.matricula)}</b>,
    está matriculado(a) no Instituto Cultural das Montanhas nas turmas abaixo.</p>
    <table><tr><th>Turma</th><th>Projeto</th><th>Dias</th><th>Horário</th><th>Entrada</th><th>Pres.</th><th>Faltas</th><th>Just.</th><th>Aulas</th></tr>${linhas}</table>
    <p style="font-size:12px;color:#444">Assiduidade: presenças e justificadas sobre o total de aulas realizadas. Emitido em ${esc(r.emitido_em)}.</p>
    <div class="assina">____________________________________<br>Secretaria do Instituto</div>
    <script>window.onload=function(){setTimeout(function(){window.print();},300);};</script></body></html>`);
  w.document.close();
}

function telaSobre() {
  const maxB = BAIRROS_ATENDIDOS[0][1];
  view.innerHTML = `
    <section class="hero hero-serra" style="min-height:250px">
      <img src="${img("coral-1.jpg")}" alt="">
      <span class="eyebrow">Desde 16 de agosto de 2021</span>
      <h2>Nas trilhas da cultura, <em>guiamos cada passo.</em></h2>
      ${serra("serra-hero")}
    </section>
    <p style="color:var(--text-2);margin-top:22px">Fundado em Afonso Cláudio, o Instituto Cultural das Montanhas cria oportunidades reais para quem mais precisa, unindo cultura, esporte e educação. A razão social homenageia um dos símbolos da região: <b style="color:var(--text)">Instituto Três Pontões de Ação Social e Cultural</b>.</p>

    <section class="section"><div class="list">
      <div class="li"><span class="li-ico">${icon("compass")}</span><div class="li-txt"><strong>Missão</strong><span>${esc(INSTITUTO.missao)}</span></div></div>
      <div class="li"><span class="li-ico">${icon("mountain")}</span><div class="li-txt"><strong>Visão</strong><span>${esc(INSTITUTO.visao)}</span></div></div>
      <div class="li"><span class="li-ico">${icon("heart")}</span><div class="li-txt"><strong>Valores</strong><span>${esc(INSTITUTO.valores)}</span></div></div>
    </div></section>

    <section class="section">
      <div class="section-head"><h2>Nossas montanhas</h2></div>
      ${MONTANHAS.map((m) => `<div class="mont-linha">${icon("mountain")}<div><b>${esc(m.nome)}</b><p>${esc(m.texto)}</p></div></div>`).join("")}
    </section>

    <section class="section">
      <div class="section-head"><h2>A escalada até aqui</h2></div>
      <div class="escalada">${LINHA_DO_TEMPO.map((t, i) => `<div class="degrau" style="--n:${i}"><strong>${t.ano}</strong>${t.marcos.map((m) => `<p>${esc(m)}</p>`).join("")}</div>`).join("")}</div>
    </section>

    <section class="section">
      <div class="section-head"><h2>Quem atendemos</h2></div>
      <div class="stats">
        <div class="stat"><strong>494</strong><span>alunos em 2025</span></div>
        <div class="stat"><strong>100%</strong><span>de escola pública</span></div>
        <div class="stat"><strong>42%</strong><span>com CadÚnico</span></div>
        <div class="stat"><strong>67,6%</strong><span>usam o transporte</span></div>
      </div>
      <div class="card mt-16"><span class="eyebrow">Alunos por bairro</span>
        <div class="barras-h">${BAIRROS_ATENDIDOS.map(([b, n]) => `<div><span>${esc(b)}</span><i style="width:${(n / maxB) * 100}%"></i><b>${n}</b></div>`).join("")}</div></div>
    </section>

    <section class="section">
      <div class="section-head"><h2>Parceiros</h2></div>
      <div class="parceiros">${PARCEIROS.map((p) => `<span>${esc(p)}</span>`).join("")}</div>
    </section>

    <section class="section">
      <div class="section-head"><h2>Transparência</h2></div>
      <div class="list">
        <a href="${SITE}/transparencia.html" target="_blank" rel="noopener noreferrer"><span class="li-ico">${icon("doc")}</span><div class="li-txt"><strong>Documentos e termos de fomento</strong><span>Estatuto, atas, certificados e contas</span></div>${icon("chev", 'class="chev"')}</a>
        <a href="${SITE}/perfil-dos-atendidos.html" target="_blank" rel="noopener noreferrer"><span class="li-ico">${icon("people")}</span><div class="li-txt"><strong>Perfil dos atendidos</strong><span>Dados sociais completos</span></div>${icon("chev", 'class="chev"')}</a>
        <a href="${SITE}/assets/docs/relatorio-anual-2025.pdf" target="_blank" rel="noopener noreferrer"><span class="li-ico">${icon("book")}</span><div class="li-txt"><strong>Relatório anual 2025</strong><span>Conquistas e números do ano</span></div>${icon("chev", 'class="chev"')}</a>
      </div>
    </section>
    <div class="rodape-serra">${serra()}<p><b>${INSTITUTO.razao}</b><br>CNPJ ${INSTITUTO.cnpj}<br>${INSTITUTO.endereco}</p></div>`;
}

function telaPrivacidade() {
  view.innerHTML = `
    <div class="auth" style="justify-content:flex-start;padding-top:4px">
      <h2>Privacidade e segurança</h2>
      <p class="sub">Como o app protege os dados das famílias e dos alunos.</p>
      <div class="list">
        <div class="li"><span class="li-ico">${icon("lock")}</span><div class="li-txt"><strong>Acesso por código</strong><span>Cada aluno tem um código próprio, entregue pela secretaria. A secretaria pode trocá-lo a qualquer momento, e tentativas erradas bloqueiam o acesso por 15 minutos.</span></div></div>
        <div class="li"><span class="li-ico">${icon("shield")}</span><div class="li-txt"><strong>Cada família vê só o que é seu</strong><span>O próprio banco de dados confere o código e entrega só as informações daquele aluno, mesmo por fora do app.</span></div></div>
        <div class="li"><span class="li-ico">${icon("doc")}</span><div class="li-txt"><strong>Dados mínimos</strong><span>Pedimos só o necessário. CadÚnico é apenas sim/não; não coletamos CPF, NIS ou documentos pelo app.</span></div></div>
        <div class="li"><span class="li-ico">${icon("bus")}</span><div class="li-txt"><strong>Van sem histórico</strong><span>Só a posição atual, só durante a rota e só para famílias de alunos que usam o transporte.</span></div></div>
        <div class="li"><span class="li-ico">${icon("people")}</span><div class="li-txt"><strong>Imagem só com autorização</strong><span>O uso de foto ou vídeo do aluno depende de autorização separada e opcional.</span></div></div>
        <div class="li"><span class="li-ico">${icon("mail")}</span><div class="li-txt"><strong>Seus direitos (LGPD)</strong><span>Peça acesso, correção ou exclusão dos dados pela ouvidoria: ${INSTITUTO.ouvidoria}</span></div></div>
      </div>
    </div>`;
}

function sucesso(titulo, texto, href = "#/inicio", rotulo = "Voltar ao início", ico = "check") {
  view.innerHTML = `<div class="auth"><div class="success"><div class="ok">${icon(ico)}</div><h2>${titulo}</h2><p class="muted">${texto}</p>
    <a class="btn block" style="margin-top:24px" href="${href}">${rotulo}</a></div></div>`;
}
function naoEncontrado() { sucesso("Trilha não encontrada", "Este endereço não existe no app.", "#/inicio", "Voltar ao início", "compass"); }

// QR decorativo (não é um QR real; na versão final vem um QR assinado pelo servidor).
function qrFake(seed) {
  let h = 0; for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const n = 21; let rects = "";
  const finder = (x, y) => `<rect x="${x}" y="${y}" width="7" height="7" fill="#1b1d21"/><rect x="${x + 1}" y="${y + 1}" width="5" height="5" fill="#eceef1"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3" fill="#1b1d21"/>`;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    if ((x < 8 && y < 8) || (x > 12 && y < 8) || (x < 8 && y > 12)) continue;
    h = (h * 1103515245 + 12345) >>> 0;
    if ((h >>> 16) & 1) rects += `<rect x="${x}" y="${y}" width="1" height="1"/>`;
  }
  return `<svg viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges"><g fill="#1b1d21">${rects}</g>${finder(0, 0)}${finder(14, 0)}${finder(0, 14)}</svg>`;
}

/* ---------- Avisos (sino) ---------- */
// Mostra: notificações enviadas pelo ICM, comunicados, autorizações e faltas do aluno, e as próximas apresentações.
// A bolinha só aparece quando há algum aviso que este aparelho ainda não abriu.
const SINO_VISTOS = "icmapp-sino-vistos";
const SINO_ICONE = { aviso: "bell", comunicado: "news", autorizacao: "pen", falta: "info", apresentacao: "music" };
let sinoCache = null;
function sinoVistos() { try { return new Set(JSON.parse(localStorage.getItem(SINO_VISTOS) || "[]")); } catch { return new Set(); } }

async function itensSino(forcar) {
  if (!forcar && sinoCache && Date.now() - sinoCache.em < 60000) return sinoCache.itens;
  const varios = ALUNOS.length > 1;
  const listas = ALUNOS.length
    ? await Promise.all(ALUNOS.map((a) => DB.sino(a).then((r) => (r.itens || []).map((i) => ({ ...i, aluno: varios && !/^(push|com):/.test(i.id) ? (a.nome || "").split(" ")[0] : "", chave: /^(push|com):/.test(i.id) ? i.id : i.id + "@" + a.matricula }))).catch(() => [])))
    : [await DB.sinoPublico().then((r) => (r.itens || []).map((i) => ({ ...i, chave: i.id }))).catch(() => [])];
  const mapa = new Map();
  listas.flat().forEach((i) => { if (!mapa.has(i.chave)) mapa.set(i.chave, i); });
  // Próximas apresentações (até 30 dias)
  const limite = new Date(hoje().getTime() + 30 * 864e5);
  APRESENTACOES.filter((a) => { const d = parseData(a.data); return d >= hoje() && d <= limite; }).slice(0, 2).forEach((a) => {
    const chave = "apr:" + a.data + ":" + a.titulo;
    mapa.set(chave, { id: chave, chave, tipo: "apresentacao", titulo: a.titulo, texto: `${fmtData(a.data)}${a.local ? " · " + a.local : ""}`, url: "#/calendario?aba=apresentacoes", em: a.data });
  });
  // Ordem: pendências da família, depois avisos e comunicados (mais novos primeiro), por fim as apresentações
  const grupo = (i) => (i.tipo === "falta" || i.tipo === "autorizacao" ? 0 : i.tipo === "apresentacao" ? 2 : 1);
  const itens = [...mapa.values()].sort((a, b) => (grupo(a) - grupo(b)) || (grupo(a) === 2 ? String(a.em).localeCompare(String(b.em)) : String(b.em || "").localeCompare(String(a.em || ""))));
  sinoCache = { em: Date.now(), itens };
  return itens;
}

async function atualizarPontoSino(forcar) {
  const itens = await itensSino(forcar).catch(() => []);
  const vistos = sinoVistos(), btn = $("#btn-avisos");
  const novos = itens.filter((i) => !vistos.has(i.chave)).length;
  btn.querySelector(".dot")?.remove();
  if (novos) btn.insertAdjacentHTML("beforeend", '<span class="dot"></span>');
  btn.classList.toggle("tem-novo", !!novos);
  btn.setAttribute("aria-label", novos ? `Avisos (${novos} novo${novos > 1 ? "s" : ""})` : "Avisos");
}

function quandoSino(i) {
  if (!i.em) return "";
  const s = String(i.em);
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return fmtData(s);
  const d = new Date(s), dias = Math.floor((hoje() - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5);
  return dias <= 0 ? "hoje" : dias === 1 ? "ontem" : dias < 7 ? `há ${dias} dias` : d.toLocaleDateString("pt-BR");
}

$("#btn-avisos").addEventListener("click", async () => {
  const bg = sheet(`<h3>Avisos</h3><div class="list" data-sino><div class="skeleton" style="height:64px;margin-bottom:10px"></div><div class="skeleton" style="height:64px"></div></div>
    <button class="btn block" style="margin-top:20px" data-close>Fechar</button>`);
  const itens = await itensSino(true).catch(() => []);
  const vistos = sinoVistos();
  const box = bg.querySelector("[data-sino]");
  if (!box) return;
  box.innerHTML = itens.length ? itens.map((i) => {
    const tag = i.url ? "a" : "div", novo = !vistos.has(i.chave);
    return `<${tag} class="li sino-item${novo ? " novo" : ""}"${i.url ? ` href="${esc(i.url)}" data-close` : ""}>
      <span class="li-ico">${icon(SINO_ICONE[i.tipo] || "bell")}</span>
      <div class="li-txt"><strong>${esc(i.titulo || "Aviso")}${i.aluno ? ` <span class="xs muted">· ${esc(i.aluno)}</span>` : ""}</strong><span>${esc(i.texto || "")}</span>
      <span class="xs muted">${esc(quandoSino(i))}</span></div></${tag}>`;
  }).join("") : `<p class="small muted" style="padding:12px 0">Nenhum aviso por enquanto.${ALUNOS.length ? "" : " Entre com a matrícula do aluno para ver também os avisos da turma."}</p>`;
  itens.forEach((i) => vistos.add(i.chave));
  localStorage.setItem(SINO_VISTOS, JSON.stringify([...vistos].slice(-300)));
  atualizarPontoSino();
});

view.addEventListener("click", (e) => {
  const b = e.target.closest("[data-lembrar]");
  if (b) { b.style.color = "var(--gold)"; toast("Lembrete criado: " + b.dataset.lembrar); }
});

/* ---------- Roteador ---------- */
const ABAS = ["inicio", "aulas", "calendario", "van", "perfil"];
const TITULOS = { estudar: "Estudar em casa", resumo: "Resumo do mês", patrimonio: "Patrimônio", servicos: "Serviços da família", projeto: "", projetos: "Projetos", noticia: "Notícia", noticias: "Notícias", doar: "Doar", ouvidoria: "Ouvidoria", sobre: "O Instituto", matricula: "Matrícula", privacidade: "Privacidade", entrar: "Entrar" };
const MAE = { estudar: "inicio", resumo: "inicio", patrimonio: "perfil", servicos: "perfil", projeto: "inicio", projetos: "inicio", noticia: "inicio", noticias: "inicio", matricula: "perfil", doar: "inicio", ouvidoria: "perfil", sobre: "perfil", privacidade: "perfil", entrar: "perfil" };

function render() {
  if (pararVan) { pararVan(); pararVan = null; }
  clearTimeout(pararPainel);
  const hash = location.hash.replace(/^#\/?/, "") || "inicio";
  const [caminho, query = ""] = hash.split("?");
  const [rota, param] = caminho.split("/");
  const params = new URLSearchParams(query);
  const ehAba = ABAS.includes(rota);

  $("#btn-voltar").hidden = ehAba;
  $("#brand").hidden = !ehAba;
  $("#topbar-title").hidden = ehAba;
  $("#topbar-title").textContent = TITULOS[rota] ?? "";
  const abaAtiva = ehAba ? rota : MAE[rota] || "";
  document.querySelectorAll("#tabbar a").forEach((a) => a.classList.toggle("active", a.dataset.tab === abaAtiva));
  moverPontoAba();
  view.classList.toggle("sem-pad", rota === "van");

  const telas = {
    inicio: telaInicio, estudar: telaEstudar, resumo: () => telaResumo(params), aulas: telaAulas, calendario: () => telaCalendario(params), van: telaVan, perfil: telaPerfil, patrimonio: telaPatrimonio,
    projetos: () => telaProjetos(params), projeto: () => telaProjeto(param),
    matricula: () => telaMatricula(params), noticias: telaNoticias, noticia: () => telaNoticia(decodeURIComponent(param || "")),
    doar: telaDoar, ouvidoria: telaOuvidoria, servicos: telaServicos, sobre: telaSobre, privacidade: telaPrivacidade,
    entrar: () => telaPedirLogin("Digite a matrícula e o código do outro aluno.", "perfil"),
  };
  (telas[rota] || naoEncontrado)();
  if (rota === "inicio") contarNumeros();
  view.scrollTop = 0;
  view.classList.remove("enter"); void view.offsetWidth; view.classList.add("enter");
}

// Sem zoom de pinça na página (o iPhone ignora user-scalable=no). O mapa continua com zoom próprio.
["gesturestart", "gesturechange", "gestureend"].forEach((ev) =>
  document.addEventListener(ev, (e) => { if (!e.target.closest?.(".leaflet-container")) e.preventDefault(); }, { passive: false }));
document.addEventListener("touchmove", (e) => {
  if (e.touches.length > 1 && !e.target.closest(".leaflet-container")) e.preventDefault();
}, { passive: false });

$("#btn-voltar").addEventListener("click", () => { if (history.length > 1) history.back(); else location.hash = "#/inicio"; });
window.addEventListener("hashchange", render);

// ---- Animações e efeitos (respeitam "reduzir movimento") ----
const reduzirMovimento = matchMedia("(prefers-reduced-motion: reduce)").matches;

// Números da tela inicial sobem de zero até o valor.
function contarNumeros() {
  if (reduzirMovimento) return;
  view.querySelectorAll(".stat strong").forEach((el) => {
    const m = /^(\D*)(\d+)(.*)$/.exec(el.textContent.trim());
    if (!m) return;
    const [, pre, num, pos] = m;
    const alvo = Number(num), t0 = performance.now(), dur = 1100;
    const passo = (t) => {
      const k = Math.min(1, (t - t0) / dur), v = Math.round(alvo * (1 - Math.pow(1 - k, 3)));
      el.textContent = `${pre}${v}${pos}`;
      if (k < 1 && el.isConnected) requestAnimationFrame(passo);
    };
    requestAnimationFrame(passo);
  });
}

// Parallax leve: a foto da capa desce mais devagar que o texto.
view.addEventListener("scroll", () => {
  if (reduzirMovimento) return;
  const img = view.querySelector(".hero.capa img");
  if (img) img.style.translate = `0 ${view.scrollTop * 0.3}px`;
}, { passive: true });

// Ondulação ao tocar + vibração curta quando o aparelho permite.
document.addEventListener("pointerdown", (e) => {
  const el = e.target.closest(".card, .quick a, .tabbar a, .btn, .stat");
  if (!el) return;
  if (!reduzirMovimento) {
    if (getComputedStyle(el).position === "static") el.style.position = "relative";
    const r = el.getBoundingClientRect(), d = Math.max(r.width, r.height) * 2;
    const onda = document.createElement("span");
    onda.className = "ripple";
    onda.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`;
    el.appendChild(onda);
    onda.addEventListener("animationend", () => onda.remove());
  }
  navigator.vibrate?.(8);
});

// Inclinação 3D leve dos cards com mouse (não aparece no toque).
document.addEventListener("pointermove", (e) => {
  if (reduzirMovimento || e.pointerType !== "mouse") return;
  const card = e.target.closest?.(".card");
  if (!card) return;
  const r = card.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
  card.style.transform = `perspective(700px) rotateX(${(-y * 5).toFixed(2)}deg) rotateY(${(x * 6).toFixed(2)}deg)`;
});
document.addEventListener("pointerout", (e) => {
  const card = e.target.closest?.(".card");
  if (card && !card.contains(e.relatedTarget)) card.style.transform = "";
});

// Ponto dourado que desliza até a aba ativa do menu inferior.
const tabDot = document.createElement("span");
tabDot.className = "tab-dot";
$("#tabbar").appendChild(tabDot);
function moverPontoAba() {
  const a = document.querySelector("#tabbar a.active");
  if (!a) { tabDot.style.opacity = 0; return; }
  tabDot.style.opacity = 1;
  tabDot.style.left = `${a.offsetLeft + a.offsetWidth / 2 - 3}px`;
}

// Abertura: "Transformando vidas em 3 2 1 . . ." e só então mostra o app.
function contagemAbertura() {
  return new Promise((pronto) => {
    const num = $("#contagem");
    if (!num) return pronto();
    let n = 3;
    const passo = () => {
      n--;
      num.textContent = n;
      num.style.animation = "none"; void num.offsetWidth; num.style.animation = "";
      if (n > 1) return setTimeout(passo, 650);
      num.insertAdjacentHTML("afterend", " <i>.</i> <i>.</i> <i>.</i>");
      setTimeout(pronto, 1300);
    };
    setTimeout(passo, 750);
  });
}

Promise.all([DB.carregarPublico().finally(carregarSessao).finally(render), contagemAbertura()])
  .finally(() => { $("#splash")?.classList.add("hide"); contarNumeros(); atualizarPontoSino(true); });
// Confere avisos novos quando o app volta para a tela
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") atualizarPontoSino(); });

if ("serviceWorker" in navigator && location.protocol === "https:") {
  // Procura versão nova ao abrir e sempre que o app volta para a tela;
  // quando a versão nova assume, recarrega uma vez.
  const haviaControle = Boolean(navigator.serviceWorker.controller);
  let recarregou = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (haviaControle && !recarregou) { recarregou = true; location.reload(); }
  });
  navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then((reg) => {
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") reg.update().catch(() => {}); });
  }).catch(() => {});
}

// ---- Avisos no celular (Web Push) ----
function bytesDaChave(b64) {
  const base = (b64 + "=".repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(base), (c) => c.charCodeAt(0));
}
async function ativarAvisos() {
  const set = (t) => { const m = $("#push-msg"); if (m) m.textContent = t; };
  const ios = /iphone|ipad/i.test(navigator.userAgent);
  const instalado = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  if (ios && !instalado) return set("No iPhone, primeiro adicione o app à Tela de Início (botão Compartilhar) e abra por lá.");
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
    return set("Este aparelho ou navegador não aceita avisos.");
  }
  const permissao = await Notification.requestPermission();
  if (permissao !== "granted") return set("Sem permissão, os avisos não chegam. Você pode liberar nas configurações do navegador.");
  try {
    const reg = await navigator.serviceWorker.ready;
    const sub = (await reg.pushManager.getSubscription()) ||
      (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytesDaChave(APP_CONFIG.vapidPublicKey) }));
    const r = await DB.avisosInscrever(sub.toJSON());
    if (r.erro) return set(r.erro);
    set(r.aluno ? "Avisos ativados neste aparelho para o aluno da sua família." : "Avisos ativados neste aparelho.");
  } catch {
    set("Não foi possível ativar os avisos neste aparelho.");
  }
}

aplicarLetra();
