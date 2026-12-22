import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildUniosSystemInstruction,
  detectSafetyEscalation,
  formatConversationInput,
  normalizeMemoryMode,
  normalizeTone,
  SAFETY_RESPONSE,
  UNIOS_DAILY_LIMIT,
} from '../server/lib/unios.ts';

test('UNIOS_DAILY_LIMIT defaults to 100 messages/day', () => {
  assert.equal(UNIOS_DAILY_LIMIT, 100);
});

test('normalizeTone validates allowed coaching tones', () => {
  assert.equal(normalizeTone('warm'), 'warm');
  assert.equal(normalizeTone('balanced'), 'balanced');
  assert.equal(normalizeTone('direct'), 'direct');
  assert.equal(normalizeTone('aggressive'), 'balanced');
  assert.equal(normalizeTone(null), 'balanced');
});

test('detectSafetyEscalation flags crisis/abuse phrases and ignores normal conflicts', () => {
  assert.equal(detectSafetyEscalation('We argued about dishes tonight'), false);
  assert.equal(detectSafetyEscalation('I feel hurt when they reply late'), false);
  assert.equal(detectSafetyEscalation('I want to kill myself'), true);
  assert.equal(detectSafetyEscalation('Sometimes he hits me when angry'), true);
  assert.ok(SAFETY_RESPONSE.includes('988'));
  assert.ok(SAFETY_RESPONSE.includes('findahelpline.com'));
});

test('buildUniosSystemInstruction isolates per-user memories and optional room context', () => {
  const withoutContext = buildUniosSystemInstruction({
    userName: 'Alex',
    tone: 'warm',
    memories: [],
    roomContext: '',
  });
  assert.ok(withoutContext.includes('Alex'));
  assert.ok(withoutContext.includes('warm, gentle'));
  assert.equal(withoutContext.includes('Personal memory notes'), false);
  assert.equal(withoutContext.includes('Recent shared Moments'), false);

  const withContext = buildUniosSystemInstruction({
    userName: 'Sam',
    tone: 'direct',
    memories: [
      {
        id: 'm1',
        content: 'Prefers calm voice notes over long texts',
        sourceTag: 'auto',
        createdAt: '2026-12-22T00:00:00.000Z',
      },
    ],
    roomContext: 'Recent shared Moments (user opted in):\n- Alex (note): Thinking of you',
  });
  assert.ok(withContext.includes('clear, honest'));
  assert.ok(withContext.includes('Prefers calm voice notes over long texts'));
  assert.ok(withContext.includes('Recent shared Moments'));
});

test('formatConversationInput keeps latest 10 turns and appends latest prompt', () => {
  const many = Array.from({ length: 14 }, (_, i) => ({
    role: (i % 2 === 0 ? 'user' : 'assistant') as 'user' | 'assistant',
    content: `msg-${i}`,
  }));
  const formatted = formatConversationInput(many, 'final question');
  assert.equal(formatted.includes('msg-0'), false);
  assert.equal(formatted.includes('msg-3'), false);
  assert.ok(formatted.includes('msg-4'));
  assert.ok(formatted.includes('msg-13'));
  assert.ok(formatted.endsWith('User: final question'));
});

test('normalizeMemoryMode supports off, standard, and infinity', () => {
  assert.equal(normalizeMemoryMode('off'), 'off');
  assert.equal(normalizeMemoryMode('standard'), 'standard');
  assert.equal(normalizeMemoryMode('infinity'), 'infinity');
  assert.equal(normalizeMemoryMode('forever'), 'standard');
});

test('buildUniosSystemInstruction includes compacted summary for infinity mode', () => {
  const prompt = buildUniosSystemInstruction({
    userName: 'Alex',
    tone: 'balanced',
    memories: [],
    compactedSummary: 'Couple lives in two cities; Sunday nights are hard.',
    roomContext: '',
  });
  assert.ok(prompt.includes('Compacted long-term memory summary'));
  assert.ok(prompt.includes('Sunday nights are hard.'));
});
