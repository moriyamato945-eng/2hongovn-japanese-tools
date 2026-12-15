# 2hongovn Japanese Tools

Dependency-free JavaScript utilities for Japanese-language learning and subtitle workflows.

[Tiếng Việt](README.vi.md)

## Features

- Parse and write SRT and WebVTT subtitles.
- Validate cue order, overlaps, empty text, durations, and gaps.
- Shift subtitle timing.
- Analyze Japanese script composition, clauses, and common particles.
- Segment sentences into display phrases for subtitle presentation.
- Parse and render furigana notation, or annotate text from a caller-supplied reading dictionary.
- Conjugate godan, ichidan, suru, and kuru verbs.
- Command-line interface for validation, conversion, sentence analysis, and conjugation.

The phrase segmenter and sentence analyzer are transparent rule-based helpers. They are not a replacement for a full morphological analyzer, and the project does not claim linguistic completeness.

## Requirements

Node.js 20 or newer. There are no runtime dependencies.

## Library usage

```js
import {
  analyzeJapaneseSentence,
  conjugateVerb,
  parseSrt,
  segmentPhrases,
  validateCues,
} from '2hongovn-japanese-tools';

const cues = parseSrt(`1
00:00:01,000 --> 00:00:03,500
今日は晴れです。
`);

console.log(validateCues(cues));
console.log(segmentPhrases('今日は晴れているので、公園を散歩しましょう。'));
console.log(analyzeJapaneseSentence('私は毎日、日本語を勉強します。'));
console.log(conjugateVerb('食べる', 'ichidan'));
```

Ambiguous verbs ending in `る` need an explicit type (`godan` or `ichidan`) because spelling alone does not always identify the class.

## CLI usage

```bash
node bin/japanese-tools.js validate examples/sample.srt
node bin/japanese-tools.js convert examples/sample.srt vtt
node bin/japanese-tools.js analyze '私は毎日、日本語を勉強します。'
node bin/japanese-tools.js conjugate 食べる ichidan
```

## Development

```bash
npm test
npm run check
```

## Data and privacy

All examples in this repository are short synthetic sentences created for this project. The library runs locally, has no network calls, and does not collect user data. Do not commit private subtitle corpora, credentials, or personal data.

## Project status

This is an early public-interest utility extracted as an independent project. It does not contain the 2hongovn application, production/test backend, databases, payment system, private subtitle corpus, or credentials.

## Contributing and security

See [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md).

## License

MIT. See [LICENSE](LICENSE).
