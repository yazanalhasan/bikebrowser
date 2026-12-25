// Card #402: the clip plan for local-name pronunciation (docs/audio/local-name-audio.md).
import test from 'node:test';
import assert from 'node:assert/strict';

import { planClips, audioKeyFor, SPEEDS } from '../scripts/audio/local-name-clips.mjs';

const record = (id, language, localName) => ({ id, language, localName, nativeCheck: 'done' });

test('each record gets a normal and a slower clip under one audioKey', () => {
  const clips = planClips([record('turkish-cay', 'tr', 'çay')]);
  assert.deepEqual(clips.map((c) => c.speed), ['normal', 'slow']);
  assert.ok(SPEEDS.slow < SPEEDS.normal);
  for (const c of clips) assert.equal(c.audioKey, audioKeyFor('turkish-cay'));
  assert.notEqual(clips[0].file, clips[1].file);
});

test('a generated clip is pending even when its record was checked', () => {
  const clips = planClips([record('a', 'sw', 'Lamu'), record('b', 'und', 'Jingmai')]);
  for (const c of clips) assert.equal(c.nativeCheck, 'pending');
});

test('a language with no engine is blocked, not voiced by another language', () => {
  for (const language of ['und', 'en', 'zh-cmn']) {
    const [clip] = planClips([record('x', language, 'x')]);
    assert.equal(clip.status, 'blocked', language);
    assert.equal(clip.model, null, language);
  }
});

test('Arabic and Persian names need their own script', () => {
  const [latin] = planClips([record('x', 'ar-acx', 'falaj')]);
  assert.equal(latin.status, 'blocked');
  const [arabic] = planClips([record('y', 'ar-arb', 'سمر')]);
  assert.equal(arabic.status, 'ready');
  assert.equal(arabic.model, 'facebook/mms-tts-ara');
});
