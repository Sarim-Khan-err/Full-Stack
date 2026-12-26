// Checks that a running store really works, from the outside, the way a browser sees it.
//   node smoke-test.mjs http://localhost:8080          read-only
//   node smoke-test.mjs http://localhost:8080 --full   also places a test order (used by CI)
import assert from 'node:assert/strict';

const base = process.argv[2] ?? 'http://localhost:8080';
const send = (method, path, body) => fetch(base + path, {
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
  signal: AbortSignal.timeout(10000)
});

const page = await fetch(base, { signal: AbortSignal.timeout(10000) });
assert.equal(page.status, 200);
assert.match(await page.text(), /FITCHECK/);
console.log('OK  the page loads');

const products = await (await fetch(base + '/api/products')).json();
assert.ok(products.length > 0);
console.log(`OK  frontend -> backend -> database: ${products.length} products`);

assert.equal((await send('POST', '/api/products', { n: 'x', cat: 'x', p: 1 })).status, 401);
console.log('OK  products cannot be changed without the admin key');

if (process.argv.includes('--full')) {
  const { id, d } = products[0];
  const item = `${id}|${d.sizes[0]}|${d.colors[0].n}`; // for example "1|S|Charcoal"
  const reply = await send('POST', '/api/orders', { email: 'smoke@example.com', items: { [item]: 2 } });
  const order = await reply.json();
  assert.equal(reply.status, 201);
  const saved = await (await fetch(`${base}/api/orders/${order.id}`)).json();
  assert.equal(saved.total, order.total);
  console.log(`OK  order saved, total Rs. ${saved.total}`);
}
