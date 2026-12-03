// npm run db:seed - fills the tables with the original Fitcheck catalog and reviews.
// Safe to run again: it clears the tables and inserts the same data (reset).
const path = require('node:path');
const { createDataSource } = require('../database/data-source');
const { Product, Review } = require('../database/entities');
const { products, reviews } = require(path.join(__dirname, '..', '..', 'Lab 7 Part 2', 'seed.json'));

async function seed(db) {
  await db.transaction(async manager => {
    await manager.query('TRUNCATE "orders", "carts", "reviews", "products" RESTART IDENTITY');
    await manager.getRepository(Product).insert(products.map(({ n, cat, p, k }) => ({ n, cat, p, k })));
    await manager.getRepository(Review).insert(reviews);
  });
  return { products: products.length, reviews: reviews.length };
}

async function main() {
  const db = createDataSource();
  await db.initialize();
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
