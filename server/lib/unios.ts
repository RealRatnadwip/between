import { GoogleGenAI } from '@google/genai';
import type { NeonQueryFunction } from '@neondatabase/serverless';

export const UNIOS_PRIMARY_MODEL = 'gemini-3.5-flash-lite';
export const UNIOS_FALLBACK_MODEL = 'gemini-3.1-flash-lite';
export const UNIOS_MEMORY_MODEL = 'gemini-3.1-flash-lite';
export const UNIOS_DAILY_LIMIT = 100;
export const UNIOS_MAX_MEMORIES = 40;

export type CoachingTone = 'warm' | 'balanced' | 'direct';
export type MemoryMode = 'off' | 'standard' | 'infinity';

export interface CoachPreferences {
  defaultSaveMemory: boolean;
  memoryMode: MemoryMode;
  coachingTone: CoachingTone;
  readMoments: boolean;
  readSameMoment: boolean;
  walkthroughSeen: boolean;
  dailyTurnsUsed: number;
  dailyTurnsLimit: number;
  compactedSummary?: string | null;
}

export interface CoachMemoryItem {
  id: string;
  content: string;
  sourceTag: string;
  createdAt: string;
}

export interface CoachChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export const DEFAULT_COACH_PREFERENCES: CoachPreferences = {
  defaultSaveMemory: true,
  memoryMode: 'standard',
  coachingTone: 'balanced',
  readMoments: false,
  readSameMoment: false,
  walkthroughSeen: false,
  dailyTurnsUsed: 0,
  dailyTurnsLimit: UNIOS_DAILY_LIMIT,
  compactedSummary: null,
};

export function isUniosConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY?.trim());
}

function getClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured.');
  }
  return new GoogleGenAI({ apiKey, httpOptions: { timeout: 25_000 } });
}

const CRISIS_PATTERN =
  /\b(kill myself|suicide|suicidal|end my life|hurt myself|self[- ]harm|he hits me|she hits me|they hit me|physically abusive|domestic violence|afraid for my safety)\b/i;

export function detectSafetyEscalation(text: string): boolean {
  return CRISIS_PATTERN.test(text);
}

export const SAFETY_RESPONSE = [
  'It sounds like you may be going through something really painful or unsafe right now, and you do not have to carry that alone.',
  '',
  'I am unios, an AI reflection companion — not a crisis service or therapist. If you are in immediate danger, please reach out to local emergency services right away.',
  '',
  '**Free, confidential support:**',
  '- **US & Canada:** Call or text **988** (Suicide & Crisis Lifeline) or **1-800-799-7233** (Domestic Violence Hotline)',
  '- **India:** **iCall** `9152987821` or **Kiran** `1800-599-0019`',
  '- **UK:** **Samaritans** `116 123` or **Refuge** `0808 2000 247`',
  '- **International:** [findahelpline.com](https://findahelpline.com)',
  '',
  'If you can, consider letting a trusted friend or family member know what is happening tonight.',
].join('\n');

export function normalizeTone(value: unknown): CoachingTone {
  if (value === 'warm' || value === 'balanced' || value === 'direct') return value;
  return 'balanced';
}

export function normalizeMemoryMode(value: unknown): MemoryMode {
  if (value === 'off' || value === 'standard' || value === 'infinity') return value;
  return 'standard';
}

export async function getCoachPreferences(
  sql: NeonQueryFunction<false, false>,
  userId: string
): Promise<CoachPreferences> {
  const rows = await sql`
    SELECT default_save_memory, memory_mode, compacted_summary, coaching_tone,
           read_moments, read_same_moment, walkthrough_seen, daily_turns_count, daily_turns_date
    FROM coach_preferences
    WHERE user_id = ${userId}
    LIMIT 1
  `;
  if (rows.length === 0) return { ...DEFAULT_COACH_PREFERENCES };

  const row = rows[0];
  const today = new Date().toISOString().slice(0, 10);
  const rowDate = row.daily_turns_date ? String(row.daily_turns_date).slice(0, 10) : '';
  const dailyTurnsUsed = rowDate === today ? Number(row.daily_turns_count || 0) : 0;

  return {
    defaultSaveMemory: Boolean(row.default_save_memory),
    memoryMode: normalizeMemoryMode(row.memory_mode),
    compactedSummary: row.compacted_summary ? String(row.compacted_summary) : null,
    coachingTone: normalizeTone(row.coaching_tone),
    readMoments: Boolean(row.read_moments),
    readSameMoment: Boolean(row.read_same_moment),
    walkthroughSeen: Boolean(row.walkthrough_seen),
    dailyTurnsUsed,
    dailyTurnsLimit: UNIOS_DAILY_LIMIT,
  };
}

