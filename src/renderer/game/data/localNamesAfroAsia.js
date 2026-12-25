/**
 * Local names for Anatolia, the Zagros and Iranian Plateau, the Arabian
 * Peninsula, the Swahili Coast and Yunnan (card #406, rulings #392-#394),
 * with the sources that were opened for them. Source notes and the unverified
 * lists are in docs/regions/<regionId>-local-names.md.
 *
 * Same record shape as data/localNames.js (card #398, on main). This branch was
 * cut before that file, so these records are not in LOCAL_NAMES yet. Where an
 * id here matches an id there, this record is meant to replace it: it has the
 * opened source, the name in its own script where a source writes it (#394,
 * local name first) and `ar` for written Modern Standard Arabic (#218).
 *
 * `meaning` is a plain-English shortening of what an opened source says; null
 * where none says it. `pronunciation` is filled only where a source prints one.
 * Where no opened source romanizes a name, `romanized` is the spelling already
 * in the region pack or data/languages.js, or a plain transliteration.
 * Yunnan names are the Chinese writing the source uses, also for names that
 * come from Dai or Naxi; their `romanized` is Mandarin pinyin of that writing,
 * not the Dai or Naxi sound. Every record is nativeCheck 'pending'.
 */

const OPENED = '2026-12-25';
const source = (pack, title, url) => Object.freeze({ pack, title, url, opened: OPENED });
const wiki = (lang, title) => `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(title)}`;
const wikt = (lang, title) => `https://${lang}.wiktionary.org/wiki/${encodeURIComponent(title)}`;
const dehkhoda = (word) => `https://www.vajehyab.com/dehkhoda/${encodeURIComponent(word)}`;
const tdk = (word) => `https://sozluk.gov.tr/gts?ara=${encodeURIComponent(word)}`;

