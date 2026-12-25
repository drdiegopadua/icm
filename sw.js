/* Service worker: guarda o app no aparelho para abrir e fazer chamada sem internet.
   Estratégia: tenta a rede primeiro (pega atualizações); sem rede, usa a cópia guardada. */
const CACHE = 'icm-app-v85';
const ARQUIVOS = [
  './', 'index.html', 'manifest.webmanifest', 'assets/favicon.ico', 'assets/icon-192.png', 'assets/icon-512.png', 'assets/apple-touch-icon.png', 'assets/icm-marca.png', 'assets/icm-logo-branca.png', 'assets/icm-logo-escura.png',
  'css/design-system.css', 'css/app.css', 'css/report.css', 'css/revista.css',
  'js/config.js', 'js/vendor/supabase.js', 'js/vendor/qrcode.min.js', 'js/vendor/jsQR.js',
  'js/core/util.js', 'js/core/icons.js', 'js/core/marca.js', 'js/core/auth.js', 'js/core/auth-supabase.js', 'js/core/ui.js', 'js/core/extras.js', 'js/core/listas.js', 'js/core/fotos.js', 'js/core/geo.js',
  'js/data/constants.js', 'js/data/seed.js', 'js/data/seed-comunidade.js', 'js/data/seed-gestao.js', 'js/data/store.js', 'js/data/store-supabase.js',
  'js/data/api.js', 'js/data/api-patrimonio.js', 'js/data/api-comunidade.js', 'js/data/api-gestao.js', 'js/data/api-rotina.js', 'js/data/exportar-periodo.js', 'js/data/api-chat.js', 'js/data/api-calendario.js', 'js/data/api-pedagogico.js', 'js/data/api-apostila.js', 'js/data/api-integridade.js', 'js/data/api-financeiro.js', 'js/data/api-bolsas.js', 'js/data/seed-financeiro.js',
  'js/pages/login.js', 'js/pages/dashboard.js', 'js/pages/alunos.js', 'js/pages/aluno-form.js', 'js/pages/aluno-detalhe.js',
  'js/pages/projetos.js', 'js/pages/turma.js', 'js/pages/apostila.js', 'js/pages/turmas.js', 'js/pages/eventos.js', 'js/pages/relatorios.js', 'js/pages/patrimonio.js',
  'js/pages/voluntarios.js', 'js/pages/espera.js', 'js/pages/reunioes.js', 'js/pages/certificados.js', 'js/pages/doadores.js',
  'js/pages/associados.js', 'js/pages/pesquisas.js', 'js/pages/agenda.js', 'js/pages/estoque.js', 'js/pages/equipe.js',
  'js/pages/avisos.js', 'js/pages/avisos-faltas.js', 'js/pages/melhorias.js', 'js/pages/portal.js', 'js/pages/assinaturas.js', 'js/pages/assinaturas-equipe.js', 'js/pages/rotina.js', 'js/pages/chamada.js',
  'js/pages/dados.js', 'js/pages/admin.js', 'js/pages/chat.js', 'js/pages/calendario.js', 'js/pages/grade-semanal.js', 'js/pages/mapa-atendidos.js', 'js/pages/cadastros.js', 'js/pages/financeiro.js', 'js/pages/bolsistas.js', 'js/pages/pendencias.js', 'js/pages/compras.js', 'js/pages/campanhas.js', 'js/pages/social.js', 'js/pages/governanca.js', 'js/pages/conselho.js', 'js/pages/voluntario-portal.js', 'js/data/api-voluntariado.js', 'js/pages/importar.js', 'js/reports/reports-financeiro.js', 'js/reports/reports.js', 'js/pages/gestao-pedagogica.js', 'js/pages/impacto.js', 'js/pages/evento-transporte.js', 'js/reports/reports-comunidade.js', 'js/reports/reports-bolsas.js', 'js/reports/reports-fechamento.js', 'js/reports/relatorio-anual.js', 'js/reports/reports-gestao.js', 'js/reports/reports-mrosc.js', 'js/app.js'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(ARQUIVOS.map(a => c.add(a).catch(() => null)))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('icm-app-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return; // só arquivos do próprio sistema
  e.respondWith(
    fetch(req).then(res => { if (res.ok) { const copia = res.clone(); caches.open(CACHE).then(c => c.put(req, copia)); } return res; })
      .catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('index.html')))
  );
});
