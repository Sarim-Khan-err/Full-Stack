// Runs the API against a real PostgreSQL test database (DB_NAME + "_test").
// Needs PostgreSQL running with the .env credentials; the test is skipped otherwise
// (or fails when REQUIRE_DB=true, so the CI pipeline can never pass without testing).
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createDataSource, connectionOptions } = require('./database/data-source');
const { seed } = require('./scripts/db-seed');

process.env.TRACE = 'false';
const TEST_DB = `${connectionOptions().database}_test`;
const ADMIN = { 'x-admin-key': process.env.ADMIN_KEY || 'fitcheck-admin' };

async function prepareTestDatabase() {
  const admin = createDataSource({ database: 'postgres', entities: [], migrations: [] });
  await admin.initialize();
  if (!(await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [TEST_DB])).length) {
    await admin.query(`CREATE DATABASE "${TEST_DB}"`);
  }
  await admin.destroy();
  const db = createDataSource({ database: TEST_DB });
  await db.initialize();
  await db.runMigrations();
  await seed(db);
  return db;
}

test('Fitcheck stores everything in PostgreSQL', async t => {
  let db;
  try {
    db = await prepareTestDatabase();
  } catch (error) {
    if (process.env.REQUIRE_DB === 'true') throw error;
    t.skip(`PostgreSQL not reachable (${error.message})`);
    return;
  }
  const { createApp } = require('./fitcheck.module');
  let app = await createApp({ database: TEST_DB });
  await app.listen(0, '127.0.0.1');
  let base = await app.getUrl();
  const call = async (method, url, body, headers = {}) => {
    const r = await fetch(base + url, {
      method,
      headers: { 'Content-Type': 'application/json', ...headers },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
    return { status: r.status, body: r.status === 204 ? null : await r.json() };
  };

  try {
    // CORS: the frontend's origin is allowed, any other is not
    const allowed = async origin => (await fetch(base + '/api/products', { headers: { Origin: origin } })).headers.get('access-control-allow-origin');
    assert.equal(await allowed('http://localhost:5500'), 'http://localhost:5500');
    assert.equal(await allowed('http://evil.example'), null);

    // Seeded catalog comes from the products table
    const products = await call('GET', '/api/products');
    assert.equal(products.status, 200);
    assert.equal(products.body.length, 8);
    assert.equal(typeof products.body[0].p, 'number');
    assert.equal((await call('GET', '/api/reviews')).body.length, 3);

    // Every product has details, and its size guide covers each size
    for (const { n, d } of products.body) {
      assert.ok(d.desc && d.colors.length, n);
      assert.deepEqual(d.guide.rows.map(r => r[0]), d.sizes, n);
      for (const r of d.guide.rows) assert.equal(r.length, d.guide.cols.length + 1, n);
    }

    // CRUD on products (admin) -> rows in the table
    const created = await call('POST', '/api/products', { n: 'DB Tee', cat: 'Tees', p: 2200 }, ADMIN);
    assert.equal(created.status, 201);
    assert.equal(created.body.id, 9);
    assert.equal((await call('PUT', '/api/products/9', { n: 'DB Tee 2', cat: 'Tees', p: 2400 }, ADMIN)).body.p, 2400);
    const [row] = await db.query('SELECT n, p FROM products WHERE id = 9');
    assert.deepEqual({ n: row.n, p: Number(row.p) }, { n: 'DB Tee 2', p: 2400 });
    assert.equal((await call('GET', '/api/products/999')).status, 404);

    // Cart saved as jsonb, order priced from the table, cart cleared in the same transaction
    assert.equal((await call('PUT', '/api/carts/demo', { items: { '1|M|Olive': 2 } })).status, 200);
    assert.equal((await call('PUT', '/api/carts/demo', { items: { 777: 1 } })).status, 400);
    // A size or colour that is not sold, or a missing choice, is refused
    for (const key of ['1|XXS|Olive', '1|M|Purple', '1', '1|M']) {
      assert.equal((await call('PUT', '/api/carts/demo', { items: { [key]: 1 } })).status, 400, key);
    }
    // The same product in two sizes is two lines, and both are priced
    const order = await call('POST', '/api/orders', { email: 'demo@example.com', items: { '1|M|Olive': 1, '1|L|Sand': 1 }, cartId: 'demo', total: 1 });
    assert.equal(order.status, 201);
    assert.equal(order.body.total, 9000);
    assert.deepEqual((await call('GET', '/api/carts/demo')).body.items, {});

    // Reviews
    const review = await call('POST', '/api/reviews', { n: 'Ali', t: 'Great fit', s: 5 });
    assert.equal(review.status, 201);
    assert.equal((await call('PUT', `/api/reviews/${review.body.id}`, { n: 'Ali', t: 'Updated', s: 4 })).body.s, 4);

    // Data survives an app restart (it is in the database, not memory)
    await app.close();
    app = await createApp({ database: TEST_DB });
    await app.listen(0, '127.0.0.1');
    base = await app.getUrl();
    assert.equal((await call('GET', `/api/orders/${order.body.id}`)).body.total, 9000);
    assert.equal((await call('GET', '/api/products/9')).body.n, 'DB Tee 2');
    assert.equal((await call('DELETE', '/api/products/9', undefined, ADMIN)).status, 204);
    assert.equal((await db.query('SELECT count(*)::int AS c FROM products'))[0].c, 8);
  } finally {
    await app.close();
    await db.destroy();
  }
});
