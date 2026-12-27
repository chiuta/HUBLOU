import test from 'node:test';
import assert from 'node:assert/strict';
import { guestHostBlocked } from '../web/engines/v86-engine.js';

test('guest network cannot reach local or private hosts', () => {
  for (const u of ['http://localhost:47800/vm', 'http://a.localhost./', 'http://127.1:47800/', 'http://2130706433/', 'http://[::1]/', 'http://10.0.0.1/', 'http://172.20.1.1/', 'http://192.168.1.1/', 'http://169.254.1.1/', 'http://nas.local/', 'https://hublou.example/x']) {
    assert.equal(guestHostBlocked(u, 'hublou.example'), true, u);
  }
  for (const u of ['http://example.org/', 'https://8.8.8.8/', 'http://172.32.0.1/']) assert.equal(guestHostBlocked(u, 'hublou.example'), false, u);
});
