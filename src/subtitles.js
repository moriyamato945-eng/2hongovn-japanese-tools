const SRT_TIME = /^(\d{2,}):([0-5]\d):([0-5]\d),(\d{3})$/;
const VTT_TIME = /^(?:(\d{2,}):)?([0-5]\d):([0-5]\d)\.(\d{3})$/;

function assertText(value, name) {
  if (typeof value !== 'string') throw new TypeError(`${name} must be a string`);
}

export function parseTimestamp(value, format = 'srt') {
  assertText(value, 'timestamp');
  const text = value.trim();
  if (format === 'srt') {
    const match = SRT_TIME.exec(text);
    if (!match) throw new RangeError(`Invalid SRT timestamp: ${value}`);
    const [, h, m, s, ms] = match;
    return ((Number(h) * 60 + Number(m)) * 60 + Number(s)) * 1000 + Number(ms);
  }
  if (format === 'vtt') {
    const match = VTT_TIME.exec(text);
    if (!match) throw new RangeError(`Invalid WebVTT timestamp: ${value}`);
    const [, h = '0', m, s, ms] = match;
    return ((Number(h) * 60 + Number(m)) * 60 + Number(s)) * 1000 + Number(ms);
  }
  throw new RangeError(`Unsupported subtitle format: ${format}`);
}