export const AFRO_ASIA_NAME_SOURCES = Object.freeze({
  // Anatolia
  ...Object.fromEntries([
    ['bugday', 'buğday'], ['arpa', 'arpa'], ['at', 'at'], ['koyun', 'koyun'], ['keci', 'keçi'], ['kus', 'kuş'],
    ['cay', 'çay'], ['salep', 'salep'], ['tuz', 'tuz'], ['ekmek', 'ekmek'], ['orak', 'orak'], ['saban', 'saban'],
    ['degirmen', 'değirmen'],
  ].map(([slug, word]) => [`turkish:tdk-${slug}`, source('turkish', `Türk Dil Kurumu, Güncel Türkçe Sözlük, "${word}"`, tdk(word))])),
  'turkish:unesco-gobekli': source('turkish', 'UNESCO World Heritage Centre, Göbekli Tepe', 'https://whc.unesco.org/en/list/1572/'),
  'turkish:unesco-catalhoyuk': source('turkish', 'UNESCO World Heritage Centre, Neolithic Site of Çatalhöyük', 'https://whc.unesco.org/en/list/1405/'),
  'turkish:wiki-karacadag': source('turkish', 'Türkçe Vikipedi, Karaca Dağ', wiki('tr', 'Karaca_Dağ')),
  'turkish:wiki-tuzgolu': source('turkish', 'Türkçe Vikipedi, Tuz Gölü', wiki('tr', 'Tuz_Gölü')),

  // Zagros and Iranian Plateau
  'persian:dehkhoda-kariz': source('persian', 'Dehkhoda dictionary (on Vajehyab), کاریز', dehkhoda('کاریز')),
  'persian:dehkhoda-badgir': source('persian', 'Dehkhoda dictionary (on Vajehyab), بادگیر', dehkhoda('بادگیر')),
  'persian:dehkhoda-namak': source('persian', 'Dehkhoda dictionary (on Vajehyab), نمک', dehkhoda('نمک')),
  'persian:dehkhoda-boz': source('persian', 'Dehkhoda dictionary (on Vajehyab), بز', dehkhoda('بز')),
  'persian:dehkhoda-derakht': source('persian', 'Dehkhoda dictionary (on Vajehyab), درخت', dehkhoda('درخت')),
  'persian:dehkhoda-kuh': source('persian', 'Dehkhoda dictionary (on Vajehyab), کوه', dehkhoda('کوه')),
  'persian:dehkhoda-ab': source('persian', 'Dehkhoda dictionary (on Vajehyab), آب', dehkhoda('آب')),
  'persian:wikt-hewraman': source('persian', 'Wîkîferheng (Kurdish dictionary), Hewraman', wikt('ku', 'Hewraman')),
  'persian:wikt-ciya': source('persian', 'Wîkîferheng, çiya', wikt('ku', 'çiya')),
  'persian:wikt-zozan': source('persian', 'Wîkîferheng, zozan', wikt('ku', 'zozan')),
  'persian:wikt-av': source('persian', 'Wîkîferheng, av', wikt('ku', 'av')),
  'persian:wikt-guz': source('persian', 'Wîkîferheng, gûz', wikt('ku', 'gûz')),
  'persian:wikt-nan': source('persian', 'Wîkîferheng, nan', wikt('ku', 'nan')),
  'persian:wikt-bizin': source('persian', 'Wîkîferheng, bizin', wikt('ku', 'bizin')),
  'persian:unesco-hawraman': source('persian', 'UNESCO World Heritage Centre, Cultural Landscape of Hawraman/Uramanat', 'https://whc.unesco.org/en/list/1647/'),
  'persian:gia-turquoise': source('persian', 'GIA Gems & Gemology, Persian Turquoise: the ancient treasure of Neyshabur', 'https://www.gia.edu/gems-gemology/fall-2021-persian-turquoise-ancient-treasure-neyshabur'),

  // Arabian Peninsula
  'arabian:unesco-ahsa': source('arabian', 'UNESCO World Heritage Centre (Arabic page), Al-Ahsa Oasis', 'https://whc.unesco.org/ar/list/1563/'),
  'arabian:unesco-luban': source('arabian', 'UNESCO World Heritage Centre (Arabic page), Land of Frankincense', 'https://whc.unesco.org/ar/list/1010/'),
  'arabian:unesco-aflaj': source('arabian', 'UNESCO World Heritage Centre (Arabic page), Aflaj Irrigation Systems of Oman', 'https://whc.unesco.org/ar/list/1207/'),
  'arabian:wiki-falaj': source('arabian', 'Arabic Wikipedia, فلج', wiki('ar', 'فلج')),
  'arabian:wiki-taif': source('arabian', 'Arabic Wikipedia, الطائف', wiki('ar', 'الطائف')),
  'arabian:wiki-ward': source('arabian', 'Arabic Wikipedia, ورد طائفي', wiki('ar', 'ورد_طائفي')),
  'arabian:wiki-nakhla': source('arabian', 'Arabic Wikipedia, نخيل التمر', wiki('ar', 'نخيل_التمر')),
  'arabian:wiki-samar': source('arabian', 'Arabic Wikipedia, سمر (شجرة)', wiki('ar', 'سمر_(شجرة)')),
  'arabian:wiki-jamal': source('arabian', 'Arabic Wikipedia, جمل', wiki('ar', 'جمل')),
  'arabian:aramco-kamal': source('arabian', 'AramcoWorld, The Navigator Ahmad ibn Majid', 'https://archive.aramcoworld.com/issue/200504/the.navigator.ahmad.ibn.majid.htm'),

  // Swahili Coast
  ...Object.fromEntries([['unguja', 'Unguja'], ['lamu', 'Lamu'], ['kilwa', 'Kilwa_Kisiwani'], ['mombasa', 'Mombasa'], ['jahazi', 'Jahazi']]
    .map(([slug, page]) => [`swahili:wiki-${slug}`, source('swahili', `Wikipedia ya Kiswahili, ${page.replace('_', ' ')}`, wiki('sw', page))])),
  ...Object.fromEntries(['mikoko', 'mwembe', 'tembo', 'nazi', 'karafuu', 'mashua', 'ngalawa', 'dau']
    .map((word) => [`swahili:wikt-${word}`, source('swahili', `Wiktionary ya Kiswahili, ${word}`, wikt('sw', word))])),
  'swahili:udsm-mtepe': source('swahili', 'Olali, "The death of Mtepe and subsequent rise of Jahazi", journal Kiswahili, University of Dar es Salaam (abstract)', 'https://journals.udsm.ac.tz/index.php/kiswahili/article/view/6103'),

  // Yunnan
  'chinese:jinghong-30': source('chinese', 'The Paper, report on 30 years of Jinghong city (景洪撤县设市30周年)', 'https://m.thepaper.cn/newsDetail_forward_25766000'),
  'chinese:banna-publicity': source('chinese', 'Xishuangbanna Prefecture Publicity Department account on The Paper (走进云南-西双版纳篇)', 'https://m.thepaper.cn/newsDetail_forward_19869539'),
  'chinese:jingmai-thepaper': source('chinese', 'The Paper government account, 景迈山行 (place-name note)', 'https://www.thepaper.cn/newsDetail_forward_21123054'),
  'chinese:unesco-jingmai': source('chinese', 'UNESCO World Heritage Centre (Chinese text), Old Tea Forests of the Jingmai Mountain', 'https://whc.unesco.org/zh/list/1665/'),
  'chinese:yang-lijiang': source('chinese', 'Yang Fuquan, memories of Lijiang old town on the tea-horse road (杨福泉), Aisixiang', 'https://www.aisixiang.com/data/39590.html'),
});

