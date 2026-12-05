// Petit serveur statique pour tester le Jury Premier Visiteur sans réseau : sert les 4 fixtures (jamais publiées).
import http from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures/premier-visiteur');
export function demarrer(port = 0) {
  const s = http.createServer((q, r) => {
    const u = q.url.split('?')[0];
    if (u === '/api/infini') return; // la requête ne se termine jamais (test du délai de sécurité)
    const f = u === '/api/apps.json' ? path.join(dir, 'apps.json') : path.join(dir, u.replace(/^\/apps\//, ''), u.endsWith('/') ? 'index.html' : '');
    if (!existsSync(f)) { r.writeHead(404); return r.end('non'); }
    r.writeHead(200, { 'content-type': f.endsWith('.json') ? 'application/json' : 'text/html; charset=utf-8' }); r.end(readFileSync(f));
  });
  return new Promise((ok) => s.listen(port, '127.0.0.1', () => ok(s)));
}
if (import.meta.url === `file://${process.argv[1]}`) { const s = await demarrer(Number(process.argv[2]) || 8765); console.log('http://127.0.0.1:' + s.address().port); }
