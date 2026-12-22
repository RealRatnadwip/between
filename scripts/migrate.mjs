import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { neon } from '@neondatabase/serverless';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

function loadDotEnv() {
  const envPath = path.join(rootDir, '.env');
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIndex = line.indexOf('=');
    if (eqIndex === -1) continue;
    const key = line.slice(0, eqIndex).trim();
    const val = line.slice(eqIndex + 1).trim().replace(/^['"]|['"]$/g, '');
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

loadDotEnv();

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error('Error: DATABASE_URL is not set. Add it to your environment or .env file.');
  process.exit(1);
}

const sql = neon(databaseUrl);
const migrationsDir = path.join(rootDir, 'db', 'migrations');
const files = fs
  .readdirSync(migrationsDir)
  .filter((name) => name.endsWith('.sql'))
  .sort();

// Split SQL file into individual statements safely (ignoring comments)
function splitStatements(sqlText) {
  const withoutComments = sqlText
    .split('\n')
    .filter((line) => !line.trim().startsWith('--'))
    .join('\n');

  const statements = [];
  let current = '';
  let inSingleQuote = false;
  for (let i = 0; i < withoutComments.length; i++) {
    const ch = withoutComments[i];
    if (ch === "'" && withoutComments[i - 1] !== '\\') {
      inSingleQuote = !inSingleQuote;
    }
    if (ch === ';' && !inSingleQuote) {
      const trimmed = current.trim();
      if (trimmed) statements.push(trimmed);
      current = '';
    } else {
      current += ch;
    }
  }
  const tail = current.trim();
  if (tail) statements.push(tail);
  return statements;
}

async function run() {
  console.log(`Applying ${files.length} migration file(s) to Neon PostgreSQL...`);
  for (const file of files) {
    const fullPath = path.join(migrationsDir, file);
    const content = fs.readFileSync(fullPath, 'utf8');
    const statements = splitStatements(content);
    console.log(`→ ${file} (${statements.length} statements)`);
    for (const stmt of statements) {
      const tpl = Object.assign([stmt], { raw: [stmt] });
      await sql(tpl);
    }
  }
  console.log('Migrations applied cleanly.');
}

run().catch((err) => {
  console.error('Migration failed:', err?.message || err);
  process.exit(1);
});
