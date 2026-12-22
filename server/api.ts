import type { NeonQueryFunction } from '@neondatabase/serverless';
import {
  buildClearSessionCookie,
  buildSessionCookie,
  checkRateLimit,
  createSession,
  deleteSessionByRequest,
  generateInviteCode,
  getAuthenticatedUser,
  getClientIp,
  hashPassword,
  verifyPassword,
  verifySpaceMembership,
  type AuthUser,
} from './lib/auth.js';
import {
  buildAuthorizeUrl,
  buildClearSpotifyStateCookie,
  buildSpotifyStateCookie,
  exchangeCodeForTokens,
  fetchSpotifyProfile,
  getSpotifyRedirectUri,
  getUserListeningSnapshot,
  isSpotifyConfigured,
  saveInitialSpotifyConnection,
  verifySpotifyState,
} from './lib/spotify.js';
import {
  addCoachMemory,
  buildUniosSystemInstruction,
  clearAllCoachMemories,
  consumeDailyTurn,
  deleteCoachMemory,
  detectSafetyEscalation,
  extractAndSaveMemory,
  formatConversationInput,
  getCoachPreferences,
  isUniosConfigured,
  listCoachMemories,
  loadOptionalRoomContext,
  maybeCompactInfinityMemories,
  normalizeMemoryMode,
  normalizeTone,
  SAFETY_RESPONSE,
  streamUniosReply,
  upsertCoachPreferences,
  type CoachChatMessage,
} from './lib/unios.js';
import { getSql, hasDatabaseConfigured } from './lib/db.js';
import crypto from 'node:crypto';
import {
  badRequest,
  cleanText,
  forbidden,
  isUuid,
  json,
  notFound,
  readJsonBody,
  unauthorized,
  validateOptionalUrl,
} from './lib/http.js';

const ALLOWED_WORLD_KEYS = new Set(['mug', 'postcard', 'record', 'lamp', 'plant', 'book']);
const ALLOWED_MOMENT_KINDS = new Set(['text', 'photo', 'song', 'note']);
const ALLOWED_MEDIA_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const MAX_MEDIA_BYTES = 2 * 1024 * 1024;

