import assert from 'node:assert/strict';
import test from 'node:test';
import { conjugateVerb } from '../src/index.js';

test('conjugates godan verbs including the 行く exception', () => {
  assert.equal(conjugateVerb('書く').masu, '書きます');
  assert.equal(conjugateVerb('書く').te, '書いて');
  assert.equal(conjugateVerb('飲む').nai, '飲まない');
  assert.equal(conjugateVerb('行く').te, '行って');
  assert.equal(conjugateVerb('行く').ta, '行った');
});

test('conjugates ichidan verbs when type is explicit', () => {
  const forms = conjugateVerb('食べる', 'ichidan');
  assert.equal(forms.masu, '食べます');
  assert.equal(forms.te, '食べて');
  assert.equal(forms.nai, '食べない');
  assert.equal(forms.potential, '食べられる');
  assert.equal(forms.conditionalBa, '食べれば');
});

test('conjugates suru and kuru', () => {
  assert.equal(conjugateVerb('勉強する').masu, '勉強します');
  assert.equal(conjugateVerb('勉強する').potential, '勉強できる');
  assert.equal(conjugateVerb('来る').masu, '来ます');
  assert.equal(conjugateVerb('来る').nai, '来ない');
  assert.equal(conjugateVerb('くる').imperative, 'こい');
});

test('rejects unsupported verb shapes', () => {
  assert.throws(() => conjugateVerb('食べる', 'suru'), /end in する/);
  assert.throws(() => conjugateVerb('abc'), /Unsupported godan/);
});

test('handles ある irregular negative and every godan row', () => {
  assert.equal(conjugateVerb('ある').nai, 'ない');
  assert.equal(conjugateVerb('ある').nakatta, 'なかった');
  assert.equal(conjugateVerb('ある').masu, 'あります');
  const rows = { '買う': '買って', '泳ぐ': '泳いで', '話す': '話して', '立つ': '立って', '死ぬ': '死んで', '遊ぶ': '遊んで', '帰る': '帰って' };
  for (const [verb, te] of Object.entries(rows)) {
    assert.equal(conjugateVerb(verb, 'godan').te, te, verb);
  }
  // Ambiguous -ru: explicit type decides the class.
  assert.equal(conjugateVerb('帰る', 'godan').nai, '帰らない');
  assert.equal(conjugateVerb('見る', 'ichidan').nai, '見ない');
});

test('rejects empty, wrong-class, and unknown-type verbs', () => {
  assert.throws(() => conjugateVerb(''), /non-empty/);
  assert.throws(() => conjugateVerb(null), /non-empty/);
  assert.throws(() => conjugateVerb('書く', 'ichidan'), /end in る/);
  assert.throws(() => conjugateVerb('書く', 'adjective'), /type must be/);
  assert.equal(conjugateVerb('  書く  ').dictionary, '書く');
});
