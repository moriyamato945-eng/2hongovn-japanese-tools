# API Reference

## Subtitles

- `parseSrt(source)` and `parseVtt(source)` return cues shaped as `{ id?, startMs, endMs, text, settings? }`.
- `stringifySrt(cues)` and `stringifyVtt(cues)` serialize cues.
- `parseTimestamp(value, format)` and `formatTimestamp(milliseconds, format)` convert timestamps.
- `validateCues(cues, options)` returns `{ valid, cueCount, errorCount, warningCount, issues }`.
- `shiftCues(cues, offsetMs)` shifts timing and clamps negative results to zero.

Validation options: `maxDurationMs`, `minDurationMs`, `maxGapMs`, `allowOverlap`, and `requireText`.

## Japanese text

- `analyzeJapaneseSentence(text)` reports script counts, clauses, common particles, and display phrases.
- `segmentPhrases(text, { maxLength, breakAfter })` performs transparent rule-based phrase segmentation.
- `parseFuriganaNotation(text)` parses notation such as `日本語[にほんご]`.
- `annotateFurigana(text, readings)` annotates caller-supplied surface forms, preferring longest matches.
- `furiganaToHtml(segments)` renders escaped HTML ruby markup.
- `classifyCharacter(character)` returns a script/category label.

## Conjugation

`conjugateVerb(dictionary, type)` supports `godan`, `ichidan`, `suru`, and `kuru`. Supply `type` explicitly for ambiguous `-ru` verbs. Returned forms include masu, masen, mashita, te, ta, nai, nakatta, potential, volitional, imperative, and conditionalBa.

## Limitations

The analyzer is not a morphological analyzer and does not infer readings for unknown kanji. Furigana requires notation or a caller-supplied dictionary. Phrase segmentation is intended for display and should be reviewed for specialized corpora.
