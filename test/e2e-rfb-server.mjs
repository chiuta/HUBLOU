// Verificare manuală în browser (nu rulează în CI): servește web/ și un server RFB de probă pe /rfb, cu parola "secret".
//   node test/e2e-rfb-server.mjs   apoi deschide http://127.0.0.1:8098/test-rfb.html
import http from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { acceptWebSocket } from '../server/websocket.mjs';
import { Reader } from '../web/rfb.js';
import { serveRfb, demoUpdate } from './rfb-mock.mjs';

const web = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'web');
const mime = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css' };
const page = `<!doctype html><meta charset=utf-8><div id=h style="width:640px;height:320px"></div>
<script type=module>
import { RFB } from '/rfb.js';
window.log = [];
window.rfb = new RFB(document.getElementById('h'), 'ws://' + location.host + '/rfb', { password: 'secret', onstate: (s, i) => log.push([s, i]) });
</script>`;
export const server = http.createServer((req, res) => {
  if (req.url === '/test-rfb.html') { res.writeHead(200, { 'content-type': 'text/html' }); return res.end(page); }
  const f = path.join(web, req.url.split('?')[0]);
  if (f.startsWith(web) && existsSync(f) && statSync(f).isFile()) { res.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); return res.end(readFileSync(f)); }
  res.writeHead(404); res.end();
});
export const state = { mock: null };
server.on('upgrade', (req, socket, head) => {
  const ws = acceptWebSocket(req, socket, head, { protocols: ['binary'] });
  if (!ws) return;
  const reader = new Reader();
  ws.on('message', (m) => reader.push(new Uint8Array(m)));
  ws.on('close', () => reader.close());
  const mock = serveRfb({ reader, send: (b) => ws.send(Buffer.from(b)) }, { password: 'secret' });
  state.mock = mock;
  mock.waitFor(() => mock.got.requests.length >= 1).then(() => mock.sendUpdate(demoUpdate()));
});
if (process.argv[1] === fileURLToPath(import.meta.url)) server.listen(8098, '127.0.0.1', () => console.log('http://127.0.0.1:8098/test-rfb.html'));
