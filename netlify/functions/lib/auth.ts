import crypto from 'node:crypto';
import type { NeonQueryFunction } from '@neondatabase/serverless';

export const SESSION_COOKIE_NAME = 'between_session';
const SESSION_DURATION_DAYS = 14;

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

export function generateSessionToken(): string {
  return crypto.randomBytes(32).toString('base64url');
}

export function hashSessionToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function generateInviteCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(8);
  let code = '';
  for (let i = 0; i < 8; i++) {
    code += alphabet[bytes[i] % alphabet.length];
  }
  return `${code.slice(0, 4)}-${code.slice(4)}`;
}

export function parseCookie(header: string | null, name: string): string | null {
  if (!header) return null;
  const parts = header.split(';');
  for (const part of parts) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    if (key === name) {
      return decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return null;
}

function isSecureRequest(request: Request): boolean {
  if (request.url.startsWith('https://')) return true;
  const proto = request.headers.get('x-forwarded-proto');
  if (proto && proto.split(',')[0].trim().toLowerCase() === 'https') return true;
  return false;
}

export function buildSessionCookie(token: string, request: Request): string {
  const isHttps = isSecureRequest(request);
  const maxAge = SESSION_DURATION_DAYS * 24 * 60 * 60;
  const attrs = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAge}`,
  ];
  if (isHttps) attrs.push('Secure');
  return attrs.join('; ');
}

export function buildClearSessionCookie(request: Request): string {
  const isHttps = isSecureRequest(request);
  const attrs = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=0',
  ];
  if (isHttps) attrs.push('Secure');
  return attrs.join('; ');
}

export interface AuthUser {
  id: string;
  email: string;
  displayName: string;
  timezone: string;
}

export async function createSession(
  sql: NeonQueryFunction<false, false>,
  userId: string
): Promise<string> {
  const token = generateSessionToken();
  const tokenHash = hashSessionToken(token);
  const expiresAt = new Date(Date.now() + SESSION_DURATION_DAYS * 24 * 60 * 60 * 1000).toISOString();
  await sql`
    INSERT INTO sessions (user_id, token_hash, expires_at)
    VALUES (${userId}, ${tokenHash}, ${expiresAt})
  `;
  return token;
}

export async function getAuthenticatedUser(
  sql: NeonQueryFunction<false, false>,
  request: Request
): Promise<AuthUser | null> {
  const token = parseCookie(request.headers.get('cookie'), SESSION_COOKIE_NAME);
  if (!token) return null;

  const tokenHash = hashSessionToken(token);
  const rows = await sql`
    SELECT u.id, u.email, u.display_name, u.timezone
    FROM sessions s
    INNER JOIN users u ON u.id = s.user_id
    WHERE s.token_hash = ${tokenHash}
      AND s.expires_at > NOW()
    LIMIT 1
  `;

  if (rows.length === 0) return null;
  const row = rows[0];
  return {
    id: String(row.id),
    email: String(row.email),
    displayName: String(row.display_name),
    timezone: String(row.timezone || 'UTC'),
  };
}

export async function deleteSessionByRequest(
  sql: NeonQueryFunction<false, false>,
  request: Request
): Promise<void> {
  const token = parseCookie(request.headers.get('cookie'), SESSION_COOKIE_NAME);
  if (!token) return;
  const tokenHash = hashSessionToken(token);
  await sql`DELETE FROM sessions WHERE token_hash = ${tokenHash}`;
}

export async function verifySpaceMembership(
  sql: NeonQueryFunction<false, false>,
  spaceId: string,
  userId: string
): Promise<boolean> {
  const rows = await sql`
    SELECT 1 FROM space_members
    WHERE space_id = ${spaceId} AND user_id = ${userId}
    LIMIT 1
  `;
  return rows.length > 0;
}

// Best-effort in-memory sliding window rate limit for auth endpoints.
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const existing = rateBuckets.get(key);
  if (!existing || existing.resetAt < now) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (existing.count >= maxRequests) {
    return false;
  }
  existing.count += 1;
  return true;
}

export function getClientIp(request: Request): string {
  const forwarded =
    request.headers.get('x-vercel-forwarded-for') ||
    request.headers.get('x-nf-client-connection-ip') ||
    request.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  return 'local';
}