function matchesImageMagicBytes(buf: Buffer, mimeType: string): boolean {
  if (buf.length < 12) return false;
  if (mimeType === 'image/jpeg') {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    return (
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47
    );
  }
  if (mimeType === 'image/gif') {
    const header = buf.subarray(0, 6).toString('ascii');
    return header === 'GIF87a' || header === 'GIF89a';
  }
  if (mimeType === 'image/webp') {
    return (
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

function normalizeApiPath(rawUrl: string): string {
  const url = new URL(rawUrl);
  let p = url.pathname;
  if (p.startsWith('/api')) {
    p = p.slice('/api'.length);
  }
  if (!p.startsWith('/')) p = `/${p}`;
  if (p.length > 1 && p.endsWith('/')) p = p.slice(0, -1);
  return p;
}

async function getUserSpace(sql: NeonQueryFunction<false, false>, userId: string) {
  const spaceRows = await sql`
    SELECT s.id, s.name, s.invite_code, s.created_at
    FROM spaces s
    INNER JOIN space_members sm ON sm.space_id = s.id
    WHERE sm.user_id = ${userId}
    ORDER BY sm.joined_at ASC
    LIMIT 1
  `;
  if (spaceRows.length === 0) return null;

  const s = spaceRows[0];
  const memberRows = await sql`
    SELECT u.id, u.display_name, u.timezone, sm.role, sm.nickname, sm.joined_at
    FROM space_members sm
    INNER JOIN users u ON u.id = sm.user_id
    WHERE sm.space_id = ${s.id}
    ORDER BY sm.joined_at ASC
  `;

  return {
    id: String(s.id),
    name: String(s.name),
    inviteCode: String(s.invite_code),
    memberCount: memberRows.length,
    members: memberRows.map((m) => ({
      id: String(m.id),
      displayName: String(m.display_name),
      nickname: m.nickname ? String(m.nickname) : null,
      role: (m.role === 'creator' ? 'creator' : 'partner') as 'creator' | 'partner',
      timezone: String(m.timezone || 'UTC'),
      joinedAt: new Date(String(m.joined_at)).toISOString(),
    })),
    createdAt: new Date(String(s.created_at)).toISOString(),
  };
}

function getEffectiveLabel(member: { displayName: string; nickname?: string | null }): string {
  const nick = member.nickname?.trim();
  return nick || member.displayName;
}

async function tryJoinSpaceByInviteCode(
  sql: NeonQueryFunction<false, false>,
  userId: string,
  rawInviteCode: string
): Promise<{ status: 'joined' | 'already_in_same' | 'already_in_other' | 'not_found' | 'full'; spaceId?: string }> {
  const inviteCode = cleanText(rawInviteCode, 24).toUpperCase();
  if (!inviteCode) return { status: 'not_found' };

  const found = await sql`
    SELECT id FROM spaces WHERE UPPER(invite_code) = ${inviteCode} LIMIT 1
  `;
  if (found.length === 0) return { status: 'not_found' };
  const spaceId = String(found[0].id);

  const existingSpace = await getUserSpace(sql, userId);
  if (existingSpace) {
    if (existingSpace.id === spaceId) return { status: 'already_in_same', spaceId };
    return { status: 'already_in_other', spaceId };
  }

  const countRows = await sql`
    SELECT COUNT(*)::int AS total FROM space_members WHERE space_id = ${spaceId}
  `;
  if (Number(countRows[0].total) >= 2) {
    return { status: 'full', spaceId };
  }

  await sql`
    INSERT INTO space_members (space_id, user_id, role)
    VALUES (${spaceId}, ${userId}, 'partner')
    ON CONFLICT (space_id, user_id) DO NOTHING
  `;
  return { status: 'joined', spaceId };
}

async function loadSpaceOverview(sql: NeonQueryFunction<false, false>, user: AuthUser) {
  const space = await getUserSpace(sql, user.id);
  const promptRows = await sql`
    SELECT id, prompt_text, category
    FROM same_moment_prompts
    WHERE is_active = TRUE
    ORDER BY created_at ASC
  `;

  const sameMomentPrompts = promptRows.map((p) => ({
    id: String(p.id),
    promptText: String(p.prompt_text),
    category: String(p.category),
  }));

  if (!space) {
    return {
      user,
      space: null,
      moments: [],
      sameMomentPrompts,
      sameMomentSessions: [],
      memories: [],
      capsules: [],
      sharedObjects: [],
    };
  }

  const [momentRows, sessionRows, responseRows, memoryRows, capsuleRows, objectRows] =
    await Promise.all([
      sql`
        SELECT m.*, u.display_name AS author_name
        FROM moments m
        INNER JOIN users u ON u.id = m.author_id
        WHERE m.space_id = ${space.id}
        ORDER BY m.created_at DESC
        LIMIT 80
      `,
      sql`
        SELECT * FROM same_moment_sessions
        WHERE space_id = ${space.id}
        ORDER BY created_at DESC
        LIMIT 30
      `,
      sql`
        SELECT r.*, u.display_name AS author_name
        FROM same_moment_responses r
        INNER JOIN users u ON u.id = r.author_id
        WHERE r.space_id = ${space.id}
        ORDER BY r.created_at ASC
      `,
      sql`
        SELECT * FROM memories
        WHERE space_id = ${space.id}
        ORDER BY memory_date DESC, created_at DESC
        LIMIT 100
      `,
      sql`
        SELECT c.*, u.display_name AS author_name
        FROM capsules c
        INNER JOIN users u ON u.id = c.author_id
        WHERE c.space_id = ${space.id}
        ORDER BY c.open_at ASC
        LIMIT 60
      `,
      sql`
        SELECT o.*, u.display_name AS added_by_name
        FROM shared_objects o
        LEFT JOIN users u ON u.id = o.added_by
        WHERE o.space_id = ${space.id}
        ORDER BY o.created_at ASC
      `,
    ]);

  const responsesBySession = new Map<string, Array<Record<string, unknown>>>();
  for (const r of responseRows) {
    const sid = String(r.session_id);
    const list = responsesBySession.get(sid) || [];
    list.push(r);
    responsesBySession.set(sid, list);
  }

  const labelById = new Map<string, string>();
  for (const m of space.members) {
    labelById.set(m.id, getEffectiveLabel(m));
  }
  const labelFor = (id: unknown, fallback: unknown) =>
    labelById.get(String(id)) || String(fallback || '');

  const nowMs = Date.now();

  return {
    user,
    space,
    moments: momentRows.map((m) => ({
      id: String(m.id),
      spaceId: String(m.space_id),
      authorId: String(m.author_id),
      authorName: labelFor(m.author_id, m.author_name),
      kind: String(m.kind),
      body: String(m.body),
      mediaUrl: m.media_url ? String(m.media_url) : null,
      songTitle: m.song_title ? String(m.song_title) : null,
      songArtist: m.song_artist ? String(m.song_artist) : null,
      songUrl: m.song_url ? String(m.song_url) : null,
      moodLabel: m.mood_label ? String(m.mood_label) : null,
      savedAsMemory: Boolean(m.saved_as_memory),
      createdAt: new Date(String(m.created_at)).toISOString(),
    })),
    sameMomentPrompts,
    sameMomentSessions: sessionRows.map((s) => {
      const sid = String(s.id);
      const status = String(s.status) as 'open' | 'ready' | 'revealed';
      const rawResponses = responsesBySession.get(sid) || [];
      return {
        id: sid,
        spaceId: String(s.space_id),
        promptText: String(s.prompt_text),
        status,
        revealedAt: s.revealed_at ? new Date(String(s.revealed_at)).toISOString() : null,
        savedAsMemory: Boolean(s.saved_as_memory),
        createdAt: new Date(String(s.created_at)).toISOString(),
        // CRITICAL: Never expose partner response body before status === 'revealed'.
        responses: rawResponses.map((r) => {
          const authorId = String(r.author_id);
          const isSelf = authorId === user.id;
          const isRevealed = status === 'revealed';
          return {
            authorId,
            authorName: labelFor(r.author_id, r.author_name),
            submitted: true as const,
            body: isRevealed || isSelf ? String(r.body) : null,
            createdAt: new Date(String(r.created_at)).toISOString(),
          };
        }),
      };
    }),
    memories: memoryRows.map((mem) => ({
      id: String(mem.id),
      spaceId: String(mem.space_id),
      sourceType: String(mem.source_type),
      sourceId: mem.source_id ? String(mem.source_id) : null,
      title: String(mem.title),
      body: String(mem.body),
      partnerBody: mem.partner_body ? String(mem.partner_body) : null,
      authorLabel: mem.author_label ? String(mem.author_label) : null,
      partnerLabel: mem.partner_label ? String(mem.partner_label) : null,
      mediaUrl: mem.media_url ? String(mem.media_url) : null,
      memoryDate: String(mem.memory_date).slice(0, 10),
      createdAt: new Date(String(mem.created_at)).toISOString(),
    })),
    capsules: capsuleRows.map((c) => {
      const openAtIso = new Date(String(c.open_at)).toISOString();
      const eligible = new Date(openAtIso).getTime() <= nowMs;
      const openedAtIso = c.opened_at ? new Date(String(c.opened_at)).toISOString() : null;
      const isAuthor = String(c.author_id) === user.id;
      const isLocked = !openedAtIso && !eligible;
      // CRITICAL: Server enforces time-lock; recipient cannot read body before open_at.
      const canReadBody = Boolean(openedAtIso) || isAuthor;
      return {
        id: String(c.id),
        spaceId: String(c.space_id),
        authorId: String(c.author_id),
        authorName: labelFor(c.author_id, c.author_name),
        title: String(c.title),
        body: canReadBody ? String(c.body) : null,
        openAt: openAtIso,
        openedAt: openedAtIso,
        isLocked,
        canOpen: eligible && !openedAtIso,
        isAuthor,
        createdAt: new Date(String(c.created_at)).toISOString(),
      };
    }),
    sharedObjects: objectRows.map((o) => ({
      id: String(o.id),
      spaceId: String(o.space_id),
      objectKey: String(o.object_key),
      title: String(o.title),
      note: String(o.note),
      linkedMemoryId: o.linked_memory_id ? String(o.linked_memory_id) : null,
      linkedMomentId: o.linked_moment_id ? String(o.linked_moment_id) : null,
      addedByName: o.added_by ? labelFor(o.added_by, o.added_by_name) : (o.added_by_name ? String(o.added_by_name) : null),
      createdAt: new Date(String(o.created_at)).toISOString(),
    })),
  };
}

export default async function handler(request: Request): Promise<Response> {
  const path = normalizeApiPath(request.url);
  const method = request.method.toUpperCase();

  if (path === '/health' && method === 'GET') {
    return json({
      ok: true,
      databaseConfigured: hasDatabaseConfigured(),
      demoAvailable: true,
    });
  }

  if (!hasDatabaseConfigured()) {
    return json(
      {
        error:
          'Database is not configured in this environment yet. Set DATABASE_URL to enable live accounts, or explore the full experience in /app/demo.',
        code: 'DATABASE_UNCONFIGURED',
      },
      { status: 503 }
    );
  }

  let sql: NeonQueryFunction<false, false>;
  try {
    sql = getSql();
  } catch {
    return json({ error: 'Unable to initialize database connection.' }, { status: 503 });
  }

  try {
    // ── Public invite preview (safe: exposes only room name & creator first name) ──
    const invitePreviewMatch = path.match(/^\/spaces\/invite\/([^/]+)$/);
    if (invitePreviewMatch && method === 'GET') {
      const code = decodeURIComponent(invitePreviewMatch[1]).trim().toUpperCase().slice(0, 24);
      const rows = await sql`
        SELECT s.id, s.name, s.invite_code, u.display_name AS creator_name,
               (SELECT COUNT(*)::int FROM space_members sm WHERE sm.space_id = s.id) AS member_count
        FROM spaces s
        LEFT JOIN users u ON u.id = s.created_by
        WHERE UPPER(s.invite_code) = ${code}
        LIMIT 1
      `;
      if (rows.length === 0) {
        return notFound('No room matches that invite link.');
      }
      const r = rows[0];
      const memberCount = Number(r.member_count || 0);
      return json({
        invite: {
          inviteCode: String(r.invite_code),
          spaceName: String(r.name),
          creatorName: String(r.creator_name || 'your person'),
          memberCount,
          isFull: memberCount >= 2,
        },
      });
    }

    // ── Auth routes ──────────────────────────────────────────────
    if (path === '/auth/signup' && method === 'POST') {
      const ip = getClientIp(request);
      if (!checkRateLimit(`signup:${ip}`, 10, 60_000)) {
        return json({ error: 'Too many signup attempts. Please wait a moment.' }, { status: 429 });
      }
      const body = await readJsonBody(request);
      if (!body) return badRequest('Invalid request body.');

      const email = cleanText(body.email, 160).toLowerCase();
      const displayName = cleanText(body.displayName, 60);
      const password = typeof body.password === 'string' ? body.password : '';
      const timezone = cleanText(body.timezone, 64) || 'UTC';
      const inviteCode = cleanText(body.inviteCode, 24);

      if (!email || !email.includes('@')) return badRequest('Please enter a valid email address.');
      if (!displayName) return badRequest('Please share the name your partner knows you by.');
      if (password.length < 8) return badRequest('Password must be at least 8 characters.');

      const existing = await sql`SELECT id FROM users WHERE email = ${email} LIMIT 1`;
      if (existing.length > 0) {
        return json({ error: 'An account with this email already exists.' }, { status: 409 });
      }

      const passwordHash = hashPassword(password);
      const inserted = await sql`
        INSERT INTO users (email, display_name, password_hash, timezone)
        VALUES (${email}, ${displayName}, ${passwordHash}, ${timezone})
        RETURNING id, email, display_name, timezone
      `;
      const u = inserted[0];
      const userId = String(u.id);
      const token = await createSession(sql, userId);

      let joinedSpace = false;
      if (inviteCode) {
        const joinResult = await tryJoinSpaceByInviteCode(sql, userId, inviteCode);
        joinedSpace = joinResult.status === 'joined' || joinResult.status === 'already_in_same';
      }

      return json(
        {
          user: {
            id: userId,
            email: String(u.email),
            displayName: String(u.display_name),
            timezone: String(u.timezone),
          },
          joinedSpace,
        },
        {
          status: 201,
          headers: { 'set-cookie': buildSessionCookie(token, request) },
        }
      );
    }

    if (path === '/auth/login' && method === 'POST') {
      const ip = getClientIp(request);
      if (!checkRateLimit(`login:${ip}`, 15, 60_000)) {
        return json({ error: 'Too many login attempts. Please wait a moment.' }, { status: 429 });
      }
      const body = await readJsonBody(request);
      if (!body) return badRequest('Invalid request body.');

      const email = cleanText(body.email, 160).toLowerCase();
      const password = typeof body.password === 'string' ? body.password : '';
      const inviteCode = cleanText(body.inviteCode, 24);
      if (!email || !password) return badRequest('Email and password are required.');

      const rows = await sql`
        SELECT id, email, display_name, password_hash, timezone
        FROM users
        WHERE email = ${email}
        LIMIT 1
      `;
      if (rows.length === 0 || !verifyPassword(password, String(rows[0].password_hash))) {
        return unauthorized('Those credentials did not match any account.');
      }

      const u = rows[0];
      const userId = String(u.id);
      const token = await createSession(sql, userId);

      let joinedSpace = false;
      if (inviteCode) {
        const joinResult = await tryJoinSpaceByInviteCode(sql, userId, inviteCode);
        joinedSpace = joinResult.status === 'joined' || joinResult.status === 'already_in_same';
      }

      return json(
        {
          user: {
            id: userId,
            email: String(u.email),
            displayName: String(u.display_name),
            timezone: String(u.timezone),
          },
          joinedSpace,
        },
        { headers: { 'set-cookie': buildSessionCookie(token, request) } }
      );
    }

    if (path === '/auth/logout' && method === 'POST') {
      await deleteSessionByRequest(sql, request);
      return json({ ok: true }, { headers: { 'set-cookie': buildClearSessionCookie(request) } });
    }

    if (path === '/auth/me' && method === 'GET') {
      const user = await getAuthenticatedUser(sql, request);
      if (!user) return unauthorized();
      const space = await getUserSpace(sql, user.id);
      return json({ user, space });
    }

    // All routes below require authenticated user.
    const user = await getAuthenticatedUser(sql, request);
    if (!user) return unauthorized();

    // ── Space overview ───────────────────────────────────────────
    if (path === '/space/overview' && method === 'GET') {
      const overview = await loadSpaceOverview(sql, user);
      return json(overview);
    }

    if (path === '/spaces' && method === 'POST') {
      const existing = await getUserSpace(sql, user.id);
      if (existing) {
        return json({ error: 'You already belong to a shared space.' }, { status: 409 });
      }
      const body = await readJsonBody(request);
      if (!body) return badRequest('Invalid request body.');
      const name = cleanText(body.name, 80) || 'our little space';

      let inviteCode = generateInviteCode();
      for (let attempt = 0; attempt < 4; attempt++) {
        const collision = await sql`SELECT id FROM spaces WHERE invite_code = ${inviteCode} LIMIT 1`;
        if (collision.length === 0) break;
        inviteCode = generateInviteCode();
      }

      const created = await sql`
        INSERT INTO spaces (name, invite_code, created_by)
        VALUES (${name}, ${inviteCode}, ${user.id})
        RETURNING id
      `;
      const spaceId = String(created[0].id);

      await sql`
        INSERT INTO space_members (space_id, user_id, role)
        VALUES (${spaceId}, ${user.id}, 'creator')
      `;

      // Seed one open Same Moment prompt so the space immediately feels inviting.
      const promptRows = await sql`
        SELECT id, prompt_text FROM same_moment_prompts
        WHERE is_active = TRUE
        ORDER BY created_at ASC
        LIMIT 1
      `;
      if (promptRows.length > 0) {
        await sql`
          INSERT INTO same_moment_sessions (space_id, prompt_id, prompt_text, status, created_by)
          VALUES (${spaceId}, ${promptRows[0].id}, ${promptRows[0].prompt_text}, 'open', ${user.id})
        `;
      }

      const overview = await loadSpaceOverview(sql, user);
      return json(overview, { status: 201 });
    }

    if (path === '/spaces' && method === 'PATCH') {
      const existing = await getUserSpace(sql, user.id);
      if (!existing) return notFound('You are not in a shared room yet.');
      const body = await readJsonBody(request);
      if (!body) return badRequest('Invalid request body.');
      const name = cleanText(body.name, 80);
      if (!name) return badRequest('Give your room a gentle name.');
      await sql`UPDATE spaces SET name = ${name} WHERE id = ${existing.id}`;
      const overview = await loadSpaceOverview(sql, user);
      return json(overview);
    }

    // Set or clear PARTNER's nickname ONLY — users can never set their own nickname.
    if (path === '/spaces/partner-nickname' && method === 'PATCH') {
      const existing = await getUserSpace(sql, user.id);
      if (!existing) return notFound('You are not in a shared room yet.');
      const partner = existing.members.find((m) => m.id !== user.id);
      if (!partner) {
        return badRequest('Wait for your partner to join before giving them a nickname.');
      }
      const body = await readJsonBody(request);
      if (!body) return badRequest('Invalid request body.');
      const rawNick = typeof body.nickname === 'string' ? body.nickname.trim().slice(0, 40) : '';
      const nextNick = rawNick.length > 0 ? rawNick : null;

      await sql`
        UPDATE space_members
        SET nickname = ${nextNick}
        WHERE space_id = ${existing.id}
          AND user_id = ${partner.id}
          AND user_id <> ${user.id}
      `;
      const overview = await loadSpaceOverview(sql, user);
      return json(overview);
    }

    if (path === '/spaces/join' && method === 'POST') {
      const body = await readJsonBody(request);
      if (!body) return badRequest('Invalid request body.');
      const inviteCode = cleanText(body.inviteCode, 24).toUpperCase();
      if (!inviteCode) return badRequest('Invite code is required.');

      const result = await tryJoinSpaceByInviteCode(sql, user.id, inviteCode);
      if (result.status === 'not_found') {
        return notFound('No room matches that invite code.');
      }
      if (result.status === 'already_in_other') {
        return json({ error: 'You already belong to another private room.' }, { status: 409 });
      }
      if (result.status === 'full') {
        return json({ error: 'This room already has both people inside.' }, { status: 409 });
      }

      const overview = await loadSpaceOverview(sql, user);
      return json(overview);
    }

    // ── Moments ──────────────────────────────────────────────────
    if (path === '/moments' && method === 'POST') {
      const body = await readJsonBody(request);
      if (!body) return badRequest('Invalid request body.');
      const space = await getUserSpace(sql, user.id);
      if (!space) return badRequest('Create or join a shared space first.');

      const kind = cleanText(body.kind, 16) || 'text';
      if (!ALLOWED_MOMENT_KINDS.has(kind)) return badRequest('Invalid moment kind.');
      const text = cleanText(body.body, 1200);
      if (!text) return badRequest('Write a small note before leaving this moment.');

      const mediaUrl = validateOptionalUrl(body.mediaUrl);
      const songTitle = cleanText(body.songTitle, 120) || null;
      const songArtist = cleanText(body.songArtist, 120) || null;
      const songUrl = validateOptionalUrl(body.songUrl);
      const moodLabel = cleanText(body.moodLabel, 40) || null;

      const inserted = await sql`
        INSERT INTO moments (space_id, author_id, kind, body, media_url, song_title, song_artist, song_url, mood_label)
        VALUES (${space.id}, ${user.id}, ${kind}, ${text}, ${mediaUrl}, ${songTitle}, ${songArtist}, ${songUrl}, ${moodLabel})
        RETURNING *
      `;
      const m = inserted[0];
      return json(
        {
          moment: {
            id: String(m.id),
            spaceId: String(m.space_id),
            authorId: String(m.author_id),
            authorName: user.displayName,
            kind: String(m.kind),
            body: String(m.body),
            mediaUrl: m.media_url ? String(m.media_url) : null,
            songTitle: m.song_title ? String(m.song_title) : null,
            songArtist: m.song_artist ? String(m.song_artist) : null,
            songUrl: m.song_url ? String(m.song_url) : null,
            moodLabel: m.mood_label ? String(m.mood_label) : null,
            savedAsMemory: Boolean(m.saved_as_memory),
            createdAt: new Date(String(m.created_at)).toISOString(),
          },
        },
        { status: 201 }
      );
    }

    const momentSaveMatch = path.match(/^\/moments\/([^/]+)\/save-memory$/);
    if (momentSaveMatch && method === 'POST') {
      const momentId = momentSaveMatch[1];
      if (!isUuid(momentId)) return badRequest('Invalid moment ID.');
      const rows = await sql`
        SELECT m.*, u.display_name AS author_name
        FROM moments m
        INNER JOIN users u ON u.id = m.author_id
        WHERE m.id = ${momentId}
        LIMIT 1
      `;
      if (rows.length === 0) return notFound('Moment not found.');
      const m = rows[0];
      const allowed = await verifySpaceMembership(sql, String(m.space_id), user.id);
      if (!allowed) return forbidden();

      if (!m.saved_as_memory) {
        const body = await readJsonBody(request);
        const title =
          cleanText(body?.title, 120) ||
          (m.song_title ? `listening to ${String(m.song_title)}` : `a little moment from ${String(m.author_name).toLowerCase()}`);

        await sql`
          INSERT INTO memories (space_id, author_id, source_type, source_id, title, body, author_label, media_url, memory_date)
          VALUES (
            ${m.space_id},
            ${m.author_id},
            'moment',
            ${m.id},
            ${title},
            ${m.body},
            ${m.author_name},
            ${m.media_url},
            ${new Date(String(m.created_at)).toISOString().slice(0, 10)}
          )
        `;
        await sql`UPDATE moments SET saved_as_memory = TRUE WHERE id = ${m.id}`;
      }
      const overview = await loadSpaceOverview(sql, user);
      return json(overview);
    }

    // ── Same Moment ──────────────────────────────────────────────
    if (path === '/same-moment/sessions' && method === 'POST') {
      const space = await getUserSpace(sql, user.id);
      if (!space) return badRequest('Create or join a shared space first.');
      const body = await readJsonBody(request);
      if (!body) return badRequest('Invalid request body.');

      const promptId = typeof body.promptId === 'string' && isUuid(body.promptId) ? body.promptId : null;
      let promptText = cleanText(body.promptText, 240);

      if (promptId) {
        const pRows = await sql`SELECT prompt_text FROM same_moment_prompts WHERE id = ${promptId} LIMIT 1`;
        if (pRows.length > 0) promptText = String(pRows[0].prompt_text);
      }
      if (!promptText || promptText.length < 3) {
        return badRequest('Choose or write a prompt for both of you.');
      }

      await sql`
        INSERT INTO same_moment_sessions (space_id, prompt_id, prompt_text, status, created_by)
        VALUES (${space.id}, ${promptId}, ${promptText}, 'open', ${user.id})
      `;
      const overview = await loadSpaceOverview(sql, user);
      return json(overview, { status: 201 });
    }

    const smRespondMatch = path.match(/^\/same-moment\/sessions\/([^/]+)\/respond$/);
    if (smRespondMatch && method === 'POST') {
      const sessionId = smRespondMatch[1];
      if (!isUuid(sessionId)) return badRequest('Invalid session ID.');
      const body = await readJsonBody(request);
      if (!body) return badRequest('Invalid request body.');
      const responseText = cleanText(body.body, 800);
      if (!responseText) return badRequest('Write your answer before sealing it.');

      const sRows = await sql`SELECT * FROM same_moment_sessions WHERE id = ${sessionId} LIMIT 1`;
      if (sRows.length === 0) return notFound('Same Moment session not found.');
      const session = sRows[0];
      const allowed = await verifySpaceMembership(sql, String(session.space_id), user.id);
      if (!allowed) return forbidden();
      if (session.status === 'revealed') {
        return badRequest('This moment has already been revealed.');
      }

      await sql`
        INSERT INTO same_moment_responses (session_id, space_id, author_id, body)
        VALUES (${sessionId}, ${session.space_id}, ${user.id}, ${responseText})
        ON CONFLICT (session_id, author_id)
        DO UPDATE SET body = EXCLUDED.body, created_at = NOW()
      `;

      const countRows = await sql`
        SELECT COUNT(DISTINCT author_id)::int AS total
        FROM same_moment_responses
        WHERE session_id = ${sessionId}
      `;
      if (Number(countRows[0].total) >= 2) {
        await sql`UPDATE same_moment_sessions SET status = 'ready' WHERE id = ${sessionId}`;
      }

      const overview = await loadSpaceOverview(sql, user);
      return json(overview);
    }

    const smRevealMatch = path.match(/^\/same-moment\/sessions\/([^/]+)\/reveal$/);
    if (smRevealMatch && method === 'POST') {
      const sessionId = smRevealMatch[1];
      if (!isUuid(sessionId)) return badRequest('Invalid session ID.');
      const sRows = await sql`SELECT * FROM same_moment_sessions WHERE id = ${sessionId} LIMIT 1`;
      if (sRows.length === 0) return notFound('Same Moment session not found.');
      const session = sRows[0];
      const allowed = await verifySpaceMembership(sql, String(session.space_id), user.id);
      if (!allowed) return forbidden();

      const countRows = await sql`
        SELECT COUNT(DISTINCT author_id)::int AS total
        FROM same_moment_responses
        WHERE session_id = ${sessionId}
      `;
      if (Number(countRows[0].total) < 2) {
        return badRequest('Both responses must be sealed before revealing.');
      }

      await sql`
        UPDATE same_moment_sessions
        SET status = 'revealed', revealed_at = COALESCE(revealed_at, NOW())
        WHERE id = ${sessionId}
      `;
      const overview = await loadSpaceOverview(sql, user);
      return json(overview);
    }

    const smSaveMatch = path.match(/^\/same-moment\/sessions\/([^/]+)\/save-memory$/);
    if (smSaveMatch && method === 'POST') {
      const sessionId = smSaveMatch[1];
      if (!isUuid(sessionId)) return badRequest('Invalid session ID.');
      const sRows = await sql`SELECT * FROM same_moment_sessions WHERE id = ${sessionId} LIMIT 1`;
      if (sRows.length === 0) return notFound('Same Moment session not found.');
      const session = sRows[0];
      const allowed = await verifySpaceMembership(sql, String(session.space_id), user.id);
      if (!allowed) return forbidden();
      if (session.status !== 'revealed') {
        return badRequest('Reveal both responses before saving as a memory.');
      }

      if (!session.saved_as_memory) {
        const responses = await sql`
          SELECT r.body, u.display_name
          FROM same_moment_responses r
          INNER JOIN users u ON u.id = r.author_id
          WHERE r.session_id = ${sessionId}
          ORDER BY r.created_at ASC
        `;
        const first = responses[0];
        const second = responses[1];
        await sql`
          INSERT INTO memories (
            space_id, author_id, source_type, source_id, title, body, partner_body, author_label, partner_label, memory_date
          )
          VALUES (
            ${session.space_id},
            ${user.id},
            'same_moment',
            ${sessionId},
            ${String(session.prompt_text).slice(0, 120)},
            ${first ? String(first.body) : ''},
            ${second ? String(second.body) : null},
            ${first ? String(first.display_name) : null},
            ${second ? String(second.display_name) : null},
            CURRENT_DATE
          )
        `;
        await sql`UPDATE same_moment_sessions SET saved_as_memory = TRUE WHERE id = ${sessionId}`;
      }

      const overview = await loadSpaceOverview(sql, user);
      return json(overview);
    }

    // ── Time Capsules ────────────────────────────────────────────
    if (path === '/capsules' && method === 'POST') {
      const space = await getUserSpace(sql, user.id);
      if (!space) return badRequest('Create or join a shared space first.');
      const body = await readJsonBody(request);
      if (!body) return badRequest('Invalid request body.');

      const title = cleanText(body.title, 120);
      const message = cleanText(body.body, 2400);
      const openAtRaw = cleanText(body.openAt, 64);

      if (!title) return badRequest('Give this capsule a short title.');
      if (!message) return badRequest('Write the message you want to seal inside.');
      const openAtDate = new Date(openAtRaw);
      if (Number.isNaN(openAtDate.getTime())) {
        return badRequest('Choose a valid opening date.');
      }

      await sql`
        INSERT INTO capsules (space_id, author_id, title, body, open_at)
        VALUES (${space.id}, ${user.id}, ${title}, ${message}, ${openAtDate.toISOString()})
      `;
      const overview = await loadSpaceOverview(sql, user);
      return json(overview, { status: 201 });
    }

    const capsuleOpenMatch = path.match(/^\/capsules\/([^/]+)\/open$/);
    if (capsuleOpenMatch && method === 'POST') {
      const capsuleId = capsuleOpenMatch[1];
      if (!isUuid(capsuleId)) return badRequest('Invalid capsule ID.');
      const rows = await sql`SELECT * FROM capsules WHERE id = ${capsuleId} LIMIT 1`;
      if (rows.length === 0) return notFound('Capsule not found.');
      const c = rows[0];
      const allowed = await verifySpaceMembership(sql, String(c.space_id), user.id);
      if (!allowed) return forbidden();

      // Strictly enforce opening date on server.
      if (new Date(String(c.open_at)).getTime() > Date.now()) {
        return json(
          { error: 'This capsule is still sealed until its opening date.' },
          { status: 403 }
        );
      }

      await sql`
        UPDATE capsules
        SET opened_at = COALESCE(opened_at, NOW()), opened_by = COALESCE(opened_by, ${user.id})
        WHERE id = ${capsuleId}
      `;
      const overview = await loadSpaceOverview(sql, user);
      return json(overview);
    }

    // ── Shared Objects (Our Little World) ────────────────────────
    if (path === '/shared-objects' && method === 'POST') {
      const space = await getUserSpace(sql, user.id);
      if (!space) return badRequest('Create or join a shared space first.');
      const body = await readJsonBody(request);
      if (!body) return badRequest('Invalid request body.');

      const objectKey = cleanText(body.objectKey, 32);
      if (!ALLOWED_WORLD_KEYS.has(objectKey)) return badRequest('Invalid object type.');
      const title = cleanText(body.title, 80);
      const note = cleanText(body.note, 400);
      if (!title || !note) return badRequest('Give this keepsake a title and a small note.');

      const linkedMemoryId =
        typeof body.linkedMemoryId === 'string' && isUuid(body.linkedMemoryId) ? body.linkedMemoryId : null;
      const linkedMomentId =
        typeof body.linkedMomentId === 'string' && isUuid(body.linkedMomentId) ? body.linkedMomentId : null;

      await sql`
        INSERT INTO shared_objects (space_id, added_by, object_key, title, note, linked_memory_id, linked_moment_id)
        VALUES (${space.id}, ${user.id}, ${objectKey}, ${title}, ${note}, ${linkedMemoryId}, ${linkedMomentId})
      `;
      const overview = await loadSpaceOverview(sql, user);
      return json(overview, { status: 201 });
    }

    const deleteObjectMatch = path.match(/^\/shared-objects\/([^/]+)$/);
    if (deleteObjectMatch && method === 'DELETE') {
      const objectId = deleteObjectMatch[1];
      if (!isUuid(objectId)) return badRequest('Invalid keepsake ID.');
      const rows = await sql`
        SELECT space_id FROM shared_objects WHERE id = ${objectId} LIMIT 1
      `;
      if (rows.length === 0) return notFound('Keepsake not found.');
      const allowed = await verifySpaceMembership(sql, String(rows[0].space_id), user.id);
      if (!allowed) return forbidden();
      await sql`DELETE FROM shared_objects WHERE id = ${objectId}`;
      const overview = await loadSpaceOverview(sql, user);
      return json(overview);
    }

    // ── Spotify OAuth & Listening Presence ───────────────────────
    if (path === '/spotify/status' && method === 'GET') {
      const space = await getUserSpace(sql, user.id);
      const partner = space?.members.find((m) => m.id !== user.id);
      const [selfSnap, partnerSnap] = await Promise.all([
        sql`SELECT 1 FROM spotify_connections WHERE user_id = ${user.id} LIMIT 1`,
        partner
          ? sql`SELECT 1 FROM spotify_connections WHERE user_id = ${partner.id} LIMIT 1`
          : Promise.resolve([]),
      ]);
      return json({
        configured: isSpotifyConfigured(),
        redirectUri: getSpotifyRedirectUri(request),
        selfConnected: selfSnap.length > 0,
        partnerConnected: partnerSnap.length > 0,
      });
    }

    if (path === '/spotify/connect' && method === 'GET') {
      if (!isSpotifyConfigured()) {
        return new Response(null, {
          status: 302,
          headers: { location: '/app/settings?spotify=not_configured' },
        });
      }
      const state = crypto.randomBytes(24).toString('base64url');
      return new Response(null, {
        status: 302,
        headers: {
          location: buildAuthorizeUrl(request, state),
          'set-cookie': buildSpotifyStateCookie(state, request),
          'cache-control': 'no-store',
        },
      });
    }

    if (path === '/spotify/callback' && method === 'GET') {
      const url = new URL(request.url);
      const oauthError = url.searchParams.get('error');
      const code = url.searchParams.get('code');
      const state = url.searchParams.get('state');
      const clearCookie = buildClearSpotifyStateCookie(request);

      if (oauthError) {
        return new Response(null, {
          status: 302,
          headers: {
            location: `/app/settings?spotify=cancelled`,
            'set-cookie': clearCookie,
          },
        });
      }
      if (!isSpotifyConfigured() || !code || !verifySpotifyState(request, state)) {
        return new Response(null, {
          status: 302,
          headers: {
            location: `/app/settings?spotify=error`,
            'set-cookie': clearCookie,
          },
        });
      }

      try {
        const tokens = await exchangeCodeForTokens(request, code);
        const profile = await fetchSpotifyProfile(tokens.access_token);
        await saveInitialSpotifyConnection(sql, user.id, tokens, profile);
        return new Response(null, {
          status: 302,
          headers: {
            location: '/app/settings?spotify=connected',
            'set-cookie': clearCookie,
          },
        });
      } catch (err) {
        console.error('[between-spotify-callback]', err);
        return new Response(null, {
          status: 302,
          headers: {
            location: '/app/settings?spotify=error',
            'set-cookie': clearCookie,
          },
        });
      }
    }

    if (path === '/spotify/listening' && method === 'GET') {
      const space = await getUserSpace(sql, user.id);
      const selfMember = space?.members.find((m) => m.id === user.id);
      const partner = space?.members.find((m) => m.id !== user.id);
      const [selfListening, partnerListening] = await Promise.all([
        getUserListeningSnapshot(sql, user.id),
        partner ? getUserListeningSnapshot(sql, partner.id) : Promise.resolve(null),
      ]);
      return json({
        configured: isSpotifyConfigured(),
        self: {
          userId: user.id,
          name: selfMember ? getEffectiveLabel(selfMember) : user.displayName,
          ...selfListening,
        },
        partner: partner
          ? {
              userId: partner.id,
              name: getEffectiveLabel(partner),
              ...partnerListening!,
            }
          : null,
      });
    }

    if (path === '/spotify/disconnect' && method === 'POST') {
      await sql`DELETE FROM spotify_connections WHERE user_id = ${user.id}`;
      return json({ ok: true });
    }

    // ── Neon DB Private Media Storage ────────────────────────────
    if (path === '/media' && method === 'POST') {
      const space = await getUserSpace(sql, user.id);
      if (!space) return badRequest('Create or join a shared room before uploading photos.');
      const body = await readJsonBody(request);
      if (!body) return badRequest('Invalid upload payload.');

      const mimeType = cleanText(body.mimeType, 40).toLowerCase();
      const rawBase64 = typeof body.dataBase64 === 'string' ? body.dataBase64.trim() : '';
      if (!ALLOWED_MEDIA_MIME_TYPES.has(mimeType)) {
        return badRequest('Only JPEG, PNG, WebP, and GIF images are supported.');
      }
      if (!rawBase64) return badRequest('Image data is empty.');

      const stripped = rawBase64.replace(/^data:[^;]+;base64,/, '');
      const decoded = Buffer.from(stripped, 'base64');
      if (decoded.length === 0 || decoded.length > MAX_MEDIA_BYTES) {
        return badRequest('Image must be 2 MB or smaller.');
      }
      if (!matchesImageMagicBytes(decoded, mimeType)) {
        return badRequest('Uploaded file does not match a valid image format.');
      }

      const cleanBase64 = decoded.toString('base64');
      const inserted = await sql`
        INSERT INTO media_files (space_id, uploaded_by, mime_type, size_bytes, data)
        VALUES (${space.id}, ${user.id}, ${mimeType}, ${decoded.length}, decode(${cleanBase64}, 'base64'))
        RETURNING id, mime_type, size_bytes
      `;
      const row = inserted[0];
      const id = String(row.id);
      return json(
        {
          id,
          url: `/api/media/${id}`,
          mimeType: String(row.mime_type),
          sizeBytes: Number(row.size_bytes),
        },
        { status: 201 }
      );
    }

    const mediaGetMatch = path.match(/^\/media\/([^/]+)$/);
    if (mediaGetMatch && method === 'GET') {
      const mediaId = mediaGetMatch[1];
      if (!isUuid(mediaId)) return badRequest('Invalid media ID.');
      const rows = await sql`
        SELECT space_id, mime_type, encode(data, 'base64') AS data_b64
        FROM media_files
        WHERE id = ${mediaId}
        LIMIT 1
      `;
      if (rows.length === 0) return notFound('Photo not found.');
      const row = rows[0];
      const allowed = await verifySpaceMembership(sql, String(row.space_id), user.id);
      if (!allowed) return forbidden();

      const bytes = Buffer.from(String(row.data_b64), 'base64');
      return new Response(bytes, {
        status: 200,
        headers: {
          'content-type': String(row.mime_type),
          'content-length': String(bytes.length),
          'cache-control': 'private, max-age=31536000, immutable',
          'x-content-type-options': 'nosniff',
        },
      });
    }

    // ── Leave Room, Delete Room & Delete Account ─────────────────
    if (path === '/spaces/leave' && method === 'POST') {
      const existing = await getUserSpace(sql, user.id);
      if (!existing) return notFound('You are not in a room.');

      await sql`
        DELETE FROM space_members
        WHERE space_id = ${existing.id} AND user_id = ${user.id}
      `;

      const remainingRows = await sql`
        SELECT user_id FROM space_members WHERE space_id = ${existing.id} LIMIT 1
      `;
      if (remainingRows.length === 0) {
        // Auto-delete room and all room data/media when no members remain.
        await sql`DELETE FROM spaces WHERE id = ${existing.id}`;
      } else {
        await sql`
          UPDATE spaces SET created_by = ${String(remainingRows[0].user_id)}
          WHERE id = ${existing.id} AND created_by = ${user.id}
        `;
      }

      const overview = await loadSpaceOverview(sql, user);
      return json(overview);
    }

    if (path === '/spaces' && method === 'DELETE') {
      const existing = await getUserSpace(sql, user.id);
      if (!existing) return notFound('You are not in a room.');
      await sql`DELETE FROM spaces WHERE id = ${existing.id}`;
      const overview = await loadSpaceOverview(sql, user);
      return json(overview);
    }

    if (path === '/account/timezone' && method === 'PATCH') {
      const body = await readJsonBody(request);
      if (!body) return badRequest('Invalid request body.');
      const timezone = cleanText(body.timezone, 64);
      if (!timezone) return badRequest('Choose a valid timezone.');
      try {
        new Intl.DateTimeFormat(undefined, { timeZone: timezone });
      } catch {
        return badRequest('Invalid IANA timezone.');
      }
      await sql`UPDATE users SET timezone = ${timezone} WHERE id = ${user.id}`;
      const overview = await loadSpaceOverview(sql, { ...user, timezone });
      return json(overview);
    }

    if (path === '/account' && method === 'DELETE') {
      const body = await readJsonBody(request);
      const password = typeof body?.password === 'string' ? body.password : '';
      if (!password) return badRequest('Please enter your password to delete your account.');

      const userRows = await sql`
        SELECT id, password_hash FROM users WHERE id = ${user.id} LIMIT 1
      `;
      if (userRows.length === 0 || !verifyPassword(password, String(userRows[0].password_hash))) {
        return unauthorized('Password did not match your account.');
      }

      const space = await getUserSpace(sql, user.id);
      if (space) {
        const remainingPartner = space.members.find((m) => m.id !== user.id);
        if (!remainingPartner) {
          await sql`DELETE FROM spaces WHERE id = ${space.id}`;
        } else {
          await sql`
            UPDATE spaces SET created_by = ${remainingPartner.id}
            WHERE id = ${space.id} AND created_by = ${user.id}
          `;
        }
      }

      await sql`DELETE FROM users WHERE id = ${user.id}`;
      // Safety sweep: ensure no empty orphan room can remain.
      await sql`
        DELETE FROM spaces s
        WHERE NOT EXISTS (
          SELECT 1 FROM space_members sm WHERE sm.space_id = s.id
        )
      `;
      return json(
        { ok: true },
        { headers: { 'set-cookie': buildClearSessionCookie(request) } }
      );
    }

    // ── unios: Private Per-User AI Relationship Coach ────────────
    if (path === '/coach/status' && method === 'GET') {
      const [preferences, memories] = await Promise.all([
        getCoachPreferences(sql, user.id),
        listCoachMemories(sql, user.id),
      ]);
      return json({
        configured: isUniosConfigured(),
        preferences,
        memoryCount: memories.length,
      });
    }

    if (path === '/coach/preferences' && method === 'PATCH') {
      const body = await readJsonBody(request);
      if (!body) return badRequest('Invalid preferences payload.');
      const preferences = await upsertCoachPreferences(sql, user.id, {
        defaultSaveMemory:
          typeof body.defaultSaveMemory === 'boolean' ? body.defaultSaveMemory : undefined,
        memoryMode: body.memoryMode ? normalizeMemoryMode(body.memoryMode) : undefined,
        coachingTone: body.coachingTone ? normalizeTone(body.coachingTone) : undefined,
        readMoments: typeof body.readMoments === 'boolean' ? body.readMoments : undefined,
        readSameMoment:
          typeof body.readSameMoment === 'boolean' ? body.readSameMoment : undefined,
        walkthroughSeen:
          typeof body.walkthroughSeen === 'boolean' ? body.walkthroughSeen : undefined,
      });
      return json({ ok: true, preferences });
    }

    if (path === '/coach/memories' && method === 'GET') {
      const prefs = await getCoachPreferences(sql, user.id);
      const memories = await listCoachMemories(sql, user.id, prefs.memoryMode === 'infinity');
      return json({ memories });
    }

    if (path === '/coach/memories' && method === 'POST') {
      const body = await readJsonBody(request);
      if (!body) return badRequest('Invalid memory payload.');
      const content = cleanText(body.content, 240);
      if (!content) return badRequest('Write a short memory note first.');
      const prefs = await getCoachPreferences(sql, user.id);
      const memory = await addCoachMemory(
        sql,
        user.id,
        content,
        'manual',
        prefs.memoryMode === 'off' ? 'standard' : prefs.memoryMode
      );
      return json({ memory }, { status: 201 });
    }

    if (path === '/coach/memories' && method === 'DELETE') {
      await clearAllCoachMemories(sql, user.id);
      return json({ ok: true });
    }

    const coachMemDeleteMatch = path.match(/^\/coach\/memories\/([^/]+)$/);
    if (coachMemDeleteMatch && method === 'DELETE') {
      const memoryId = coachMemDeleteMatch[1];
      if (!isUuid(memoryId)) return badRequest('Invalid memory ID.');
      await deleteCoachMemory(sql, user.id, memoryId);
      return json({ ok: true });
    }

    if (path === '/coach/chat' && method === 'POST') {
      const body = await readJsonBody(request);
      if (!body) return badRequest('Invalid chat payload.');

      const messageText = cleanText(body.message, 2500);
      if (!messageText) return badRequest('Write a message for unios first.');

      // Safety escalation works even before checking API key or quota.
      if (detectSafetyEscalation(messageText)) {
        const encoder = new TextEncoder();
        const stream = new ReadableStream({
          start(controller) {
            controller.enqueue(
              encoder.encode(`data: ${JSON.stringify({ type: 'delta', text: SAFETY_RESPONSE })}\n\n`)
            );
            controller.enqueue(
              encoder.encode(`data: ${JSON.stringify({ type: 'done', savedMemory: null })}\n\n`)
            );
            controller.close();
          },
        });
        return new Response(stream, {
          status: 200,
          headers: {
            'content-type': 'text/event-stream; charset=utf-8',
            'cache-control': 'no-cache, no-transform',
            connection: 'keep-alive',
          },
        });
      }

      if (!isUniosConfigured()) {
        return json(
          {
            error: 'unios is not configured yet. Add GEMINI_API_KEY in your server environment.',
            code: 'COACH_UNCONFIGURED',
          },
          { status: 503 }
        );
      }

      const quota = await consumeDailyTurn(sql, user.id);
      if (!quota.allowed) {
        return json(
          {
            error: `You have reached today's quiet limit (${quota.limit} messages). Check back tomorrow.`,
            code: 'COACH_QUOTA_EXCEEDED',
          },
          { status: 429 }
        );
      }

      const prefs = await getCoachPreferences(sql, user.id);
      const effectiveMode =
        body.saveMemory === false
          ? 'off'
          : prefs.memoryMode === 'infinity'
          ? 'infinity'
          : 'standard';
      const saveMemory = effectiveMode !== 'off';
      const tone = body.tone ? normalizeTone(body.tone) : prefs.coachingTone;
      const readMoments =
        typeof body.readMoments === 'boolean' ? body.readMoments : prefs.readMoments;
      const readSameMoment =
        typeof body.readSameMoment === 'boolean' ? body.readSameMoment : prefs.readSameMoment;

      const rawHistory = Array.isArray(body.history) ? body.history : [];
      const history: CoachChatMessage[] = rawHistory
        .filter(
          (m): m is { role: 'user' | 'assistant'; content: string } =>
            Boolean(m) &&
            (m.role === 'user' || m.role === 'assistant') &&
            typeof m.content === 'string' &&
            m.content.trim().length > 0
        )
        .slice(-10)
        .map((m) => ({ role: m.role, content: m.content.slice(0, 1200) }));

      const [memories, roomContext] = await Promise.all([
        listCoachMemories(sql, user.id, effectiveMode === 'infinity'),
        loadOptionalRoomContext(sql, user.id, { readMoments, readSameMoment }),
      ]);

      const systemInstruction = buildUniosSystemInstruction({
        userName: user.displayName,
        tone,
        memories,
        compactedSummary: prefs.compactedSummary ?? null,
        roomContext,
      });
      const input = formatConversationInput(history, messageText);

      const encoder = new TextEncoder();
      const stream = new ReadableStream({
        async start(controller) {
          const send = (payload: Record<string, unknown>) => {
            controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
          };
          send({
            type: 'meta',
            dailyTurnsUsed: quota.used,
            dailyTurnsLimit: quota.limit,
          });
          try {
            for await (const chunk of streamUniosReply({ systemInstruction, input })) {
              send({ type: 'delta', text: chunk });
            }
            const savedMemory = saveMemory
              ? await extractAndSaveMemory(sql, user.id, messageText, memories, effectiveMode)
              : null;
            if (savedMemory && effectiveMode === 'infinity' && memories.length + 1 >= 25) {
              await maybeCompactInfinityMemories(
                sql,
                user.id,
                [savedMemory, ...memories],
                prefs.compactedSummary ?? null
              );
            }
            send({ type: 'done', savedMemory });
          } catch (err) {
            console.error('[unios-chat-stream]', err);
            send({
              type: 'error',
              error: 'unios lost the thread for a moment. Please try again.',
            });
          } finally {
            controller.close();
          }
        },
      });

      return new Response(stream, {
        status: 200,
        headers: {
          'content-type': 'text/event-stream; charset=utf-8',
          'cache-control': 'no-cache, no-transform',
          connection: 'keep-alive',
        },
      });
    }

    return notFound('API route not found.');
  } catch (err) {
    console.error('[between-api-error]', err);
    return json({ error: 'Something went wrong while reaching your space.' }, { status: 500 });
  }
}