export async function upsertCoachPreferences(
  sql: NeonQueryFunction<false, false>,
  userId: string,
  updates: Partial<{
    defaultSaveMemory: boolean;
    memoryMode: MemoryMode;
    coachingTone: CoachingTone;
    readMoments: boolean;
    readSameMoment: boolean;
    walkthroughSeen: boolean;
  }>
): Promise<CoachPreferences> {
  const current = await getCoachPreferences(sql, userId);
  const nextMemoryMode = updates.memoryMode
    ? normalizeMemoryMode(updates.memoryMode)
    : typeof updates.defaultSaveMemory === 'boolean'
    ? updates.defaultSaveMemory
      ? current.memoryMode === 'off'
        ? 'standard'
        : current.memoryMode
      : 'off'
    : current.memoryMode;
  const next = {
    defaultSaveMemory:
      typeof updates.defaultSaveMemory === 'boolean'
        ? updates.defaultSaveMemory
        : nextMemoryMode !== 'off',
    memoryMode: nextMemoryMode,
    coachingTone: updates.coachingTone ? normalizeTone(updates.coachingTone) : current.coachingTone,
    readMoments:
      typeof updates.readMoments === 'boolean' ? updates.readMoments : current.readMoments,
    readSameMoment:
      typeof updates.readSameMoment === 'boolean'
        ? updates.readSameMoment
        : current.readSameMoment,
    walkthroughSeen:
      typeof updates.walkthroughSeen === 'boolean'
        ? updates.walkthroughSeen
        : current.walkthroughSeen,
  };

  await sql`
    INSERT INTO coach_preferences (
      user_id, default_save_memory, memory_mode, coaching_tone, read_moments, read_same_moment,
      walkthrough_seen, updated_at
    )
    VALUES (
      ${userId}, ${next.defaultSaveMemory}, ${next.memoryMode}, ${next.coachingTone},
      ${next.readMoments}, ${next.readSameMoment}, ${next.walkthroughSeen}, NOW()
    )
    ON CONFLICT (user_id) DO UPDATE SET
      default_save_memory = EXCLUDED.default_save_memory,
      memory_mode = EXCLUDED.memory_mode,
      coaching_tone = EXCLUDED.coaching_tone,
      read_moments = EXCLUDED.read_moments,
      read_same_moment = EXCLUDED.read_same_moment,
      walkthrough_seen = EXCLUDED.walkthrough_seen,
      updated_at = NOW()
  `;

  return getCoachPreferences(sql, userId);
}

/**
 * Atomically increments the user's daily turn counter in Neon.
 * Returns { allowed, used, limit }.
 */
export async function consumeDailyTurn(
  sql: NeonQueryFunction<false, false>,
  userId: string
): Promise<{ allowed: boolean; used: number; limit: number }> {
  const rows = await sql`
    INSERT INTO coach_preferences (user_id, daily_turns_count, daily_turns_date, updated_at)
    VALUES (${userId}, 1, CURRENT_DATE, NOW())
    ON CONFLICT (user_id) DO UPDATE SET
      daily_turns_count = CASE
        WHEN coach_preferences.daily_turns_date = CURRENT_DATE
          THEN coach_preferences.daily_turns_count + 1
        ELSE 1
      END,
      daily_turns_date = CURRENT_DATE,
      updated_at = NOW()
    WHERE coach_preferences.daily_turns_date < CURRENT_DATE
       OR coach_preferences.daily_turns_count < ${UNIOS_DAILY_LIMIT}
    RETURNING daily_turns_count
  `;

  if (rows.length === 0) {
    return { allowed: false, used: UNIOS_DAILY_LIMIT, limit: UNIOS_DAILY_LIMIT };
  }
  return {
    allowed: true,
    used: Number(rows[0].daily_turns_count || 1),
    limit: UNIOS_DAILY_LIMIT,
  };
}

