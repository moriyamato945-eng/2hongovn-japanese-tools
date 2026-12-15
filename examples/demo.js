import {
  analyzeJapaneseSentence,
  annotateFurigana,
  conjugateVerb,
  furiganaToHtml,
  segmentPhrases,
} from '../src/index.js';

const sentence = '今日は晴れているので、公園を散歩しましょう。';
console.log(segmentPhrases(sentence));
console.log(analyzeJapaneseSentence(sentence));
console.log(furiganaToHtml(annotateFurigana('日本語を勉強する', {
  日本語: 'にほんご',
  勉強: 'べんきょう',
})));
console.log(conjugateVerb('食べる', 'ichidan'));
