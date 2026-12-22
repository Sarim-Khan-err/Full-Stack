// npm run setup:env - creates .env from .env.example (never overwrites an existing .env).
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const target = path.join(root, '.env');
if (fs.existsSync(target)) {
  console.log('.env already exists - left unchanged.');
} else {
  fs.copyFileSync(path.join(root, '.env.example'), target);
  console.log('Created .env from .env.example. Edit DB_PASSWORD etc. if your PostgreSQL is different.');
}
