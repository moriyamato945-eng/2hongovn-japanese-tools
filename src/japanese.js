const SCRIPT_PATTERNS = {
kanji: /[\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF]/u,
hiragana: /[\u3040-\u309F]/u,
katakana: /[\u30A0-\u30FF\u31F0-\u31FF]/u,
latin: /[A-Za-z]/u,
digit: /[0-9０-９]/u,
punctuation: /[、。！？!?・「」『』（）()\[\]…‥:：;；]/u,
};

const PARTICLES = ['から', 'まで', 'より', 'ので', 'のに', 'けど', 'けれど', 'ながら', 'たり', 'ても', 'でも', 'には', 'では', 'へは', 'とは', 'は', 'が', 'を', 'に', 'へ', 'で', 'と', 'も', 'の', 'か', 'ね', 'よ', 'や', 'し'];
const PHRASE_ENDINGS = PARTICLES.filter((particle) => particle !== 'し').sort((a, b) => b.length - a.length);

function assertText(value, name = 'text') {
if (typeof value!== 'string') throw new TypeError(`${name} must be a string`);
}

export function classifyCharacter(character) {
for (const [name, pattern] of Object.entries(SCRIPT_PATTERNS)) {
if (pattern.test(character)) return name;
}
return /\s/u.test(character)? 'space': 'other';
}

export function analyzeJapaneseSentence(text) {
assertText(text);
const characters = [...text];
const scripts = Object.fromEntries([...Object.keys(SCRIPT_PATTERNS), 'space', 'other'].map((key) => [key, 0]));
for (const character of characters) scripts[classifyCharacter(character)] += 1;
const clauses = text.split(/(?<=[、。！？!?])/u).map((part) => part.trim()).filter(Boolean);
const particles = [];
for (const particle of PARTICLES) {
let from = 0;
while (true) {
const index = text.indexOf(particle, from);
if (index === -1) break;
particles.push({ particle, index});
from = index + particle.length;
}
}
particles.sort((a, b) => a.index - b.index || b.particle.length - a.particle.length);
return {
text,
characterCount: characters.length,
scripts,
clauses,
particles,
phrases: segmentPhrases(text),
hasKanji: scripts.kanji > 0,
hasKana: scripts.hiragana + scripts.katakana > 0,
};
}

/**
* Rule-based phrase segmentation for subtitle display. It preserves every
* non-space character and prefers punctuation, then common particles and
* connective endings. It is deliberately not presented as a morphological
* analyzer: callers can supply `breakAfter` terms for domain vocabulary.
*/
export function segmentPhrases(text, options = {}) {
assertText(text);
const { maxLength = 18, breakAfter = []} = options;
if (!Number.isInteger(maxLength) || maxLength < 4) throw new RangeError('maxLength must be an integer of at least 4');
const custom = [...breakAfter].filter(Boolean).sort((a, b) => b.length - a.length);
const endings = [...custom,...PHRASE_ENDINGS];
const phrases = [];
let start = 0;
let index = 0;
const chars = [...text];
while (index < chars.length) {
const char = chars[index];
const currentLength = index - start + 1;
const punctuationBreak = /[、。！？!?]/u.test(char);
let endingBreak = false;
if (currentLength >= 3) {
const prefix = chars.slice(start, index + 1).join('');
const remaining = chars.slice(index + 1).join('');
endingBreak = endings.some((ending) => {
if (!prefix.endsWith(ending) || /^[、。！？!?]/u.test(remaining)) return false;
return !endings.some((longer) => longer.length > ending.length
&& longer.startsWith(ending)
&& remaining.startsWith(longer.slice(ending.length)));
});
}
const forcedBreak = currentLength >= maxLength && index + 1 < chars.length;
if (punctuationBreak || endingBreak || forcedBreak) {
const phrase = chars.slice(start, index + 1).join('').trim();
if (phrase) phrases.push(phrase);
start = index + 1;
while (start < chars.length && /\s/u.test(chars[start])) start += 1;
index = start;
continue;
}
index += 1;
}
const tail = chars.slice(start).join('').trim();
if (tail) phrases.push(tail);
return phrases;
}

export function parseFuriganaNotation(text) {
assertText(text);
const segments = [];
const pattern = /([^\s\[\]]+)\[([^\[\]]+)\]/gu;
let cursor = 0;
for (const match of text.matchAll(pattern)) {
if (match.index > cursor) segments.push({ base: text.slice(cursor, match.index), reading: null});
segments.push({ base: match[1], reading: match[2]});
cursor = match.index + match[0].length;
}
if (cursor < text.length) segments.push({ base: text.slice(cursor), reading: null});
return segments;
}

function escapeHtml(value) {
return value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[char]));
}

export function furiganaToHtml(segments) {
if (!Array.isArray(segments)) throw new TypeError('segments must be an array');
return segments.map((segment) => {
const base = escapeHtml(String(segment.base?? ''));
if (!segment.reading) return base;
return `<ruby>${base}<rt>${escapeHtml(String(segment.reading))}</rt></ruby>`;
}).join('');
}

export function annotateFurigana(text, readings = {}) {
assertText(text);
if (!readings || typeof readings!== 'object' || Array.isArray(readings)) {
throw new TypeError('readings must be an object mapping surface forms to readings');
}
const terms = Object.keys(readings).filter(Boolean).sort((a, b) => b.length - a.length);
const segments = [];
let index = 0;
while (index < text.length) {
const term = terms.find((candidate) => text.startsWith(candidate, index));
if (term) {
segments.push({ base: term, reading: String(readings[term])});
index += term.length;
} else {
const next = terms.reduce((best, candidate) => {
const found = text.indexOf(candidate, index + 1);
return found === -1? best: Math.min(best, found);
}, text.length);
segments.push({ base: text.slice(index, next), reading: null});
index = next;
}
}
return segments;
}
