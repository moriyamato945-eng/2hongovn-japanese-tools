import assert from 'node:assert/strict';
import test from 'node:test';
import {
  analyzeJapaneseSentence,
  annotateFurigana,
  furiganaToHtml,
  parseFuriganaNotation,
  segmentPhrases,
} from '../src/index.js';

test('analyzes scripts, clauses, and particles', () => {
  const result = analyzeJapaneseSentence('私は毎日、日本語を勉強します。');
  assert.equal(result.scripts.kanji, 8);
  assert.ok(result.scripts.hiragana > 0);
  assert.deepEqual(result.clauses, ['私は毎日、', '日本語を勉強します。']);
  assert.ok(result.particles.some((item) => item.particle === 'は'));
  assert.ok(result.particles.some((item) => item.particle === 'を'));
});

test('phrase segmentation preserves characters and breaks at punctuation/particles', () => {
  const text = '今日は晴れているので、公園を散歩しましょう。';
  const phrases = segmentPhrases(text);
  assert.equal(phrases.join(''), text);
  assert.ok(phrases.length >= 3);
  assert.ok(phrases.some((phrase) => phrase.endsWith('ので、') || phrase.endsWith('ので')));
});

test('furigana notation parses ruby segments and escapes HTML', () => {
  const segments = parseFuriganaNotation('日本語[にほんご]を<勉強>[べんきょう]する');
  assert.deepEqual(segments[0], { base: '日本語', reading: 'にほんご' });
  assert.match(furiganaToHtml(segments), /<ruby>日本語<rt>にほんご<\/rt><\/ruby>/);
  assert.match(furiganaToHtml(segments), /&lt;勉強&gt;/);
});

test('dictionary annotation prefers the longest surface form', () => {
  const segments = annotateFurigana('日本語学校', { 日本: 'にほん', 日本語: 'にほんご', 学校: 'がっこう' });
  assert.deepEqual(segments, [
    { base: '日本語', reading: 'にほんご' },
    { base: '学校', reading: 'がっこう' },
  ]);
});

test('handles empty, mixed-script, and long-vowel/iteration-mark text', () => {
  const empty = analyzeJapaneseSentence('');
  assert.equal(empty.characterCount, 0);
  assert.deepEqual(empty.clauses, []);
  assert.deepEqual(segmentPhrases(''), []);
  const mixed = analyzeJapaneseSentence('カタカナとひらがな、漢字ABC123！');
  assert.ok(mixed.scripts.katakana > 0 && mixed.scripts.hiragana > 0);
  assert.ok(mixed.scripts.latin === 3 && mixed.scripts.digit === 3);
  assert.throws(() => analyzeJapaneseSentence(42), /must be a string/);
  assert.throws(() => segmentPhrases('本文', { maxLength: 2 }), /at least 4/);
});

test('segmentation respects maxLength and custom breakAfter terms', () => {
  const long = segmentPhrases('あいうえおかきくけこさしすせそ', { maxLength: 5 });
  assert.ok(long.every((p) => [...p].length <= 5));
  assert.equal(long.join(''), 'あいうえおかきくけこさしすせそ');
  const custom = segmentPhrases('東京スカイツリーへ行きます', { breakAfter: ['東京スカイツリー'] });
  assert.equal(custom[0], '東京スカイツリー');
});

test('furigana handles unclosed brackets, empty readings, and HTML injection', () => {
  assert.deepEqual(parseFuriganaNotation('日本語[にほんご'), [
    { base: '日本語[にほんご', reading: null },
  ]);
  assert.deepEqual(annotateFurigana('日本語', {}), [{ base: '日本語', reading: null }]);
  assert.throws(() => annotateFurigana('日本語', []), /must be an object/);
  assert.equal(
    furiganaToHtml([{ base: '<script>', reading: '"><img' }]),
    '<ruby>&lt;script&gt;<rt>&quot;&gt;&lt;img</rt></ruby>',
  );
  assert.throws(() => furiganaToHtml('x'), /must be an array/);
});
