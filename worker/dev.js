// 내 컴퓨터에서 켜기: npm run dev → http://localhost:8787/mcp
import http from 'node:http';
import { Readable } from 'node:stream';
import { handle } from './src/index.js';

http.createServer(async (req, res) => {
  if (!/^(localhost|127\.0\.0\.1):8787$/.test(req.headers.host || '') || !['GET', 'POST', 'DELETE'].includes(req.method)) return res.writeHead(400).end();
  const body = ['GET', 'HEAD'].includes(req.method) ? {} : { body: Readable.toWeb(req), duplex: 'half' };
  const r = await handle(new Request('http://localhost:8787' + req.url, { method: req.method, headers: req.headers, ...body }), process.env);
  res.writeHead(r.status, Object.fromEntries(r.headers)); if (r.body) Readable.fromWeb(r.body).pipe(res); else res.end();
}).listen(8787, '127.0.0.1', () => console.log('http://localhost:8787/mcp'));
