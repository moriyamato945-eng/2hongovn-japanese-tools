#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import {
  analyzeJapaneseSentence,
  conjugateVerb,
  parseSrt,
  parseVtt,
  stringifySrt,
  stringifyVtt,
  validateCues,
} from '../src/index.js';

const [command, ...args] = process.argv.slice(2);

function usage() {
  console.log(`Usage:
  japanese-tools validate <file.srt|file.vtt>
  japanese-tools convert <file.srt|file.vtt> <srt|vtt>
  japanese-tools analyze <Japanese sentence>
  japanese-tools conjugate <dictionary-form> [godan|ichidan|suru|kuru]`);
}

async function loadCues(path) {
  const source = await readFile(path, 'utf8');
  const extension = extname(path).toLowerCase();
  if (extension === '.srt') return parseSrt(source);
  if (extension === '.vtt') return parseVtt(source);
  throw new Error('Subtitle file must end in .srt or .vtt');
}

try {
  if (!command || command === '--help' || command === '-h') {
    usage();
  } else if (command === 'validate') {
    if (!args[0]) throw new Error('validate requires a subtitle file');
    const report = validateCues(await loadCues(args[0]));
    console.log(JSON.stringify(report, null, 2));
    process.exitCode = report.valid ? 0 : 1;
  } else if (command === 'convert') {
    if (!args[0] || !['srt', 'vtt'].includes(args[1])) throw new Error('convert requires a file and target format srt|vtt');
    const cues = await loadCues(args[0]);
    process.stdout.write(args[1] === 'srt' ? stringifySrt(cues) : stringifyVtt(cues));
  } else if (command === 'analyze') {
    if (!args.length) throw new Error('analyze requires a Japanese sentence');
    console.log(JSON.stringify(analyzeJapaneseSentence(args.join(' ')), null, 2));
  } else if (command === 'conjugate') {
    if (!args[0]) throw new Error('conjugate requires a dictionary-form verb');
    console.log(JSON.stringify(conjugateVerb(args[0], args[1]), null, 2));
  } else {
    usage();
    process.exitCode = 2;
  }
} catch (error) {
  console.error(`Error: ${error.message}`);
  process.exitCode = 1;
}
