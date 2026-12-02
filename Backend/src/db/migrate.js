import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool } from '../config/db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function run() {
  const shouldSeed = process.argv.includes('--seed');

  const schemaPath = path.join(__dirname, 'schema.sql');
  const schemaSql = await fs.readFile(schemaPath, 'utf-8');

  console.log('Running schema.sql...');
  await pool.query(schemaSql);
  console.log('Schema applied successfully.');

  if (shouldSeed) {
    const seedPath = path.join(__dirname, 'seed.sql');
    const seedSql = await fs.readFile(seedPath, 'utf-8');
    console.log('Running seed.sql...');
    await pool.query(seedSql);
    console.log('Seed data applied successfully.');
  }
}

run()
  .catch((err) => {
    console.error('Migration failed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
