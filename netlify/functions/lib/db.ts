import { neon, neonConfig } from '@neondatabase/serverless';

// Neon's newer regional cell hosts (e.g. *.c-11.us-east-2.aws.neon.tech) do not
// serve the legacy api.<region> hostname used by @neondatabase/serverless v0.10.
// Match Neon's modern default: send HTTP SQL directly to https://<host>/sql.
neonConfig.fetchEndpoint = (host) => `https://${host}/sql`;

export function hasDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim().length > 0);
}

export function getSql() {
  const rawUrl = process.env.DATABASE_URL?.trim();
  if (!rawUrl) {
    throw new Error('DATABASE_UNCONFIGURED');
  }
  let normalized = rawUrl;
  try {
    const parsed = new URL(rawUrl);
    parsed.searchParams.delete('channel_binding');
    normalized = parsed.toString();
  } catch {
    // Pass raw URL through so driver raises a clear configuration error.
  }
  return neon(normalized);
}
