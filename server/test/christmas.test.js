// Promoción de Navidad 2026: vigencia 4 dic 2026 00:00 → 2 ene 2027 23:59:59.999 (hora de Colombia, UTC-5),
// y vuelta automática a precios normales. Todos los medios de pago usan computeOrder (servidor).
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { computeOrder, isChristmas, CHRISTMAS } from '../pricing.js';
import { startApp, buyerCO } from './helpers.js';

delete process.env.CHRISTMAS_OFF;
const at = (iso) => new Date(iso);
const IN = at('2026-12-20T12:00:00-05:00');
const one = (productId, qty) => ({ productId, qty });
const co = (items, now, extra = {}) => computeOrder({ items, currency: 'COP', shippingZone: 'pickup', now, ...extra });
const us = (items, now) => computeOrder({ items, currency: 'USD', shippingZone: 'pickup', now });
const pk = (packType, ids) => ({ packType, productIds: ids });

test('ventana de vigencia (hora Bogotá), bordes exactos', () => {
  assert.equal(isChristmas(at('2026-12-03T23:59:59.999-05:00')), false);
  assert.equal(isChristmas(at('2026-12-04T00:00:00-05:00')), true);
  assert.equal(isChristmas(at('2027-01-02T23:59:59.999-05:00')), true);
  assert.equal(isChristmas(at('2027-01-03T00:00:00-05:00')), false);
  // 2 ene 23:59 Bogotá = 3 ene 04:59 UTC: sigue activo; 05:00 UTC ya no
  assert.equal(isChristmas(at('2027-01-03T04:59:59Z')), true);
  assert.equal(isChristmas(at('2027-01-03T05:00:00Z')), false);
  assert.equal(CHRISTMAS.endsAt - CHRISTMAS.startsAt, 30 * 86400000);
});

test('Navidad COP: individuales y packs', () => {
  assert.equal(co([one('cherry', 1)], IN).subtotal, 29999);
  assert.equal(co([one('cherry', 2)], IN).subtotal, 59998);
  assert.equal(co([pk('duo', ['cherry', 'velvet'])], IN).subtotal, 52999);
  assert.equal(co([pk('trio', ['cherry', 'velvet', 'coco'])], IN).subtotal, 74999);
  assert.equal(co([pk('elella', ['cherry', 'velvet', 'coco', 'eclipse', 'tobacco'])], IN).subtotal, 119999);
  assert.equal(co([one('cherry', 1)], IN).christmas, true);
});

test('Navidad USD: individuales y packs', () => {
  assert.equal(us([one('cherry', 1)], IN).subtotal, 14.99);
  assert.equal(us([pk('duo', ['cherry', 'velvet'])], IN).subtotal, 26.99);
  assert.equal(us([pk('trio', ['cherry', 'velvet', 'coco'])], IN).subtotal, 33.99);
  assert.equal(us([pk('elella', ['cherry', 'velvet', 'coco', 'eclipse', 'tobacco'])], IN).subtotal, 52.99);
});

test('Navidad: volumen coherente (más unidades nunca más caro; sueltas no más baratas que el pack); envío igual', () => {
  // COP: 3+ y 5+ se mantienen (26.999 / 25.999), aún por debajo de la unidad 29.999
  assert.equal(co([one('cherry', 3)], IN).subtotal, 3 * 26999);
  assert.equal(co([one('cherry', 5)], IN).subtotal, 5 * 25999);
  assert.ok(26999 < 29999 && 25999 < 26999);
  assert.ok(3 * 26999 > 74999); // 3 sueltas no más baratas que Pack x3
  assert.ok(5 * 25999 > 119999); // 5 sueltas no más baratas que Pack x5
  assert.ok(2 * 29999 > 52999); // 2 sueltas no más baratas que Pack x2
  // USD: 16.99/15.99 quedarían por encima de 14.99; bajan a 13.49 / 12.99
  assert.equal(us([one('cherry', 3)], IN).subtotal, 40.47);
  assert.equal(us([one('cherry', 5)], IN).subtotal, 64.95);
  assert.ok(13.49 < 14.99 && 12.99 < 13.49);
  assert.ok(3 * 13.49 > 33.99);
  assert.ok(5 * 12.99 > 52.99);
  assert.ok(2 * 14.99 > 26.99);
  const o = computeOrder({ items: [one('cherry', 1)], currency: 'COP', shippingZone: 'bogota', city: 'Bogotá', now: IN });
  assert.equal(o.shipping, 9000); assert.equal(o.total, 29999 + 9000);
  const f = computeOrder({ items: [pk('trio', ['cherry', 'velvet', 'coco'])], currency: 'COP', shippingZone: 'bogota', city: 'Bogotá', now: IN });
  assert.equal(f.shipping, 0);
  const m = computeOrder({ items: [one('cherry', 1)], currency: 'COP', shippingZone: 'bogota', city: 'Bogotá', commissionPercent: 5, now: IN });
  assert.equal(m.commission, 1500); assert.equal(m.total, 29999 + 9000 + 1500);
});

