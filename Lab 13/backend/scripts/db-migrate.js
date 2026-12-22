// npm run db:migrate - creates/updates the tables by running pending migrations.
const { createDataSource } = require('../database/data-source');

async function main() {
  const db = createDataSource();
  await db.initialize();
  const ran = await db.runMigrations({ transaction: 'each' });
  console.log(ran.length ? `Applied: ${ran.map(m => m.name).join(', ')}` : 'Nothing to migrate - database is up to date.');
  await db.destroy();
}

main().catch(error => {
  console.error('FAILED', error.message);
  process.exitCode = 1;
});
