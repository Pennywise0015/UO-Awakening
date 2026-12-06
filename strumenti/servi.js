// Server di prova del sito (solo 127.0.0.1): node servi.js  ->  http://localhost:8765
const http = require('http'), fs = require('fs'), path = require('path');
const DIR = path.join(__dirname, '..', 'pubblico');
const TIPI = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.js': 'text/javascript' };
http.createServer((q, r) => {
	let p = decodeURIComponent(q.url.split('?')[0]);
	if (p.endsWith('/')) p += 'index.html';
	const f = path.join(DIR, p);
	if (!f.startsWith(DIR) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end('non trovato'); }
	r.writeHead(200, { 'Content-Type': TIPI[path.extname(f)] || 'application/octet-stream' });
	fs.createReadStream(f).pipe(r);
}).listen(8765, '127.0.0.1', () => console.log('sito su http://localhost:8765'));
