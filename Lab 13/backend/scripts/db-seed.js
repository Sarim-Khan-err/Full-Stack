// npm run db:seed - fills the tables with the original Fitcheck catalog and reviews.
// Safe to run again: it clears the tables and inserts the same data (reset).
// With --if-empty it does nothing when products exist, so a redeploy never deletes orders.
const { createDataSource } = require('../database/data-source');
const { Product, Review } = require('../database/entities');
const { products, reviews } = require('../seed.json');

async function seed(db) {
  await db.transaction(async manager => {
    await manager.query('TRUNCATE "orders", "carts", "reviews", "products" RESTART IDENTITY');
    await manager.getRepository(Product).insert(products.map(({ n, cat, p, k, d }) => ({ n, cat, p, k, d })));
    await manager.getRepository(Review).insert(reviews);
  });
  return { products: products.length, reviews: reviews.length };
}

async function main() {
  const db = createDataSource();
  await db.initialize();
  if (process.argv.includes('--if-empty') && await db.getRepository(Product).count()) {
    console.log('Products already exist - seed skipped.');
    await db.destroy();
    return;
  }
  const counts = await seed(db);
  console.log(`Seeded ${counts.products} products and ${counts.reviews} reviews (orders and carts cleared).`);
  await db.destroy();
}

if (require.main === module) {
  main().catch(error => {
    console.error('FAILED', error.message, '- did you run npm run db:migrate?');
    process.exitCode = 1;
  });
}

module.exports = { seed };
