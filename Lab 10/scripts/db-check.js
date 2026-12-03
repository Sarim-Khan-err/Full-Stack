// npm run db:check - checks PostgreSQL is reachable with the .env settings,
// creates the database if it does not exist yet, and shows migration status.
const { createDataSource, connectionOptions } = require('../database/data-source');

async function main() {
  const { database, host, port, username } = connectionOptions();
  console.log(`Connecting to PostgreSQL ${username}@${host}:${port} ...`);

  // 1. Connect to the built-in "postgres" database and create ours if missing.
  const admin = createDataSource({ database: 'postgres', entities: [], migrations: [] });
  await admin.initialize();
  const version = (await admin.query('SHOW server_version'))[0].server_version;
  console.log(`OK  server reachable (PostgreSQL ${version})`);
  const exists = await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [database]);
  if (!exists.length) {
    await admin.query(`CREATE DATABASE "${database.replace(/"/g, '')}"`);
    console.log(`OK  database "${database}" created`);
  } else {
    console.log(`OK  database "${database}" exists`);
  }
  await admin.destroy();

  // 2. Connect to our database and report pending migrations.
  const db = createDataSource();
  await db.initialize();
  const pending = await db.showMigrations();
  console.log(pending ? 'NEXT run: npm run db:migrate (migrations pending)' : 'OK  all migrations applied');
  await db.destroy();
}

main().catch(error => {
  console.error('FAILED', error.message);
  console.error('Check that PostgreSQL is running and DB_* values in .env are correct (npm run setup:env).');
  process.exitCode = 1;
});
