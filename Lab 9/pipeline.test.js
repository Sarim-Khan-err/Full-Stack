const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { createApp } = require('./fitcheck.module');

process.env.TRACE = 'false';
const ADMIN = { 'x-admin-key': 'fitcheck-admin' };

test('Fitcheck request pipeline', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'fitcheck-lab9-'));
  const app = await createApp(path.join(dir, 'db.json'));
  await app.listen(0, '127.0.0.1');
  const base = await app.getUrl();
  const call = async (method, url, body, headers = {}) => {
    const r = await fetch(base + url, {
      method,
      headers: { 'Content-Type': 'application/json', ...headers },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
    return { status: r.status, headers: r.headers, body: r.status === 204 ? null : await r.json() };
  };

  try {
    // Middleware + interceptor headers, body shape unchanged for the frontend
    const list = await call('GET', '/api/products');
    assert.equal(list.status, 200);
    assert.equal(list.body.length, 8);
    assert.match(list.headers.get('x-request-id'), /^[0-9a-f-]{36}$/);
    assert.match(list.headers.get('x-response-time'), /^\d+ms$/);

    // Storefront page still served
    assert.equal((await fetch(base + '/')).status, 200);

    // Guard: product changes need the admin key
    const blocked = await call('POST', '/api/products', { n: 'Tee', cat: 'Tees', p: 2000 });
    assert.equal(blocked.status, 401);
    assert.equal(blocked.body.error, 'Admin key required to change products');
    const created = await call('POST', '/api/products', { n: ' Tee ', cat: 'Tees', p: 2000 }, ADMIN);
    assert.equal(created.status, 201);
    assert.equal(created.body.n, 'Tee');
    assert.equal((await call('DELETE', `/api/products/${created.body.id}`)).status, 401);
    assert.equal((await call('DELETE', `/api/products/${created.body.id}`, undefined, ADMIN)).status, 204);

    // Pipes: ids and bodies
    for (const bad of ['abc', '1.5', '0', '-2']) {
      assert.equal((await call('GET', `/api/products/${bad}`)).status, 400);
    }
    assert.equal((await call('GET', '/api/reviews/bad$id')).status, 400);
    assert.equal((await call('POST', '/api/products', [1, 2], ADMIN)).status, 400); // global JsonBodyPipe
    assert.equal((await call('POST', '/api/products', { n: 'Tee', cat: 'Tees', p: 1, admin: true }, ADMIN)).status, 400);
    assert.equal((await call('POST', '/api/reviews', { n: 'Ali', t: 'Good', s: 6 })).status, 400);
    assert.equal((await call('PUT', '/api/carts/demo', { items: { 1: 0 } })).status, 400);
    assert.equal((await call('POST', '/api/orders', { email: 'not-an-email', items: { 1: 1 } })).status, 400);

    // Normal shopper flow still works end to end
    assert.equal((await call('PUT', '/api/carts/demo', { items: { 1: 2 } })).status, 200);
    const order = await call('POST', '/api/orders', { email: 'Demo@Example.com', items: { 1: 2 }, cartId: 'demo', total: 1 });
    assert.equal(order.status, 201);
    assert.equal(order.body.total, 9000);
    assert.equal(order.body.email, 'demo@example.com');
    assert.deepEqual((await call('GET', '/api/carts/demo')).body.items, {});
    const review = await call('POST', '/api/reviews', { n: 'Ali', t: 'Good fit', s: 5 });
    assert.equal(review.status, 201);

    // Exception filter: one error shape everywhere
    const missing = await call('GET', '/api/products/999');
    assert.equal(missing.status, 404);
    assert.deepEqual(Object.keys(missing.body).sort(), ['error', 'method', 'path', 'requestId', 'statusCode', 'timestamp']);
    assert.equal(missing.body.requestId, missing.headers.get('x-request-id'));
    assert.equal(missing.body.path, '/api/products/999');
  } finally {
    await app.close();
    await fs.rm(dir, { recursive: true, force: true });
  }
});
