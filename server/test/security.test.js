import test from 'node:test';
import assert from 'node:assert/strict';
import { startApp, sign } from './helpers.js';
import { createSecurityMonitor } from '../app.js';

const quiet = { log() {}, warn() {}, error() {} };

test('monitor: agrupa avisos por tipo y respeta el tiempo de espera', async () => {
  const sent = [];
  let t = 1_000_000;
  const m = createSecurityMonitor({ mailer: { async send(x) { sent.push(x); } }, to: 'info@example.com', logger: quiet, cooldownMs: 1000, now: () => t });
  assert.equal(await m.report('firma_invalida', { ip: '1.2.3.4' }), true);
  assert.equal(await m.report('firma_invalida', { ip: '1.2.3.4' }), false);
  assert.equal(await m.report('otro_origen', { origen: '<script>x</script>' }), true);
  t += 1500;
  assert.equal(await m.report('firma_invalida', {}), true);
  assert.equal(sent.length, 3);
  assert.match(sent[2].html, /Veces desde el último aviso: 2/);
  assert.ok(!sent[1].html.includes('<script>x</script>'));
  assert.deepEqual(sent[0].to, ['info@example.com']);
});

test('monitor: sin destinatario solo registra, no envía', async () => {
  const sent = [];
  const m = createSecurityMonitor({ mailer: { async send(x) { sent.push(x); } }, to: '', logger: quiet });
  await m.report('x', {});
  assert.equal(sent.length, 0);
});

test('eventos sospechosos generan alerta: firma MP inválida, origen ajeno, endpoint deshabilitado', async () => {
  const events = [];
  const s = await startApp({ config: { securityMonitor: { report: async (type, d) => { events.push([type, d]); } } } });
  try {
    const body = JSON.stringify({ type: 'payment', data: { id: '123456' } });
    assert.equal((await s.post('/api/mercadopago-webhook?data.id=123456&type=payment', body, sign('123456', 'r', '1', 'wrong-secret'))).status, 401);
    await s.get('/api/config', { Origin: 'https://evil.example' });
    await s.get('/api/config', { Origin: 'https://fresche1.com' });
    assert.equal((await s.post('/api/send-email', {})).status, 410);
    assert.equal((await s.post('/api/quote', '{no json')).status, 400);
    const types = events.map((e) => e[0]);
    assert.ok(types.includes('firma_mercadopago_invalida'), types.join(','));
    assert.equal(types.filter((x) => x === 'origen_no_permitido').length, 1);
    assert.ok(types.includes('intento_endpoint_deshabilitado'));
    assert.ok(types.includes('json_invalido'));
  } finally { await s.close(); }
});

test('límite de solicitudes genera alerta', async () => {
  const events = [];
  const s = await startApp({ config: { rateLimitMax: 2, securityMonitor: { report: async (type) => { events.push(type); } } } });
  try {
    let last = 0;
    for (let i = 0; i < 4; i++) last = (await s.post('/api/manual-order', { method: 'NOPE' })).status;
    assert.equal(last, 429);
    assert.ok(events.includes('limite_de_solicitudes'), events.join(','));
  } finally { await s.close(); }
});

test('intentos bloqueados solo quedan en logs (sin correo); problemas reales sí envían correo', async () => {
  const sent = [];
  const logs = [];
  const logger = { log() {}, warn(...a) { logs.push(a.join(' ')); }, error() {} };
  const m = createSecurityMonitor({ mailer: { async send(x) { sent.push(x); } }, to: 'info@example.com', logger, cooldownMs: 0 });
  const s = await startApp({ config: { rateLimitMax: 2, securityMonitor: m } });
  try {
    const body = JSON.stringify({ type: 'payment', data: { id: '123456' } });
    assert.equal((await s.post('/api/mercadopago-webhook?data.id=123456&type=payment', body, sign('123456', 'r', '1', 'wrong-secret'))).status, 401);
    await s.get('/api/config', { Origin: 'https://evil.example' });
    assert.equal((await s.post('/api/send-email', {})).status, 410);
    assert.equal((await s.post('/api/quote', '{no json')).status, 400);
    for (let i = 0; i < 4; i++) await s.post('/api/manual-order', { method: 'NOPE' });
    await new Promise((r) => setTimeout(r, 20));
    assert.equal(sent.length, 0, sent.map((x) => x.subject).join(','));
    assert.ok(logs.some((l) => l.includes('firma_mercadopago_invalida')));
    assert.ok(logs.some((l) => l.includes('limite_de_solicitudes')));
  } finally { await s.close(); }
  assert.equal(await m.report('monto_mercadopago_no_coincide', { pago: '1' }), true);
  assert.equal(sent.length, 1);
});
