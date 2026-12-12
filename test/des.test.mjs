import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { desEncryptBlock, vncAuthResponse } from '../web/des.js';

const hex = (s) => Uint8Array.from(Buffer.from(s, 'hex'));
const toHex = (u) => Buffer.from(u).toString('hex').toUpperCase();

test('DES: vectori standard', () => {
  assert.equal(toHex(desEncryptBlock(hex('133457799BBCDFF1'), hex('0123456789ABCDEF'))), '85E813540F0AB405');
  assert.equal(toHex(desEncryptBlock(hex('0E329232EA6D0D73'), hex('8787878787878787'))), '0000000000000000');
  assert.equal(toHex(desEncryptBlock(hex('0101010101010101'), hex('8000000000000000'))), '95F8A5E5DD31D900');
  assert.equal(toHex(desEncryptBlock(hex('0101010101010101'), hex('0000000000000000'))), '8CA64DE9C1B123A7');
});

test('DES: coincide cu OpenSSL pe date aleatorii (dacă DES e disponibil)', (t) => {
  let ok = true;
  try { crypto.createCipheriv('des-ecb', Buffer.alloc(8), null); } catch { ok = false; }
  if (!ok) return t.skip('des-ecb indisponibil în acest OpenSSL');
  for (let i = 0; i < 50; i++) {
    const key = crypto.randomBytes(8), block = crypto.randomBytes(8);
    const c = crypto.createCipheriv('des-ecb', key, null); c.setAutoPadding(false);
    const ref = Buffer.concat([c.update(block), c.final()]);
    assert.equal(toHex(desEncryptBlock(key, block)), toHex(ref));
  }
});

test('VNC auth: cheie cu biți inversați, două blocuri', () => {
  // parola „password”: cunoscut din implementări de referință: cheia DES = 0E 86 CE CE EE CE 4E 26? se verifică structural
  const ch = hex('000102030405060708090A0B0C0D0E0F');
  const r1 = vncAuthResponse(ch, 'password');
  const r2 = vncAuthResponse(ch, 'password12345');           // doar primele 8 caractere contează
  assert.equal(toHex(r1), toHex(r2));
  assert.equal(r1.length, 16);
  assert.notEqual(toHex(r1), toHex(vncAuthResponse(ch, 'passwore')));
  // cheia derivată trebuie să fie cea a lui „p”=0x70 inversat bit cu bit = 0x0E
  const key = hex('0E86CECEEEF64E26');                      // „password” cu biți inversați, calculat de mână octet cu octet
  assert.equal(toHex(r1.slice(0, 8)), toHex(desEncryptBlock(key, ch.slice(0, 8))));
});
