// npm run db:start - runs a local PostgreSQL server from node_modules (no system install).
// If you already have PostgreSQL installed and running, you do not need this script.
// Data is kept in the .pgdata folder, so it survives restarts. Stop with Ctrl+C.
require('dotenv').config({ quiet: true });
const path = require('path');
const fs = require('fs');
const EmbeddedPostgres = require('embedded-postgres').default;

const dataDir = path.join(__dirname, '..', '.pgdata');
const pg = new EmbeddedPostgres({
  databaseDir: dataDir,
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'admin123',
  port: Number(process.env.DB_PORT || 5432),
  persistent: true,
});

async function main() {
  if (!fs.existsSync(path.join(dataDir, 'PG_VERSION'))) {
    console.log('First run: creating the database cluster in .pgdata ...');
    await pg.initialise();
  }
  await pg.start();
  console.log(`PostgreSQL is running on localhost:${process.env.DB_PORT || 5432} (user ${process.env.DB_USER || 'postgres'}). Keep this window open.`);
}

const stop = async () => { await pg.stop(); process.exit(0); };
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
main().catch((err) => { console.error(err); process.exit(1); });