export async function listCoachMemories(
  sql: NeonQueryFunction<false, false>,
  userId: string,
  infinity = false
): Promise<CoachMemoryItem[]> {
  const rows = infinity
    ? await sql`
        SELECT id, content, source_tag, created_at
        FROM coach_memories
        WHERE user_id = ${userId}
        ORDER BY created_at DESC
      `
    : await sql`
        SELECT id, content, source_tag, created_at
        FROM coach_memories
        WHERE user_id = ${userId}
        ORDER BY created_at DESC
        LIMIT ${UNIOS_MAX_MEMORIES}
      `;
  return rows.map((r) => ({
    id: String(r.id),
    content: String(r.content),
    sourceTag: String(r.source_tag || 'chat'),
    createdAt: new Date(String(r.created_at)).toISOString(),
  }));
}

export async function addCoachMemory(
  sql: NeonQueryFunction<false, false>,
  userId: string,
  content: string,
  sourceTag = 'manual',
  memoryMode: MemoryMode = 'standard'
): Promise<CoachMemoryItem | null> {
  const cleaned = content.replace(/\s+/g, ' ').trim().slice(0, 240);
  if (!cleaned) return null;

  const inserted = await sql`
    INSERT INTO coach_memories (user_id, content, source_tag)
    VALUES (${userId}, ${cleaned}, ${sourceTag.slice(0, 24)})
    RETURNING id, content, source_tag, created_at
  `;

  // In standard mode keep latest 40; in "infinity" mode keep ALL notes forever.
  if (memoryMode !== 'infinity') {
    await sql`
      DELETE FROM coach_memories
      WHERE user_id = ${userId}
        AND id NOT IN (
          SELECT id FROM coach_memories
          WHERE user_id = ${userId}
          ORDER BY created_at DESC
          LIMIT ${UNIOS_MAX_MEMORIES}
        )
    `;
  }

  const r = inserted[0];
  return {
    id: String(r.id),
    content: String(r.content),
    sourceTag: String(r.source_tag || sourceTag),
    createdAt: new Date(String(r.created_at)).toISOString(),
  };
}

/**
 * Compacts older notes in "till infinity" mode into a concise running summary
 * stored on `coach_preferences.compacted_summary` so nothing is ever lost and
 * Gemini prompts stay fast and inexpensive.
 */
export async function maybeCompactInfinityMemories(
  sql: NeonQueryFunction<false, false>,
  userId: string,
  allMemories: CoachMemoryItem[],
  existingSummary: string | null
): Promise<string | null> {
  if (!isUniosConfigured() || allMemories.length <= 24) return existingSummary;
  const older = allMemories.slice(20);
  try {
    const ai = getClient();
    const interaction = await ai.interactions.create({
      model: UNIOS_MEMORY_MODEL,
      store: false,
      system_instruction:
        'Merge the prior summary and older personal relationship notes into ONE compact, durable paragraph (max 140 words). Keep all important facts, preferences, dates, and patterns. No filler.',
      input: `Prior summary:\n${existingSummary || '(none)'}\n\nOlder notes:\n${older
        .map((m) => `- ${m.content}`)
        .join('\n')}`,
    });
    const nextSummary = (interaction.output_text || '').trim().slice(0, 1200);
    if (!nextSummary) return existingSummary;
    await sql`
      UPDATE coach_preferences
      SET compacted_summary = ${nextSummary}, updated_at = NOW()
      WHERE user_id = ${userId}
    `;
    return nextSummary;
  } catch (err) {
    console.warn('[unios-compact]', err instanceof Error ? err.message : err);
    return existingSummary;
  }
}

export async function deleteCoachMemory(
  sql: NeonQueryFunction<false, false>,
  userId: string,
  memoryId: string
): Promise<boolean> {
  const rows = await sql`
    DELETE FROM coach_memories
    WHERE id = ${memoryId} AND user_id = ${userId}
    RETURNING id
  `;
  return rows.length > 0;
}

export async function clearAllCoachMemories(
  sql: NeonQueryFunction<false, false>,
  userId: string
): Promise<void> {
  await sql`DELETE FROM coach_memories WHERE user_id = ${userId}`;
}

/**
 * Loads ONLY explicitly opted-in room context.
 * Strictly NEVER reads unrevealed Same Moment replies or locked Capsules.
 */