/**
 * A name an opened source states. `sources` are ids without the pack prefix;
 * `also` rows are [name, language, note].
 */
const name = (regionId) => (id, kind, localName, romanized, language, meaning, sources, extra = {}) => Object.freeze({
  id: `${regionId}-${id}`,
  kind,
  regionId,
  localName,
  romanized,
  language,
  meaning,
  pronunciation: extra.pronunciation ?? null,
  ipa: extra.ipa ?? null,
  scientificName: extra.scientificName ?? null,
  alsoKnownAs: Object.freeze((extra.also ?? []).map(([other, lang, note]) => Object.freeze({ name: other, language: lang, note }))),
  sourceIds: Object.freeze(sources.map((s) => `${regionId}:${s}`)),
  verified: 'source',
  nativeCheck: 'pending',
  audioKey: null,
  artLabelKey: null,
});

const tr = name('turkish');
const fa = name('persian');
const ar = name('arabian');
const sw = name('swahili');
const zh = name('chinese');

const ENTRIES = [
  // ── Anatolia ─────────────────────────────────────────────────────────────
  tr('gobekli-tepe', 'place', 'Göbekli Tepe', 'Göbekli Tepe', 'tr', null, ['unesco-gobekli']),
  tr('catalhoyuk', 'place', 'Çatalhöyük', 'Çatalhöyük', 'tr', null, ['unesco-catalhoyuk']),
  tr('karacadag', 'place', 'Karacadağ', 'Karacadağ', 'tr', null, ['wiki-karacadag']),
  tr('tuz-golu', 'place', 'Tuz Gölü', 'Tuz Gölü', 'tr', null, ['wiki-tuzgolu']),
  tr('bugday', 'plant', 'buğday', 'buğday', 'tr', 'Wheat.', ['tdk-bugday'], { scientificName: 'Triticum' }),
  tr('arpa', 'plant', 'arpa', 'arpa', 'tr', 'Barley.', ['tdk-arpa'], { scientificName: 'Hordeum vulgare' }),
  tr('at', 'animal', 'at', 'at', 'tr', 'Horse.', ['tdk-at'], { scientificName: 'Equus caballus' }),
  tr('koyun', 'animal', 'koyun', 'koyun', 'tr', 'Sheep.', ['tdk-koyun'], { scientificName: 'Ovis aries' }),
  tr('keci', 'animal', 'keçi', 'keçi', 'tr', 'Goat.', ['tdk-keci'], { scientificName: 'Capra hircus' }),
  tr('kus', 'animal', 'kuş', 'kuş', 'tr', 'Bird.', ['tdk-kus']),
  tr('cay', 'food', 'çay', 'çay', 'tr', 'Tea: the leaf and the drink made from it.', ['tdk-cay']),
  tr('salep', 'food', 'salep', 'salep', 'tr', 'A hot drink, and the white powder of orchid roots it is made from.', ['tdk-salep'], { pronunciation: 'sa:lep' }),
  tr('tuz', 'food', 'tuz', 'tuz', 'tr', 'Salt.', ['tdk-tuz']),
  tr('ekmek', 'food', 'ekmek', 'ekmek', 'tr', 'Bread.', ['tdk-ekmek']),
  tr('orak', 'tool', 'orak', 'orak', 'tr', 'A sickle, a curved blade for cutting crops.', ['tdk-orak']),
  tr('saban', 'tool', 'saban', 'saban', 'tr', 'A plough pulled by animals.', ['tdk-saban']),
  tr('degirmen', 'tool', 'değirmen', 'değirmen', 'tr', 'A mill that grinds grain.', ['tdk-degirmen']),

  // ── Zagros and Iranian Plateau ───────────────────────────────────────────
  fa('hawraman', 'place', 'Hewraman', 'Hewraman', 'ku', 'A Kurdish mountain region, in Iran and Iraq, where Hawrami is spoken.', ['wikt-hewraman', 'unesco-hawraman'], {
    also: [
      ['Hawraman', 'und', 'The spelling on the World Heritage list.'],
      ['Uramanat', 'und', 'Also written this way on the World Heritage list.'],
    ],
  }),
  fa('neyshabur', 'place', 'Neyshabur', 'Neyshabur', 'fa', null, ['gia-turquoise']),
  fa('kuh', 'place', 'کوه', 'kuh', 'fa', 'Mountain.', ['dehkhoda-kuh']),
  fa('ciya', 'place', 'çiya', 'çiya', 'ku', 'Mountain.', ['wikt-ciya']),
  fa('zozan', 'place', 'zozan', 'zozan', 'ku', 'Cool mountain pastures where herding families move for the summer.', ['wikt-zozan']),
  fa('derakht', 'plant', 'درخت', 'derakht', 'fa', 'Tree.', ['dehkhoda-derakht']),
  fa('guz', 'plant', 'gûz', 'gûz', 'ku', 'Walnut: the tree and its nut.', ['wikt-guz']),
  fa('boz', 'animal', 'بز', 'boz', 'fa', 'Goat.', ['dehkhoda-boz']),
  fa('bizin', 'animal', 'bizin', 'bizin', 'ku', 'Goat.', ['wikt-bizin']),
  fa('ab', 'food', 'آب', 'aab', 'fa', 'Water.', ['dehkhoda-ab']),
  fa('av', 'food', 'av', 'av', 'ku', 'Water.', ['wikt-av']),
  fa('namak', 'food', 'نمک', 'namak', 'fa', 'Salt.', ['dehkhoda-namak']),
  fa('nan', 'food', 'nan', 'nan', 'ku', 'Bread.', ['wikt-nan']),
  fa('kariz', 'tool', 'کاریز', 'kariz', 'fa', 'A channel that carries water under the ground from well to well.', ['dehkhoda-kariz'], {
    also: [['قنات', 'ar', 'Qanat, the name the dictionary gives in Arabic.']],
  }),
  fa('badgir', 'tool', 'بادگیر', 'badgir', 'fa', 'An opening or tower on a house that catches the wind.', ['dehkhoda-badgir']),

  // ── Arabian Peninsula ────────────────────────────────────────────────────
  ar('ahsa', 'place', 'الأحساء', 'Al-Ahsa', 'ar', null, ['unesco-ahsa']),
  ar('taif', 'place', 'الطائف', 'Taif', 'ar', null, ['wiki-taif']),
  ar('nakhla', 'plant', 'نخلة', 'nakhla', 'ar', 'Date palm.', ['wiki-nakhla'], { scientificName: 'Phoenix dactylifera' }),
  ar('samar', 'plant', 'سمر', 'samar', 'ar', 'A twisted kind of acacia tree.', ['wiki-samar'], { scientificName: 'Acacia tortilis' }),
  ar('ward-taifi', 'plant', 'الورد الطائفي', "al-ward al-ta'ifi", 'ar', 'The rose of Taif.', ['wiki-ward'], { scientificName: 'Rosa damascena' }),
  ar('jamal', 'animal', 'جمل', 'jamal', 'ar', 'Camel.', ['wiki-jamal'], { scientificName: 'Camelus' }),
  ar('luban', 'plant', 'اللبان', 'al-luban', 'ar', 'Frankincense. Its trees grow in Wadi Dawkah, in Oman.', ['unesco-luban']),
  ar('falaj', 'tool', 'فلج', 'falaj', 'ar', 'A channel that carries water to farms by its own natural flow.', ['wiki-falaj', 'unesco-aflaj'], {
    also: [['أفلاج', 'ar', 'Aflaj, the word for more than one.']],
  }),
  ar('kamal', 'tool', 'kamal', 'kamal', 'ar', 'A small wooden card on a knotted cord, used to steer by the Pole Star.', ['aramco-kamal']),

  // ── Swahili Coast ────────────────────────────────────────────────────────
  sw('unguja', 'place', 'Unguja', 'Unguja', 'sw', 'The biggest island of the Zanzibar islands.', ['wiki-unguja']),
  sw('lamu', 'place', 'Lamu', 'Lamu', 'sw', null, ['wiki-lamu']),
  sw('kilwa-kisiwani', 'place', 'Kilwa Kisiwani', 'Kilwa Kisiwani', 'sw', null, ['wiki-kilwa']),
  sw('mombasa', 'place', 'Mombasa', 'Mombasa', 'sw', null, ['wiki-mombasa']),
  sw('mikoko', 'plant', 'mikoko', 'mikoko', 'sw', 'Mangroves, trees that grow in salty water by the shore.', ['wikt-mikoko']),
  sw('mwembe', 'plant', 'mwembe', 'mwembe', 'sw', 'Mango tree.', ['wikt-mwembe']),
  sw('tembo', 'animal', 'tembo', 'tembo', 'sw', 'Elephant.', ['wikt-tembo'], {
    also: [['ndovu', 'sw', 'Another Swahili word for elephant.']],
  }),
  sw('nazi', 'food', 'nazi', 'nazi', 'sw', 'Coconut.', ['wikt-nazi']),
  sw('karafuu', 'food', 'karafuu', 'karafuu', 'sw', 'Cloves, the dried flower buds used as a spice.', ['wikt-karafuu']),
  sw('mtepe', 'tool', 'mtepe', 'mtepe', 'sw', 'An old kind of boat built without nails.', ['udsm-mtepe']),
  sw('jahazi', 'tool', 'jahazi', 'jahazi', 'sw', 'A sailing boat that carries people and cargo.', ['wiki-jahazi']),
  sw('mashua', 'tool', 'mashua', 'mashua', 'sw', 'A boat that carries people or things on the water.', ['wikt-mashua']),
  sw('ngalawa', 'tool', 'ngalawa', 'ngalawa', 'sw', 'A small sea canoe with a float at each side.', ['wikt-ngalawa']),
  sw('dau', 'tool', 'dau', 'dau', 'sw', 'A boat used for catching fish.', ['wikt-dau']),

  // ── Yunnan ───────────────────────────────────────────────────────────────
  zh('xishuangbanna', 'place', '西双版纳', 'Xishuangbanna', 'zh-cmn', 'A name from Dai history: twelve areas, written in Chinese as "twelve thousand fields".', ['banna-publicity'], {
    also: [['勐巴拉娜西', 'und', 'An old name, meaning a wonderful and happy land.']],
  }),
  zh('jinghong', 'place', '景洪', 'Jinghong', 'zh-cmn', 'In the Dai language, the city of dawn.', ['jinghong-30']),
  zh('jingmai', 'place', '景迈', 'Jingmai', 'zh-cmn', 'From Dai words: the new village, where people came to live.', ['jingmai-thepaper', 'unesco-jingmai']),
  zh('igu-dui', 'place', '衣古堆', 'Yigudui', 'und', 'The Naxi name for Lijiang: the land in the bend of the river.', ['yang-lijiang']),
  zh('igu-zhi', 'place', '衣古芝', 'Yiguzhi', 'und', 'An early Naxi name for Lijiang old town: the market of the land in the river bend.', ['yang-lijiang']),
  zh('gu-cha-shu', 'plant', '古茶树', 'gǔ cháshù', 'zh-cmn', 'Old tea trees.', ['unesco-jingmai']),
  zh('cha', 'food', '茶', 'chá', 'zh-cmn', 'Tea.', ['unesco-jingmai']),
];

export const AFRO_ASIA_NAMES = Object.freeze(
  Object.fromEntries(ENTRIES.map((entry) => [entry.id, entry])),
);
