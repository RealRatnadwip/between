import dns from 'node:dns';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { neon, neonConfig } from '@neondatabase/serverless';

if (typeof dns.setDefaultResultOrder === 'function') {
  dns.setDefaultResultOrder('ipv4first');
}

// Match Neon's modern direct endpoint default for cell regions (*.c-11...).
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

const TABLES_TO_DROP = [
  'coach_memories',
  'coach_preferences',
  'media_files',
  'shared_objects',
  'capsules',
  'memories',
  'same_moment_responses',
  'same_moment_sessions',
  'same_moment_prompts',
  'moments',
  'space_members',
  'spaces',
  'spotify_connections',
  'sessions',
  'users',
];

async function run() {
  console.log(`Resetting BETWEEN tables on ${hostForLog}...`);
  await sql`SELECT 1`;
  const stmt = `DROP TABLE IF EXISTS ${TABLES_TO_DROP.join(', ')} CASCADE`;
  await sql(stmt);
  console.log(`Dropped ${TABLES_TO_DROP.length} table(s). Run "npm run db:migrate" to recreate them cleanly.`);
}

run().catch((err) => {
  const cause = err?.sourceError?.cause || err?.cause;
  const code = cause?.code || err?.code || '';
  console.error('Reset failed:', err?.message || err);
  if (code) console.error('Network cause code:', code);
  if (cause?.message && cause.message !== err?.message) {
    console.error('Cause detail:', cause.message);
  }
  console.error(`Target host: ${hostForLog}`);
  process.exit(1);
});