test('Fuera de la ventana: precios normales (antes y después)', () => {
  for (const d of [at('2026-11-30T12:00:00-05:00'), at('2027-01-03T00:00:00-05:00'), at('2027-02-01T12:00:00-05:00')]) {
    assert.equal(co([one('cherry', 1)], d).subtotal, 40000);
    assert.equal(co([pk('duo', ['cherry', 'velvet'])], d).subtotal, 69999);
    assert.equal(co([pk('trio', ['cherry', 'velvet', 'coco'])], d).subtotal, 99999);
    assert.equal(co([pk('elella', ['cherry', 'velvet', 'coco', 'eclipse', 'tobacco'])], d).subtotal, 159999);
    assert.equal(us([one('cherry', 1)], d).subtotal, 19.99);
    assert.equal(us([pk('duo', ['cherry', 'velvet'])], d).subtotal, 34.99);
    assert.equal(us([pk('elella', ['cherry', 'velvet', 'coco', 'eclipse', 'tobacco'])], d).subtotal, 69.99);
    assert.equal(co([one('cherry', 1)], d).christmas, false);
  }
});

test('interruptor de emergencia CHRISTMAS_OFF=1', () => {
  process.env.CHRISTMAS_OFF = '1';
  try { assert.equal(co([one('cherry', 1)], IN).subtotal, 40000); } finally { delete process.env.CHRISTMAS_OFF; }
});

test('todos los medios de pago cobran el precio de Navidad y vuelven solos al normal', async (t) => {
  const buyerUS = { name: 'Jane Doe', email: 'jane@example.com', phone: '+1 212 555 0100', address: '350 5th Ave', city: 'New York', state: 'NY', postalCode: '10118', country: 'US' };
  const run = async () => {
    const s = await startApp(); 
    try {
      const mp = await (await s.post('/api/create-preference', { order: { items: [one('cherry', 1)], shippingZone: 'pickup', pickupStore: 'CO', buyer: { name: 'Ana', email: 'a@b.co' } } })).json();
      const pref = s.calls.preferences.at(-1);
      const prefSum = pref.items.reduce((a, i) => a + i.unit_price * i.quantity, 0);
      const st = await (await s.post('/api/create-stripe-checkout-session', { order: { items: [pk('duo', ['cherry', 'velvet'])], shippingZone: 'us', buyer: buyerUS } })).json();
      const stripeAmt = s.calls.stripeSessions.at(-1).line_items.map((l) => l.price_data.unit_amount * l.quantity);
      const pp = await s.post('/api/create-paypal-order', { order: { items: [pk('elella', ['cherry', 'velvet', 'coco', 'eclipse', 'tobacco'])], shippingZone: 'us', buyer: buyerUS } });
      const ppAmt = s.calls.paypalOrders.at(-1).purchase_units[0].amount;
      const nq = await (await s.post('/api/manual-order', { method: 'NEQUI', order: { items: [one('eclipse', 1)], shippingZone: 'pickup', pickupStore: 'CO', buyer: { name: 'Ana', email: 'a@b.co' } } })).json().catch(() => ({}));
      const zl = await (await s.post('/api/manual-order', { method: 'ZELLE', order: { items: [one('eclipse', 1)], shippingZone: 'pickup', pickupStore: 'US', buyer: { name: 'Jane', email: 'jane@example.com' } } })).json().catch(() => ({}));
      const q = await (await s.post('/api/quote', { order: { items: [one('cherry', 1)], shippingZone: 'pickup', pickupStore: 'CO', buyer: { country: 'CO' } } })).json();
      return { mp, prefSum, st, stripeAmt, ppStatus: pp.status, ppAmt, nq, zl, q };
    } finally { await s.close(); }
  };
  // Durante Navidad
  mock.timers.enable({ apis: ['Date'], now: IN.getTime() });
  let xm; try { xm = await run(); } finally { mock.timers.reset(); }
  assert.equal(xm.mp.total, 29999 + 1500); assert.equal(xm.prefSum, 29999 + 1500);
  assert.equal(xm.st.total, 36.98); assert.deepEqual(xm.stripeAmt, [2699, 999]);
  assert.equal(xm.ppStatus, 200); assert.equal(xm.ppAmt.breakdown.item_total.value, '52.99'); assert.equal(xm.ppAmt.value, '52.99');
  assert.equal(xm.q.christmas, true); assert.equal(xm.q.subtotal, 29999);
  assert.equal(xm.nq.total, 29999); assert.equal(xm.zl.total, 14.99);
  // Después del 2 de enero 23:59 (Bogotá)
  mock.timers.enable({ apis: ['Date'], now: at('2027-01-03T00:00:00-05:00').getTime() });
  let nm; try { nm = await run(); } finally { mock.timers.reset(); }
  assert.equal(nm.mp.total, 40000 + 2000); assert.equal(nm.prefSum, 42000);
  assert.equal(nm.st.total, 44.98); assert.deepEqual(nm.stripeAmt, [3499, 999]);
  assert.equal(nm.ppAmt.value, '69.99');
  assert.equal(nm.q.christmas, false); assert.equal(nm.q.subtotal, 40000);
  assert.equal(nm.nq.total, 40000); assert.equal(nm.zl.total, 19.99);
});