export function formatTimestamp(milliseconds, format = 'srt') {
  if (!Number.isFinite(milliseconds) || milliseconds < 0) {
    throw new RangeError('milliseconds must be a non-negative finite number');
  }
  const total = Math.round(milliseconds);
  const ms = total % 1000;
  const seconds = Math.floor(total / 1000) % 60;
  const minutes = Math.floor(total / 60000) % 60;
  const hours = Math.floor(total / 3600000);
  const pad = (n, width = 2) => String(n).padStart(width, '0');
  const separator = format === 'vtt' ? '.' : ',';
  if (!['srt', 'vtt'].includes(format)) throw new RangeError(`Unsupported subtitle format: ${format}`);
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}${separator}${pad(ms, 3)}`;
}

function normalizeCue(cue, index) {
  if (!cue || typeof cue !== 'object') throw new TypeError(`cue ${index} must be an object`);
  const startMs = Number(cue.startMs);
  const endMs = Number(cue.endMs);
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs)) {
    throw new TypeError(`cue ${index} must have numeric startMs and endMs`);
  }
  return {
    ...(cue.id === undefined ? {} : { id: String(cue.id) }),
    startMs,
    endMs,
    text: String(cue.text ?? ''),
    ...(cue.settings ? { settings: String(cue.settings) } : {}),
  };
}

export function parseSrt(source) {
  assertText(source, 'source');
  const blocks = source.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').trim().split(/\n{2,}/).filter(Boolean);
  return blocks.map((block, index) => {
    const lines = block.split('\n');
    let cursor = 0;
    let id;
    if (!lines[0].includes('-->')) {
      id = lines[0].trim();
      cursor = 1;
    }
    const timing = lines[cursor] ?? '';
    const match = /^(.+?)\s+-->\s+(.+?)(?:\s+(.*))?$/.exec(timing.trim());
    if (!match) throw new SyntaxError(`Invalid SRT cue ${index + 1}: missing timing line`);
    return normalizeCue({
      id,
      startMs: parseTimestamp(match[1], 'srt'),
      endMs: parseTimestamp(match[2], 'srt'),
      settings: match[3],
      text: lines.slice(cursor + 1).join('\n'),
    }, index);
  });
}

export function parseVtt(source) {
  assertText(source, 'source');
  const normalized = source.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').trim();
  if (!/^WEBVTT(?:\s|$)/.test(normalized)) throw new SyntaxError('WebVTT input must start with WEBVTT');
  const blocks = normalized.split(/\n{2,}/).slice(1).filter(Boolean);
  const cues = [];
  for (const block of blocks) {
    const lines = block.split('\n');
    if (/^(NOTE|STYLE|REGION)(?:\s|$)/.test(lines[0])) continue;
    let cursor = 0;
    let id;
    if (!lines[0].includes('-->')) {
      id = lines[0].trim();
      cursor = 1;
    }
    const timing = lines[cursor] ?? '';
    const match = /^(.+?)\s+-->\s+(.+?)(?:\s+(.*))?$/.exec(timing.trim());
    if (!match) throw new SyntaxError(`Invalid WebVTT cue ${cues.length + 1}: missing timing line`);
    cues.push(normalizeCue({
      id,
      startMs: parseTimestamp(match[1], 'vtt'),
      endMs: parseTimestamp(match[2], 'vtt'),
      settings: match[3],
      text: lines.slice(cursor + 1).join('\n'),
    }, cues.length));
  }
  return cues;
}

export function stringifySrt(cues) {
  if (!Array.isArray(cues)) throw new TypeError('cues must be an array');
  return cues.map((raw, index) => {
    const cue = normalizeCue(raw, index);
    return `${index + 1}\n${formatTimestamp(cue.startMs, 'srt')} --> ${formatTimestamp(cue.endMs, 'srt')}\n${cue.text}`;
  }).join('\n\n') + (cues.length ? '\n' : '');
}

export function stringifyVtt(cues) {
  if (!Array.isArray(cues)) throw new TypeError('cues must be an array');
  const blocks = cues.map((raw, index) => {
    const cue = normalizeCue(raw, index);
    const id = cue.id ? `${cue.id}\n` : '';
    const settings = cue.settings ? ` ${cue.settings}` : '';
    return `${id}${formatTimestamp(cue.startMs, 'vtt')} --> ${formatTimestamp(cue.endMs, 'vtt')}${settings}\n${cue.text}`;
  });
  return `WEBVTT\n\n${blocks.join('\n\n')}${blocks.length ? '\n' : ''}`;
}

export function validateCues(cues, options = {}) {
  if (!Array.isArray(cues)) throw new TypeError('cues must be an array');
  const {
    maxDurationMs = 15000,
    minDurationMs = 1,
    maxGapMs = null,
    allowOverlap = false,
    requireText = true,
  } = options;
  const issues = [];
  let previous = null;
  cues.forEach((raw, index) => {
    let cue;
    try {
      cue = normalizeCue(raw, index);
    } catch (error) {
      issues.push({ index, code: 'invalid-cue', severity: 'error', message: error.message });
      return;
    }
    if (cue.startMs < 0 || cue.endMs < 0) {
      issues.push({ index, code: 'negative-time', severity: 'error', message: 'Cue times must not be negative.' });
    }
    if (cue.endMs <= cue.startMs) {
      issues.push({ index, code: 'non-positive-duration', severity: 'error', message: 'Cue end must be after cue start.' });
    }
    const durationMs = cue.endMs - cue.startMs;
    if (durationMs > 0 && durationMs < minDurationMs) {
      issues.push({ index, code: 'duration-too-short', severity: 'warning', message: `Cue duration ${durationMs}ms is below ${minDurationMs}ms.` });
    }
    if (durationMs > maxDurationMs) {
      issues.push({ index, code: 'duration-too-long', severity: 'warning', message: `Cue duration ${durationMs}ms exceeds ${maxDurationMs}ms.` });
    }
    if (requireText && !cue.text.trim()) {
      issues.push({ index, code: 'empty-text', severity: 'error', message: 'Cue text is empty.' });
    }
    if (previous) {
      if (cue.startMs < previous.startMs) {
        issues.push({ index, code: 'out-of-order', severity: 'error', message: 'Cue starts before the previous cue.' });
      }
      if (!allowOverlap && cue.startMs < previous.endMs) {
        issues.push({ index, code: 'overlap', severity: 'error', message: `Cue overlaps the previous cue by ${previous.endMs - cue.startMs}ms.` });
      }
      if (maxGapMs !== null && cue.startMs - previous.endMs > maxGapMs) {
        issues.push({ index, code: 'gap-too-long', severity: 'warning', message: `Gap before cue is ${cue.startMs - previous.endMs}ms.` });
      }
    }
    previous = cue;
  });
  return {
    valid: !issues.some((issue) => issue.severity === 'error'),
    cueCount: cues.length,
    errorCount: issues.filter((issue) => issue.severity === 'error').length,
    warningCount: issues.filter((issue) => issue.severity === 'warning').length,
    issues,
  };
}

export function shiftCues(cues, offsetMs) {
  if (!Array.isArray(cues)) throw new TypeError('cues must be an array');
  if (!Number.isFinite(offsetMs)) throw new TypeError('offsetMs must be finite');
  return cues.map((raw, index) => {
    const cue = normalizeCue(raw, index);
    return { ...cue, startMs: Math.max(0, cue.startMs + offsetMs), endMs: Math.max(0, cue.endMs + offsetMs) };
  });
}
