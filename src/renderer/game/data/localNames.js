/**
 * Local names for places, plants, animals, foods and tools (card #398,
 * rulings #392, #393, #394). The local name is shown first; `alsoKnownAs`
 * names are only ever shown second.
 *
 * Seeded from the region design packs (docs/regions/*.md, on their docs/
 * branches) and, for unverified words, from data/languages.js.
 *
 * verified: 'source'     — a source the pack opened states the name.
 * verified: 'unverified' — nobody has sourced the name yet. No meaning,
 *                          pronunciation or other names are claimed.
 * Every record stays nativeCheck 'pending' until a native speaker signs off.
 *
 * `localName` is in its own script only where the repo already has that
 * script; otherwise it is the spelling the pack's source uses.
 * `language` 'und' means the pack does not say which language the name is.
 * Never fill a gap from memory: add the source first (cards #404-#406).
 */

const source = (pack, title, url) => ({ pack, title, url });

/** Sources cited by `sourceIds`; ids are `<pack>:<its S number or a short slug>`. */
export const LOCAL_NAME_SOURCES = {
  'andes:S1': source('andes', 'UNESCO, Q\'eswachaka bridge renewal', 'https://ich.unesco.org/en/RL/knowledge-skills-and-rituals-related-to-the-annual-renewal-of-the-q-eswachaka-bridge-00594'),
  'andes:S4': source('andes', 'Wikipedia, Chenopodium quinoa', 'https://en.wikipedia.org/wiki/Chenopodium_quinoa'),
  'andes:S9': source('andes', 'Historical Metallurgy, huayrachina paper', 'https://hmsjournal.org/index.php/home/article/download/155/151'),
  'andes:S10': source('andes', 'Wikipedia, Qhapaq Ñan', 'https://en.wikipedia.org/wiki/Qhapaq_%C3%91an'),
  'andes:S12': source('andes', 'Wikipedia, Quinine', 'https://en.wikipedia.org/wiki/Quinine'),
  'andes:S13': source('andes', 'Wikipedia, Cinchona', 'https://en.wikipedia.org/wiki/Cinchona'),
  'arabian:S2': source('arabian', 'AramcoWorld, The Navigator Ahmad ibn Majid', 'https://archive.aramcoworld.com/issue/200504/the.navigator.ahmad.ibn.majid.htm'),
  'arabian:S4': source('arabian', 'UNESCO, Cultural practices related to Taif roses', 'https://ich.unesco.org/en/RL/cultural-practices-related-to-taif-roses-02089'),
  'arabian:S10': source('arabian', 'Wikipedia, Aflaj Irrigation Systems of Oman', 'https://en.wikipedia.org/wiki/Aflaj_Irrigation_Systems_of_Oman'),
  'persian:S2': source('persian', 'Wikipedia, Qanat', 'https://en.wikipedia.org/wiki/Qanat'),
  'persian:S3': source('persian', 'Wikipedia, Hawraman', 'https://en.wikipedia.org/wiki/Hawraman'),
  'persian:S6': source('persian', 'GIA, Persian Turquoise: the ancient treasure of Neyshabur', 'https://www.gia.edu/gems-gemology/fall-2021-persian-turquoise-ancient-treasure-neyshabur'),
  'persian:S11': source('persian', 'Wikipedia, Windcatcher', 'https://en.wikipedia.org/wiki/Windcatcher'),
  'turkish:S1': source('turkish', 'Archaeology magazine, einkorn', 'https://archive.archaeology.org/9801/newsbriefs/einkorn.html'),
  'turkish:S2': source('turkish', 'UNESCO, Culture of Çay', 'https://ich.unesco.org/en/RL/turkish-tea-culture-cay-a-symbol-of-identity-hospitality-and-social-interaction-01685'),
  'turkish:S7': source('turkish', 'Wikipedia, Göbekli Tepe', 'https://en.wikipedia.org/wiki/G%C3%B6bekli_Tepe'),
  'swahili:lamu': source('swahili', 'Wikipedia, Lamu Old Town', 'https://en.wikipedia.org/wiki/Lamu_Old_Town'),
  'swahili:kilwa': source('swahili', 'Wikipedia, Kilwa Kisiwani', 'https://en.wikipedia.org/wiki/Kilwa_Kisiwani'),
  'swahili:mtepe': source('swahili', 'Wikipedia, Mtepe', 'https://en.wikipedia.org/wiki/Mtepe'),
  'chinese:jingmai': source('chinese', 'Asia News Network, a drink heritage to cherish', 'https://asianews.network/a-drink-heritage-to-cherish/'),
};

/** A name nobody has sourced yet: the name itself and nothing claimed about it. */
const unverified = (id, kind, regionId, language, localName, romanized = localName) => (
  { id, kind, regionId, localName, romanized, language }
);

