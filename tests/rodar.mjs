// Roda os testes automáticos do ICM Sistema no modo demonstração (dados fictícios).
// Uso:  node tests/rodar.mjs            (precisa do Google Chrome ou Edge instalado; não usa internet nem o banco real)
//       node tests/rodar.mjs patrimônio  (só os casos cujo nome contém a palavra)
// Sem dependências: servidor de arquivos próprio + Chrome sem janela controlado pelo protocolo DevTools.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FILTRO = (process.argv[2] || '').toLowerCase();
const EMAIL = { admin: 'admin@icm.org', coordenacao: 'coordenacao@icm.org', secretaria: 'secretaria@icm.org', professor: 'carlos@icm.org' };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.pdf': 'application/pdf' };

// ---------- servidor de arquivos ----------
const srv = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(RAIZ, p);
  if (!f.startsWith(RAIZ) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  fs.createReadStream(f).pipe(res);
});
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${srv.address().port}`;

// ---------- Chrome sem janela ----------
const candidatos = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const CHROME = candidatos.find(c => fs.existsSync(c));
if (!CHROME) { console.error('Chrome/Edge não encontrado. Informe o caminho em CHROME=...'); process.exit(2); }
const perfil = fs.mkdtempSync(path.join(os.tmpdir(), 'icm-testes-'));
const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${perfil}`, '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--window-size=1280,900', 'about:blank'], { stdio: 'ignore' });
const portaArq = path.join(perfil, 'DevToolsActivePort');
const t0 = Date.now(); while (!fs.existsSync(portaArq)) { if (Date.now() - t0 > 20000) throw new Error('Chrome não abriu'); await new Promise(r => setTimeout(r, 100)); }
const porta = fs.readFileSync(portaArq, 'utf8').split('\n')[0].trim();
const alvo = (await (await fetch(`http://127.0.0.1:${porta}/json/list`)).json()).find(t => t.type === 'page');
const ws = new WebSocket(alvo.webSocketDebuggerUrl);
await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let seq = 0; const pend = new Map(); const eventos = [];
ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } else if (d.method) eventos.push(d); };
const cdp = (method, params = {}) => new Promise(r => { const id = ++seq; pend.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
async function js(expr, ms = 120000) {
  const r = await Promise.race([cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }), new Promise(r => setTimeout(() => r({ timeout: true }), ms))]);
  if (r.timeout) throw new Error('tempo esgotado');
  if (r.result && r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception ? r.result.exceptionDetails.exception.description : r.result.exceptionDetails.text);
  return r.result && r.result.result ? r.result.result.value : undefined;
}
const espera = ms => new Promise(r => setTimeout(r, ms));
async function ate(expr, ms = 15000, msg) { const t = Date.now(); while (Date.now() - t < ms) { try { if (await js(expr, 5000)) return; } catch (e) { /* página carregando */ } await espera(150); } throw new Error(msg || 'tempo esgotado: ' + expr); }
await cdp('Page.enable'); await cdp('Runtime.enable');

const CAPTURA = `window.__erros = []; addEventListener('error', e => window.__erros.push(e.message)); addEventListener('unhandledrejection', e => window.__erros.push(String(e.reason && e.reason.message || e.reason)));`;
async function abrirComo(papel) {
  await cdp('Page.navigate', { url: `${BASE}/?demo` });
  await ate(`!!(window.ICM && ICM.auth && document.readyState === 'complete')`, 20000, 'o sistema não carregou');
  await js(`(async () => { try { const r = await navigator.serviceWorker.getRegistrations(); for (const x of r) await x.unregister(); } catch (e) {} })()`);
  await js(`sessionStorage.clear(); true`);
  await cdp('Page.navigate', { url: `${BASE}/?demo` });
  await ate(`!!document.querySelector('[data-demo="${EMAIL[papel]}"]')`, 20000, 'tela de login não apareceu');
  await js(`document.querySelector('[data-demo="${EMAIL[papel]}"]').click(); true`);
  await ate(`!!(ICM.auth.user && ICM.auth.user() && ICM.app && document.querySelector('.page'))`, 20000, 'login de demonstração falhou');
  await js(CAPTURA + fs.readFileSync(path.join(RAIZ, 'tests/casos.js'), 'utf8') + '; true');
}

// ---------- roda ----------
let falhas = 0, passou = 0;
try {
  await cdp('Page.navigate', { url: `${BASE}/?demo` });
  await ate(`!!(window.ICM && ICM.auth)`, 20000, 'o sistema não carregou');
  await js(CAPTURA + fs.readFileSync(path.join(RAIZ, 'tests/casos.js'), 'utf8') + '; true');
  const lista = await js(`__ICM_TESTES.casos.map((c, i) => ({ i, nome: c.nome, papel: c.papel }))`);
  const escolhidos = lista.filter(c => !FILTRO || c.nome.toLowerCase().includes(FILTRO));
  const ordem = ['admin', 'coordenacao', 'secretaria', 'professor'];
  console.log(`\nICM Sistema — ${escolhidos.length} teste(s) no modo demonstração\n`);
  for (const papel of ordem) {
    const meus = escolhidos.filter(c => c.papel === papel); if (!meus.length) continue;
    await abrirComo(papel);
    console.log(`  como ${papel}:`);
    for (const c of meus) {
      const t = Date.now();
      let r;
      try { r = await js(`(async () => { const c = __ICM_TESTES.casos[${c.i}]; try { await c.fn(); return { ok: true }; } catch (e) { return { ok: false, msg: String(e && e.message || e) }; } })()`, 180000); }
      catch (e) { r = { ok: false, msg: e.message }; }
      const s = ((Date.now() - t) / 1000).toFixed(1) + 's';
      if (r.ok) { passou++; console.log(`    ✔ ${c.nome} (${s})`); } else { falhas++; console.log(`    ✘ ${c.nome} (${s})\n        → ${r.msg}`); }
      await js(`document.querySelectorAll('.modal-backdrop, .modal-wrap, .report-viewer, .nx4-paleta-fundo, .foto-cheia').forEach(x => x.remove()); document.body.style.overflow = ''; true`).catch(() => { });
    }
  }
} catch (e) { falhas++; console.error('\nFalha ao preparar os testes: ' + e.message); }
finally {
  console.log(`\n${passou} passaram, ${falhas} falharam.\n`);
  ws.close(); chrome.kill(); srv.close();
  setTimeout(() => { try { fs.rmSync(perfil, { recursive: true, force: true }); } catch (e) { /* Chrome ainda soltando arquivos */ } process.exit(falhas ? 1 : 0); }, 800);
}