export async function loadOptionalRoomContext(
  sql: NeonQueryFunction<false, false>,
  userId: string,
  options: { readMoments: boolean; readSameMoment: boolean }
): Promise<string> {
  if (!options.readMoments && !options.readSameMoment) return '';

  const spaceRows = await sql`
    SELECT space_id FROM space_members WHERE user_id = ${userId} LIMIT 1
  `;
  if (spaceRows.length === 0) return '';
  const spaceId = String(spaceRows[0].space_id);

  const sections: string[] = [];

  if (options.readMoments) {
    const moments = await sql`
      SELECT u.display_name, m.kind, m.body, m.song_title, m.mood_label, m.created_at
      FROM moments m
      INNER JOIN users u ON u.id = m.author_id
      WHERE m.space_id = ${spaceId}
      ORDER BY m.created_at DESC
      LIMIT 6
    `;
    if (moments.length > 0) {
      const lines = moments.map((m) => {
        const who = String(m.display_name);
        const body = String(m.body || '').slice(0, 180);
        const extra = m.song_title ? ` [song: ${String(m.song_title)}]` : '';
        return `- ${who} (${String(m.kind)}${extra}): ${body}`;
      });
      sections.push(`Recent shared Moments (user opted in):\n${lines.join('\n')}`);
    }
  }

  if (options.readSameMoment) {
    // STRICTLY status = 'revealed' only — never unrevealed partner replies.
    const sessions = await sql`
      SELECT id, prompt_text
      FROM same_moment_sessions
      WHERE space_id = ${spaceId} AND status = 'revealed'
      ORDER BY revealed_at DESC NULLS LAST, created_at DESC
      LIMIT 3
    `;
    if (sessions.length > 0) {
      const pairLines: string[] = [];
      for (const s of sessions) {
        const responses = await sql`
          SELECT u.display_name, r.body
          FROM same_moment_responses r
          INNER JOIN users u ON u.id = r.author_id
          WHERE r.session_id = ${String(s.id)}
          ORDER BY r.created_at ASC
        `;
        const formatted = responses
          .map((r) => `${String(r.display_name)}: "${String(r.body).slice(0, 180)}"`)
          .join(' | ');
        pairLines.push(`- Prompt: "${String(s.prompt_text)}" -> ${formatted}`);
      }
      sections.push(`Revealed Same Moment pairs (user opted in):\n${pairLines.join('\n')}`);
    }
  }

  return sections.join('\n\n');
}

function toneInstruction(tone: CoachingTone): string {
  if (tone === 'warm') {
    return 'Tone: warm, gentle, reassuring, emotionally attuned. Validate feelings softly before offering a practical next step.';
  }
  if (tone === 'direct') {
    return 'Tone: clear, honest, grounded, concise. Skip fluff; name blind spots kindly and give straightforward options.';
  }
  return 'Tone: calm, balanced, thoughtful, non-judgmental — like a wise friend writing a quiet letter.';
}

export function buildUniosSystemInstruction(options: {
  userName: string;
  tone: CoachingTone;
  memories: CoachMemoryItem[];
  compactedSummary?: string | null;
  roomContext: string;
}): string {
  const summaryBlock = options.compactedSummary
    ? `\nCompacted long-term memory summary (private to this user):\n${options.compactedSummary}\n`
    : '';
  const memoryBlock =
    options.memories.length > 0
      ? `\nRecent personal memory notes this user chose to save (private to them only):\n${options.memories
          .slice(0, 24)
          .map((m) => `- ${m.content}`)
          .join('\n')}\n`
      : '';

  const contextBlock = options.roomContext ? `\n${options.roomContext}\n` : '';

  return [
    `You are unios — a private, calm relationship coach living inside BETWEEN for ${options.userName} alone.`,
    'Your conversations are strictly private to this one user and never shared with their partner.',
    toneInstruction(options.tone),
    '',
    'How to respond:',
    '- Speak naturally like a thoughtful human friend — NEVER copy rubric headings like "### 2. One clear, practical next step" or "### 3. A short draft phrasing".',
    '- Help the user understand both perspectives fairly without blindly taking sides or villainizing their partner.',
    '- Gently weave in: what might be going on, one practical next step, and (when useful) a short quote they can adapt and send.',
    '- Format cleanly with short paragraphs and at most a quoted line (`> ...`) for a suggested message — avoid markdown `#` headings.',
    '- Draw lightly on Gottman repair attempts, NVC ("I" statements), and healthy boundaries without sounding clinical or robotic.',
    '- Keep replies focused, readable, and concise (usually 90–190 words).',
    '- Never pretend to be a licensed therapist, doctor, or lawyer. Never encourage manipulation, guilt-tripping, surveillance, or silent treatments.',
    summaryBlock,
    memoryBlock,
    contextBlock,
  ]
    .filter(Boolean)
    .join('\n');
}

