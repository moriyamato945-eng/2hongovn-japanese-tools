import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatTimestamp,
  parseSrt,
  parseTimestamp,
  parseVtt,
  shiftCues,
  stringifySrt,
  stringifyVtt,
  validateCues,
} from '../src/index.js';

const srt = `1
00:00:01,000 --> 00:00:03,500
今日は晴れです。

2
00:00:04,000 --> 00:00:06,250
公園を散歩しましょう。
`;

test('parses and stringifies SRT without losing cue text or timing', () => {
  const cues = parseSrt(srt);
  assert.equal(cues.length, 2);
  assert.deepEqual(cues[0], { id: '1', startMs: 1000, endMs: 3500, text: '今日は晴れです。' });
  assert.equal(stringifySrt(cues), srt);
});

test('parses WebVTT identifiers/settings and converts to SRT', () => {
  const cues = parseVtt(`WEBVTT

intro
00:01.000 --> 00:03.500 align:center
今日は晴れです。
`);
  assert.equal(cues[0].id, 'intro');
  assert.equal(cues[0].settings, 'align:center');
  assert.match(stringifySrt(cues), /00:00:01,000 --> 00:00:03,500/);
  assert.match(stringifyVtt(cues), /^WEBVTT/);
});

test('timestamp helpers reject malformed values', () => {
  assert.equal(parseTimestamp('01:02:03,004'), 3723004);
  assert.equal(formatTimestamp(3723004, 'vtt'), '01:02:03.004');
  assert.throws(() => parseTimestamp('00:99:00,000'), /Invalid SRT/);
  assert.throws(() => formatTimestamp(-1), /non-negative/);
});

test('validation reports overlap, empty text, order, and long duration', () => {
  const report = validateCues([
    { startMs: 0, endMs: 20000, text: '長い' },
    { startMs: 1000, endMs: 2000, text: '' },
    { startMs: 500, endMs: 900, text: '逆' },
  ]);
  assert.equal(report.valid, false);
  assert.ok(report.issues.some((issue) => issue.code === 'overlap'));
  assert.ok(report.issues.some((issue) => issue.code === 'empty-text'));
  assert.ok(report.issues.some((issue) => issue.code === 'out-of-order'));
  assert.ok(report.issues.some((issue) => issue.code === 'duration-too-long'));
});

test('shiftCues clamps negative results at zero', () => {
  assert.deepEqual(shiftCues([{ startMs: 100, endMs: 500, text: 'x' }], -200), [
    { startMs: 0, endMs: 300, text: 'x' },
  ]);
});

test('handles BOM, CRLF, missing ids, and multi-line cue text', () => {
  const cues = parseSrt('\uFEFF00:00:01,000 --> 00:00:02,000\r\n一行目\r\n二行目\r\n');
  assert.deepEqual(cues, [{ startMs: 1000, endMs: 2000, text: '一行目\n二行目' }]);
  assert.deepEqual(parseSrt(''), []);
  assert.deepEqual(parseVtt('WEBVTT\n'), []);
});

test('rejects malformed subtitle files and timestamps clearly', () => {
  assert.throws(() => parseSrt('1\nnot-a-timing\ntext'), /missing timing/);
  assert.throws(() => parseSrt('1\n00:00:01.000 --> 00:00:02.000\ntext'), /Invalid SRT timestamp/);
  assert.throws(() => parseVtt('00:01.000 --> 00:02.000\ntext'), /must start with WEBVTT/);
  assert.throws(() => parseVtt('WEBVTT\n\ncue\nbad --> timing\ntext'), /Invalid WebVTT timestamp/);
  assert.throws(() => parseTimestamp('00:00:60,000'), /Invalid SRT/);
  assert.throws(() => parseTimestamp('00:00:01,000', 'ass'), /Unsupported/);
  assert.throws(() => parseSrt(null), /must be a string/);
});

test('skips WebVTT NOTE/STYLE/REGION blocks and keeps settings', () => {
  const cues = parseVtt('WEBVTT\n\nNOTE comment\nmore\n\nSTYLE\n::cue { color: lime }\n\nREGION\nid:fred\n\n00:01.000 --> 00:02.000 line:90%\n本文\n');
  assert.equal(cues.length, 1);
  assert.equal(cues[0].settings, 'line:90%');
  assert.match(stringifyVtt(cues), /line:90%/);
});

test('validation flags negative, zero-duration, gap, and invalid cues', () => {
  const report = validateCues([
    { startMs: -100, endMs: 0, text: 'x' },
    { startMs: 1000, endMs: 1000, text: 'y' },
    { startMs: 'bad', endMs: 2000, text: 'z' },
    { startMs: 10000, endMs: 11000, text: 'w' },
  ], { maxGapMs: 5000 });
  const codes = report.issues.map((i) => i.code);
  assert.ok(codes.includes('negative-time'));
  assert.ok(codes.includes('non-positive-duration'));
  assert.ok(codes.includes('invalid-cue'));
  assert.ok(codes.includes('gap-too-long'));
  assert.equal(validateCues([], {}).valid, true);
  assert.throws(() => validateCues('nope'), /must be an array/);
  assert.throws(() => shiftCues([], Number.NaN), /finite/);
});
