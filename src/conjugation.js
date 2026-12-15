const GODAN = {
  'う': { i: 'い', a: 'わ', e: 'え', o: 'お', te: 'って', ta: 'った' },
  'く': { i: 'き', a: 'か', e: 'け', o: 'こ', te: 'いて', ta: 'いた' },
  'ぐ': { i: 'ぎ', a: 'が', e: 'げ', o: 'ご', te: 'いで', ta: 'いだ' },
  'す': { i: 'し', a: 'さ', e: 'せ', o: 'そ', te: 'して', ta: 'した' },
  'つ': { i: 'ち', a: 'た', e: 'て', o: 'と', te: 'って', ta: 'った' },
  'ぬ': { i: 'に', a: 'な', e: 'ね', o: 'の', te: 'んで', ta: 'んだ' },
  'ぶ': { i: 'び', a: 'ば', e: 'べ', o: 'ぼ', te: 'んで', ta: 'んだ' },
  'む': { i: 'み', a: 'ま', e: 'め', o: 'も', te: 'んで', ta: 'んだ' },
  'る': { i: 'り', a: 'ら', e: 'れ', o: 'ろ', te: 'って', ta: 'った' },
};

function result(dictionary, type, stems) {
  return {
    dictionary,
    type,
    masu: `${stems.i}ます`,
    masen: `${stems.i}ません`,
    mashita: `${stems.i}ました`,
    te: stems.te,
    ta: stems.ta,
    nai: `${stems.a}ない`,
    nakatta: `${stems.a}なかった`,
    potential: `${stems.e}る`,
    volitional: `${stems.o}う`,
    imperative: stems.e,
    conditionalBa: `${stems.e}ば`,
  };
}

/**
 * Conjugate a Japanese verb supplied in dictionary form.
 * `type` is required for ambiguous -ru verbs: "ichidan" or "godan".
 * Supported irregular types are "suru" and "kuru". Kanji is preserved;
 * only the final kana is transformed, so callers should pass the normal
 * dictionary spelling (for example 書く, 食べる, 勉強する, 来る).
 */
export function conjugateVerb(dictionary, type) {
  if (typeof dictionary !== 'string' || !dictionary.trim()) throw new TypeError('dictionary must be a non-empty string');
  const verb = dictionary.trim();
  const inferred = type ?? (verb.endsWith('する') ? 'suru' : verb.endsWith('来る') || verb === 'くる' ? 'kuru' : 'godan');
  if (!['godan', 'ichidan', 'suru', 'kuru'].includes(inferred)) {
    throw new RangeError('type must be godan, ichidan, suru, or kuru');
  }

  if (inferred === 'ichidan') {
    if (!verb.endsWith('る')) throw new RangeError('ichidan verbs must end in る');
    const stem = verb.slice(0, -1);
    return {
      ...result(verb, inferred, {
        i: stem,
        a: stem,
        e: `${stem}られ`,
        o: `${stem}よ`,
        te: `${stem}て`,
        ta: `${stem}た`,
      }),
      imperative: `${stem}ろ`,
      conditionalBa: `${stem}れば`,
    };
  }

  if (inferred === 'suru') {
    if (!verb.endsWith('する')) throw new RangeError('suru verbs must end in する');
    const prefix = verb.slice(0, -2);
    return {
      dictionary: verb,
      type: inferred,
      masu: `${prefix}します`,
      masen: `${prefix}しません`,
      mashita: `${prefix}しました`,
      te: `${prefix}して`,
      ta: `${prefix}した`,
      nai: `${prefix}しない`,
      nakatta: `${prefix}しなかった`,
      potential: `${prefix}できる`,
      volitional: `${prefix}しよう`,
      imperative: `${prefix}しろ`,
      conditionalBa: `${prefix}すれば`,
    };
  }

  if (inferred === 'kuru') {
    const kanji = verb.endsWith('来る');
    const prefix = kanji ? verb.slice(0, -2) : '';
    const forms = kanji
      ? { masu: '来ます', masen: '来ません', mashita: '来ました', te: '来て', ta: '来た', nai: '来ない', nakatta: '来なかった', potential: '来られる', volitional: '来よう', imperative: '来い', conditionalBa: '来れば' }
      : { masu: 'きます', masen: 'きません', mashita: 'きました', te: 'きて', ta: 'きた', nai: 'こない', nakatta: 'こなかった', potential: 'こられる', volitional: 'こよう', imperative: 'こい', conditionalBa: 'くれば' };
    return { dictionary: verb, type: inferred, ...Object.fromEntries(Object.entries(forms).map(([key, value]) => [key, prefix + value])) };
  }

  const ending = verb.at(-1);
  const row = GODAN[ending];
  if (!row) throw new RangeError(`Unsupported godan ending: ${ending}`);
  const stem = verb.slice(0, -1);
  // ある has an irregular negative (ない, not あらない).
  if (verb === 'ある') {
    const forms = result(verb, inferred, { i: 'あり', a: 'あら', e: 'あれ', o: 'あろ', te: 'あって', ta: 'あった' });
    return { ...forms, nai: 'ない', nakatta: 'なかった' };
  }
  // 行く is the common te/ta exception.
  const exception = verb.endsWith('行く') || verb === 'いく';
  return result(verb, inferred, {
    i: stem + row.i,
    a: stem + row.a,
    e: stem + row.e,
    o: stem + row.o,
    te: stem + (exception ? 'って' : row.te),
    ta: stem + (exception ? 'った' : row.ta),
  });
}
