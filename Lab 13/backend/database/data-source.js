// One place for the PostgreSQL connection settings (read from .env).
// Used by the Nest app (TypeOrmModule) and by the db:check / db:migrate / db:seed scripts.
const path = require('node:path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const { DataSource } = require('typeorm');
const { entities } = require('./entities');
const { CreateFitcheckTables1764700000000 } = require('./migrations/1764700000000-CreateFitcheckTables');
const { AddProductDetails1764800000000 } = require('./migrations/1764800000000-AddProductDetails');

function connectionOptions(overrides = {}) {
  return {
    type: 'postgres',
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 5432),
    username: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'fitcheck',
    entities,
    migrations: [CreateFitcheckTables1764700000000, AddProductDetails1764800000000],
    synchronize: false, // tables come from migrations, never auto-changed
    logging: false,
    ...overrides
  };
}

const createDataSource = overrides => new DataSource(connectionOptions(overrides));

module.exports = { connectionOptions, createDataSource };
