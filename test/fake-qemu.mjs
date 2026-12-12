#!/usr/bin/env node
// QEMU fals pentru teste: răspunde la --version și deschide socketul VNC indicat, trimițând bannerul RFB.
import net from 'node:net';
const a = process.argv.slice(2);
if (a.includes('--version')) { console.log('QEMU fake 0.0'); process.exit(0); }
const i = a.indexOf('-vnc');
const spec = a[i + 1] || '';
const srv = net.createServer((c) => { c.write('RFB 003.008\n'); c.on('data', (d) => c.write(d)); c.on('error', () => {}); });
if (spec.startsWith('unix:')) srv.listen(spec.slice(5).replace(/,audiodev=.*$/, ''));
else srv.listen(0, '127.0.0.1');
process.on('SIGTERM', () => process.exit(0));
