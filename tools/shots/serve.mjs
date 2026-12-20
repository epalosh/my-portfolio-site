// Tiny static server for tools/shots (compositions fetch model JSON, which file:// can't). Usage: node serve.mjs [port]
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, extname, dirname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = dirname(fileURLToPath(import.meta.url));
const site = join(root, '../../site');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.mp4': 'video/mp4' };
export function serve(port = 0) {
  return new Promise((ok) => {
    const s = createServer(async (req, res) => {
      let p = decodeURIComponent(req.url.split('?')[0]);
      if (p === '/') p = '/review.html';
      const base = p.startsWith('/site/') ? site : root;
      const f = normalize(join(base, p.startsWith('/site/') ? p.slice(5) : p));
      try { const b = await readFile(f); res.writeHead(200, { 'content-type': T[extname(f)] || (f.endsWith('.json') ? 'application/json' : 'application/octet-stream'), 'cache-control': 'no-store' }); res.end(b); }
      catch { res.writeHead(404); res.end('not found'); }
    }).listen(port, '127.0.0.1', () => ok(s));
  });
}
if (process.argv[1] && process.argv[1].endsWith('serve.mjs')) { const s = await serve(Number(process.argv[2]) || 4500); console.log('shots on http://127.0.0.1:' + s.address().port); }