export function formatConversationInput(messages: CoachChatMessage[], latestText: string): string {
  const history = messages.slice(-10);
  if (history.length === 0) return latestText;
  const transcript = history
    .map((m) => `${m.role === 'user' ? 'User' : 'unios'}: ${m.content.slice(0, 1200)}`)
    .join('\n\n');
  return `Earlier in this local session:\n${transcript}\n\nUser: ${latestText}`;
}

export async function* streamUniosReply(options: {
  systemInstruction: string;
  input: string;
}): AsyncGenerator<string> {
  const ai = getClient();
  const modelsToTry = [UNIOS_PRIMARY_MODEL, UNIOS_FALLBACK_MODEL];

  for (let i = 0; i < modelsToTry.length; i += 1) {
    const model = modelsToTry[i];
    let emittedAny = false;
    try {
      const stream = await ai.interactions.create({
        model,
        system_instruction: options.systemInstruction,
        input: options.input,
        store: false,
        stream: true,
      });

      for await (const event of stream) {
        if (event.event_type === 'step.delta' && event.delta?.type === 'text' && event.delta.text) {
          emittedAny = true;
          yield event.delta.text;
        }
      }
      return;
    } catch (err) {
      // Only fall back to the lighter Gemini model if no tokens were streamed yet.
      if (emittedAny || i === modelsToTry.length - 1) {
        throw err;
      }
      console.warn(
        `[unios-stream-fallback] ${model} failed before output, retrying with ${modelsToTry[i + 1]}`,
        err instanceof Error ? err.message : err
      );
    }
  }
}

/**
 * Extracts at most 1 concise, non-verbatim personal insight to save to `coach_memories`
 * ONLY when the user has "Allow save memory" enabled.
 */
export async function extractAndSaveMemory(
  sql: NeonQueryFunction<false, false>,
  userId: string,
  userMessage: string,
  existingMemories: CoachMemoryItem[],
  memoryMode: MemoryMode = 'standard'
): Promise<CoachMemoryItem | null> {
  if (memoryMode === 'off' || !isUniosConfigured() || userMessage.trim().length < 24) return null;

  try {
    const ai = getClient();
    const existingList =
      existingMemories.slice(0, 20).map((m) => `- ${m.content}`).join('\n') || '(none)';
    const interaction = await ai.interactions.create({
      model: UNIOS_MEMORY_MODEL,
      store: false,
      system_instruction: [
        'Extract AT MOST ONE short, durable, non-verbatim personal fact/preference about the user that will help coach them better in future relationship reflections.',
        'Good examples: "Feels drained after late-night text arguments", "Values reassuring check-ins during busy weeks", "In a long-distance relationship across time zones".',
        'Skip greetings, generic questions, verbatim quotes, sensitive credentials, or duplicates of existing memories.',
        'If nothing new and durable is worth saving, reply with EXACTLY: NONE',
        'Otherwise reply with ONLY the single sentence (max 14 words, no bullets, no quotes).',
      ].join('\n'),
      input: `Existing memories:\n${existingList}\n\nNew user message:\n${userMessage.slice(0, 600)}`,
    });

    const raw = (interaction.output_text || '').trim();
    if (!raw || raw.toUpperCase() === 'NONE' || raw.length > 200) return null;
    const normalized = raw.replace(/^[-*•"'\s]+|["'\s]+$/g, '');
    if (!normalized || normalized.toUpperCase() === 'NONE') return null;

    // Avoid saving near-duplicates.
    const lower = normalized.toLowerCase();
    if (existingMemories.some((m) => m.content.toLowerCase() === lower)) return null;

    return await addCoachMemory(sql, userId, normalized, 'auto', memoryMode);
  } catch (err) {
    console.warn('[unios-memory-extract]', err instanceof Error ? err.message : err);
    return null;
  }
}
