import dns from 'node:dns';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { neon, neonConfig } from '@neondatabase/serverless';

// Prefer IPv4 DNS results so Node fetch avoids broken IPv6 routes on some networks.
if (typeof dns.setDefaultResultOrder === 'function') {
  dns.setDefaultResultOrder('ipv4first');
}

// Neon's newer regional cell hosts (e.g. *.c-11.us-east-2.aws.neon.tech) do not
// serve the legacy api.<region> hostname used by @neondatabase/serverless v0.10.
// Post SQL over HTTPS directly to the endpoint host instead (the modern Neon default).
neonConfig.fetchEndpoint = (host) => `https://${host}/sql`;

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

// Remove channel_binding if present — Neon HTTP driver communicates over HTTPS directly.
let normalizedUrl = databaseUrl;
let hostForLog = 'unknown-host';
try {
  const parsed = new URL(databaseUrl);
  hostForLog = parsed.hostname;
  parsed.searchParams.delete('channel_binding');
  normalizedUrl = parsed.toString();
} catch {
  console.error('Error: DATABASE_URL is not a valid URL.');
  process.exit(1);
}

const sql = neon(normalizedUrl);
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
  console.log(`Checking connection to ${hostForLog}...`);
  await sql`SELECT 1`;
  console.log(`Applying ${files.length} migration file(s) to Neon PostgreSQL...`);
  for (const file of files) {
    const fullPath = path.join(migrationsDir, file);
    const content = fs.readFileSync(fullPath, 'utf8');
    const statements = splitStatements(content);
    console.log(`→ ${file} (${statements.length} statements)`);
    for (const stmt of statements) {
      await sql(stmt);
    }
  }
  console.log('Migrations applied cleanly.');
}

run().catch((err) => {
  const cause = err?.sourceError?.cause || err?.cause;
  const code = cause?.code || err?.code || '';
  console.error('Migration failed:', err?.message || err);
  if (code) {
    console.error('Network cause code:', code);
  }
  if (cause?.message && cause.message !== err?.message) {
    console.error('Cause detail:', cause.message);
  }
  console.error(`Target host: ${hostForLog}`);
  console.error('Checks: confirm internet/DNS works, try copying the Neon URL without channel_binding, or paste db/migrations/*.sql directly into Neon SQL Editor.');
  process.exit(1);
});