/** A name an opened source states. */
const sourced = (id, kind, regionId, language, localName, sourceIds, extra = {}) => (
  { id, kind, regionId, localName, romanized: localName, language, ...extra, sourceIds, verified: 'source' }
);

/** Fills the full record shape in its fixed order and freezes it. */
const record = (r) => Object.freeze({
  id: r.id,
  kind: r.kind,
  regionId: r.regionId,
  localName: r.localName,
  romanized: r.romanized,
  language: r.language,
  meaning: r.meaning ?? null,
  pronunciation: r.pronunciation ?? null,
  ipa: r.ipa ?? null,
  scientificName: r.scientificName ?? null,
  alsoKnownAs: Object.freeze((r.alsoKnownAs ?? []).map((n) => Object.freeze(n))),
  sourceIds: Object.freeze(r.sourceIds ?? []),
  verified: r.verified ?? 'unverified',
  nativeCheck: 'pending',
  audioKey: null,
  artLabelKey: null,
});

const ENTRIES = [
  // Arizona, Pakistan and the Malay Archipelago have no region pack yet, so
  // each holds only the region's own name from regions.js.
  unverified('arizona-region', 'place', 'arizona', 'en', 'Arizona'),
  unverified('pakistan-region', 'place', 'pakistan', 'en', 'Pakistan'),
  unverified('malay-region', 'place', 'malay', 'en', 'Malay Archipelago'),

  // Other places named in region and world-map text. Only the spelling the game
  // already uses is recorded; 'und' until a source gives the local name.
  unverified('arizona-sonoran-desert', 'place', 'arizona', 'und', 'Sonoran Desert'),
  unverified('arizona-superstition-mountains', 'place', 'arizona', 'und', 'Superstition Mountains'),
  unverified('arizona-salt-river', 'place', 'arizona', 'und', 'Salt River'),
  unverified('andes-mexico', 'place', 'andes', 'und', 'Mexico'),
  unverified('andes-andes', 'place', 'andes', 'und', 'Andes'),
  unverified('swahili-coast', 'place', 'swahili', 'und', 'Swahili Coast'),
  unverified('swahili-indian-ocean', 'place', 'swahili', 'und', 'Indian Ocean'),
  unverified('pakistan-swat-valley', 'place', 'pakistan', 'und', 'Swat Valley'),
  unverified('pakistan-balochistan', 'place', 'pakistan', 'und', 'Balochistan'),
  unverified('pakistan-khewra', 'place', 'pakistan', 'und', 'Khewra'),

  // Region and world-map entry names, exactly as the game shows them.
  unverified('arabian-region', 'place', 'arabian', 'en', 'Arabian Region'),
  unverified('turkish-region', 'place', 'turkish', 'en', 'Turkish Region'),
  unverified('persian-region', 'place', 'persian', 'en', 'Persian Region'),
  unverified('chinese-region', 'place', 'chinese', 'en', 'Chinese Region'),
  unverified('pakistan-pakistan-region', 'place', 'pakistan', 'en', 'Pakistan Region'),
  unverified('arizona-desert', 'place', 'arizona', 'en', 'Arizona Desert'),
  unverified('arizona-beyond-the-desert', 'place', 'arizona', 'en', 'Beyond the Desert'),
  unverified('arizona-sonoran-foraging-grounds', 'place', 'arizona', 'en', 'Sonoran Foraging Grounds'),
  unverified('arizona-abandoned-copper-mine', 'place', 'arizona', 'en', 'Abandoned Copper Mine'),
  unverified('arizona-salt-river-basin', 'place', 'arizona', 'en', 'Salt River Basin'),
  unverified('arizona-dry-wash-bridge', 'place', 'arizona', 'en', 'Dry Wash Bridge'),
  unverified('arizona-road-beyond-the-desert', 'place', 'arizona', 'en', 'Road Beyond the Desert'),

  // ── Andes ────────────────────────────────────────────────────────────────
  sourced('andes-qhapaq-nan', 'place', 'andes', 'qu', 'Qhapaq Ñan', ['andes:S10']),
  sourced('andes-qeswachaka', 'place', 'andes', 'qu', 'Q\'eswachaka', ['andes:S1']),
  sourced('andes-huayrachina', 'tool', 'andes', 'qu', 'huayrachina', ['andes:S9'], {
    meaning: 'Has the Quechua word "huayra" in it, which means wind.',
  }),
  sourced('andes-quina', 'plant', 'andes', 'qu', 'quina', ['andes:S13', 'andes:S12'], {
    meaning: 'From a Quechua word often explained as "bark of barks".',
    scientificName: 'Cinchona',
    alsoKnownAs: [{ name: 'cinchona', language: 'la', note: 'The name scientists from Europe gave this group of trees.' }],
  }),
  { ...unverified('andes-kinwa', 'plant', 'andes', 'qu', 'kinwa'), scientificName: 'Chenopodium quinoa', sourceIds: ['andes:S4'] },
  unverified('andes-papa', 'food', 'andes', 'qu', 'papa'),
  unverified('andes-llama', 'animal', 'andes', 'qu', 'llama'),
  unverified('andes-kuntur', 'animal', 'andes', 'qu', 'kuntur'),

  // ── Arabian ──────────────────────────────────────────────────────────────
  sourced('arabian-taif', 'place', 'arabian', 'ar', 'Taif', ['arabian:S4']),
  sourced('arabian-falaj', 'tool', 'arabian', 'ar-acx', 'falaj', ['arabian:S10']),
  sourced('arabian-kamal', 'tool', 'arabian', 'ar', 'kamal', ['arabian:S2']),
  unverified('arabian-samar', 'plant', 'arabian', 'ar-arb', 'سمر', 'samar'),
  unverified('arabian-jamal', 'animal', 'arabian', 'ar-arb', 'جمل', 'jamal'),
  unverified('arabian-zayt', 'food', 'arabian', 'ar-arb', 'زيت', 'zayt'),

  // ── Anatolia ─────────────────────────────────────────────────────────────
  sourced('turkish-gobekli-tepe', 'place', 'turkish', 'tr', 'Göbekli Tepe', ['turkish:S7']),
  sourced('turkish-karacadag', 'place', 'turkish', 'tr', 'Karacadağ', ['turkish:S1']),
  sourced('turkish-cay', 'food', 'turkish', 'tr', 'çay', ['turkish:S2'], { meaning: 'Tea.' }),
  unverified('turkish-bugday', 'plant', 'turkish', 'tr', 'buğday'),
  unverified('turkish-at', 'animal', 'turkish', 'tr', 'at'),

  // ── Persian Plateau ──────────────────────────────────────────────────────
  sourced('persian-hawraman', 'place', 'persian', 'ku', 'Hawraman', ['persian:S3'], {
    alsoKnownAs: [{ name: 'Uramanat', language: 'und', note: 'Also written this way on the World Heritage list.' }],
  }),
  sourced('persian-neyshabur', 'place', 'persian', 'fa', 'Neyshabur', ['persian:S6']),
  sourced('persian-badgir', 'tool', 'persian', 'fa', 'badgir', ['persian:S11']),
  sourced('persian-kariz', 'tool', 'persian', 'fa', 'kariz', ['persian:S2'], {
    alsoKnownAs: [{ name: 'qanat', language: 'und', note: 'Another name for this water tunnel, used on the World Heritage list.' }],
  }),
  unverified('persian-derakht', 'plant', 'persian', 'fa', 'درخت', 'derakht'),
  unverified('persian-boz', 'animal', 'persian', 'fa', 'بز', 'boz'),
  unverified('persian-namak', 'food', 'persian', 'fa', 'نمک', 'namak'),

  // ── Swahili Coast ────────────────────────────────────────────────────────
  sourced('swahili-lamu', 'place', 'swahili', 'sw', 'Lamu', ['swahili:lamu']),
  sourced('swahili-kilwa-kisiwani', 'place', 'swahili', 'sw', 'Kilwa Kisiwani', ['swahili:kilwa']),
  sourced('swahili-mtepe', 'tool', 'swahili', 'sw', 'mtepe', ['swahili:mtepe']),
  unverified('swahili-mikoko', 'plant', 'swahili', 'sw', 'mikoko'),
  unverified('swahili-tembo', 'animal', 'swahili', 'sw', 'tembo'),

  // ── Yunnan ───────────────────────────────────────────────────────────────
  // The pack warns against presenting Mandarin words as Dai or Blang words.
  sourced('chinese-jingmai', 'place', 'chinese', 'und', 'Jingmai', ['chinese:jingmai']),
  unverified('chinese-zhu', 'plant', 'chinese', 'zh-cmn', '竹', 'zhú'),
  unverified('chinese-daxiang', 'animal', 'chinese', 'zh-cmn', '大象', 'dàxiàng'),
  unverified('chinese-cha', 'food', 'chinese', 'zh-cmn', '茶', 'chá'),
];

export const LOCAL_NAMES = Object.freeze(
  Object.fromEntries(ENTRIES.map((entry) => [entry.id, record(entry)])),
);

export function getLocalName(id) {
  return Object.hasOwn(LOCAL_NAMES, id) ? LOCAL_NAMES[id] : null;
}

export function listLocalNames() {
  return Object.values(LOCAL_NAMES);
}

export function listLocalNamesByRegion(regionId) {
  return listLocalNames().filter((r) => r.regionId === regionId);
}

export function listLocalNamesByKind(kind) {
  return listLocalNames().filter((r) => r.kind === kind);
}
