/**
 * Local names for Palestine (card #404, rulings #391-#394), with the sources
 * that were opened for them. Source notes and the unverified list are in
 * docs/regions/palestine.md.
 *
 * Same record shape as data/localNames.js (card #398). Kept in its own file
 * until #398 is merged; `palestine` is not yet a region id in regions.js.
 *
 * `localName` is in Arabic script only where an opened source writes it that
 * way. `romanized` is the source's own Latin spelling; where no opened source
 * gives one it repeats `localName`. No pronunciation was found, so none is
 * claimed. Every record is nativeCheck 'pending'.
 */

const OPENED = '2026-12-25';
const source = (title, url) => Object.freeze({ pack: 'palestine', title, url, opened: OPENED });

export const PALESTINE_NAME_SOURCES = Object.freeze({
  'palestine:pmnh-flora': source('Palestine Museum of Natural History, flora list', 'https://www.palestinenature.org/botanical-garden/PMNH-Flora-List.pdf'),
  'palestine:arqoub': source('Palestine Institute for Biodiversity and Sustainability, Al-Arqoub book', 'https://www.palestinenature.org/conservation/Al-Arqoub-Book.pdf'),
  'palestine:chm-sunbird': source('State of Palestine, biodiversity clearing-house, Palestine sunbird', 'https://ps.chm-cbd.net/ar/node/593'),
  'palestine:raya-gazelle': source('Raya Media Network, Environment Quality Authority returns two gazelles', 'https://www.raya.ps/news/1152238.html'),
  'palestine:olive': source('Maissoun Sharkawi, Introducing Olive Culture in Palestine (2019)', 'https://bethlehem.edu/wp-content/uploads/2021/01/Synthesis-Olive-Tree_FINAL-VERSION.pdf'),
  'palestine:tabun': source('Al Jazeera (Arabic), the story of tabun bread', 'https://www.aljazeera.net/lifestyle/2019/10/1/%D9%81%D9%84%D8%B3%D8%B7%D9%8A%D9%86-%D8%AD%D9%83%D8%A7%D9%8A%D8%A9-%D8%AE%D8%A8%D8%B2-%D8%A7%D9%84%D8%B7%D8%A7%D8%A8%D9%88%D9%86'),
  'palestine:maqluba': source('Jerusalem Story, lexicon: Maqluba', 'https://www.jerusalemstory.com/en/lexicon/maqluba'),
  'palestine:kaak': source('UNESCO, Ka’ak Al-Quds', 'https://ich.unesco.org/en/RL/ka-ak-al-quds-jerusalem-sesame-bread-02277'),
  'palestine:battir': source('UNESCO, Land of Olives and Vines, Battir (Arabic text)', 'https://whc.unesco.org/ar/list/1492'),
  'palestine:battir-eval': source('UNESCO document 152796, evaluation of Battir', 'https://whc.unesco.org/document/152796'),
  'palestine:jericho': source('UNESCO, Ancient Jericho/Tell es-Sultan', 'https://whc.unesco.org/en/list/1687'),
  'palestine:hisham': source('State of Palestine tentative list, Hisham’s Palace/Khirbet al-Mafjar', 'https://whc.unesco.org/en/tentativelists/6546/'),
  'palestine:hebron': source('UNESCO, Hebron/Al-Khalil Old Town', 'https://whc.unesco.org/en/list/1565'),
  'palestine:bethlehem': source('UNESCO, Church of the Nativity, Bethlehem (Arabic text)', 'https://whc.unesco.org/en/list/1433'),
  'palestine:umm-amer': source('UNESCO, Saint Hilarion Monastery/Tell Umm Amer', 'https://whc.unesco.org/en/list/1749'),
  'palestine:gerizim': source('State of Palestine tentative list, Mount Gerizim and the Samaritans', 'https://whc.unesco.org/en/tentativelists/5706/'),
  'palestine:natuf': source('State of Palestine tentative list, Wadi Natuf and Shuqba Cave', 'https://whc.unesco.org/en/tentativelists/5712/'),
  'palestine:throne': source('State of Palestine tentative list, Throne Villages', 'https://whc.unesco.org/en/tentativelists/5717/'),
  'palestine:anthedon': source('State of Palestine tentative list, Anthedon Harbour', 'https://whc.unesco.org/en/tentativelists/5719/'),
  'palestine:rihan': source('State of Palestine tentative list, Umm Al-Rihan forest', 'https://whc.unesco.org/en/tentativelists/5721/'),
  'palestine:maghtas': source('State of Palestine tentative list, Eshria’a (Al-Maghtas)', 'https://whc.unesco.org/en/tentativelists/6155/'),
});

/** An entry an opened source states; `sources` are ids without the pack prefix. */
const name = (id, kind, localName, sources, extra = {}) => Object.freeze({
  id: `palestine-${id}`,
  kind,
  regionId: 'palestine',
  localName,
  romanized: extra.romanized ?? localName,
  language: extra.language ?? 'ar',
  meaning: extra.meaning ?? null,
  pronunciation: null,
  ipa: null,
  scientificName: extra.scientificName ?? null,
  alsoKnownAs: Object.freeze((extra.alsoKnownAs ?? []).map((n) => Object.freeze(n))),
  sourceIds: Object.freeze(sources.map((s) => `palestine:${s}`)),
  verified: 'source',
  nativeCheck: 'pending',
  audioKey: null,
  artLabelKey: null,
});

const english = (n) => ({ name: n, language: 'en', note: 'The name often used in English.' });
const plant = (id, localName, scientificName) => name(id, 'plant', localName, ['pmnh-flora'], { scientificName });

const ENTRIES = [
  // ── Places and place words ───────────────────────────────────────────────
  name('al-quds', 'place', 'القدس', ['battir', 'kaak'], { romanized: 'al-Quds', alsoKnownAs: [english('Jerusalem')] }),
  name('nablus', 'place', 'نابلس', ['battir', 'gerizim'], { romanized: 'Nablus' }),
  name('al-khalil', 'place', 'الخليل', ['battir', 'hebron'], { romanized: 'Al-Khalil', alsoKnownAs: [english('Hebron')] }),
  name('bayt-lahm', 'place', 'بيت لحم', ['bethlehem'], { alsoKnownAs: [english('Bethlehem')] }),
  name('battir', 'place', 'بتير', ['battir', 'battir-eval'], { romanized: 'Battir' }),
  name('ariha', 'place', 'أريحا', ['jericho', 'hisham'], { romanized: 'Ariha', alsoKnownAs: [english('Jericho')] }),
  name('tell-es-sultan', 'place', 'تل السلطان', ['jericho'], {
    romanized: 'Tell es-Sultan',
    meaning: 'A tell is a mound. This one holds traces of very old human life.',
  }),
  name('ain-es-sultan', 'place', 'عين السلطان', ['jericho'], {
    romanized: '‘Ain es-Sultan',
    meaning: 'The Sultan’s spring, a spring that runs all year.',
  }),
  name('tell-umm-amer', 'place', 'تل أم عامر', ['umm-amer'], { romanized: 'Tell Umm Amer' }),
  name('nuseirat', 'place', 'النصيرات', ['umm-amer'], { romanized: 'An-Nuseirat' }),
  name('khirbet-al-mafjar', 'place', 'Khirbet al-Mafjar', ['hisham'], { alsoKnownAs: [english('Hisham’s Palace')] }),
  name('jebel-et-tor', 'place', 'Jebel et-Tor', ['gerizim'], { alsoKnownAs: [english('Mount Gerizim')] }),
  name('tell-balata', 'place', 'Tell Balata', ['gerizim']),
  name('sebastia', 'place', 'Sebastia', ['throne'], { language: 'und' }),
  name('wadi-natuf', 'place', 'Wadi Natuf', ['natuf']),
  name('shuqba', 'place', 'Shuqba', ['natuf']),
  name('blakhiyeh', 'place', 'Blakhiyeh', ['anthedon'], {
    language: 'und',
    alsoKnownAs: [{ name: 'Anthedon', language: 'und', note: 'An older name of this harbour town.' }],
  }),
  name('umm-al-rihan', 'place', 'Umm Al-Rihan', ['rihan']),
  name('al-maghtas', 'place', 'Al-Maghtas', ['maghtas']),
  name('widian', 'place', 'وديان', ['battir', 'battir-eval'], { romanized: 'widian', meaning: 'Valleys where people farm.' }),
  name('manatir', 'place', 'manatir', ['battir-eval'], { meaning: 'Stone watchtowers built to guard farm land.' }),
  name('khirba', 'place', 'khirba', ['olive'], { meaning: 'The remains of an older place. More than one are khirab.' }),

  // ── Plants ───────────────────────────────────────────────────────────────
  plant('zaytun', 'زيتون', 'Olea europaea'),
  plant('inab', 'عنب', 'Vitis vinifera'),
  plant('tin', 'تين', 'Ficus carica'),
  plant('lawz', 'لوز', 'Amygdalus communis'),
  plant('kharrub', 'خروب', 'Ceratonia siliqua'),
  plant('zarur', 'زعرور أصفر', 'Crataegus aronia'),
  plant('sindyan', 'سنديان', 'Quercus calliprinos'),
  plant('zaatar-barri', 'زعتر بري', 'Coridothymus capitatus'),
  plant('maramiya', 'ميرمية اغريقية', 'Salvia fruticosa'),
  plant('khubbayza', 'خبيزة برية', 'Malva sylvestris'),
  plant('luf', 'لوف فلسطيني', 'Arum palaestinum'),
  plant('hannun', 'شقائق النعمان', 'Anemone coronaria'),
  plant('susan-faqqua', 'سوسن فقوعة', 'Iris haynei'),
  plant('susan-nablus', 'سوسن نابلس', 'Iris lortetii'),
  plant('zaatamman', 'زعتيمان', 'Thymbra spicata'),
  name('zaytun-rumi', 'plant', 'zeitūn rumi', ['olive'], {
    language: 'ar-apc',
    meaning: '“Roman olives”: what villagers call very old olive trees.',
  }),
  name('zaytun-barri', 'plant', 'zeitūn barrī', ['olive'], {
    language: 'ar-apc',
    meaning: 'The wild olive, ancestor of the olive trees people grow.',
  }),

  // ── Animals ──────────────────────────────────────────────────────────────
  name('sunbird', 'animal', 'طائر الشمس الفلسطيني', ['chm-sunbird', 'arqoub'], {
    meaning: 'The Palestinian sun bird.',
    scientificName: 'Cinnyris osea',
  }),
  name('gazelle', 'animal', 'غزال الجبل الفلسطيني', ['raya-gazelle', 'arqoub'], {
    meaning: 'The Palestinian mountain gazelle.',
    scientificName: 'Gazella gazella',
  }),

  // ── Foods ────────────────────────────────────────────────────────────────
  name('zeit-zaytun', 'food', 'zeit al-zaytūn', ['olive'], { meaning: 'Olive oil.' }),
  name('maqluba', 'food', 'maqluba', ['maqluba'], { meaning: '“Upside down”: the pot is flipped over to serve it.' }),
  name('kaak-al-quds', 'food', 'Ka’ak Al-Quds', ['kaak'], { meaning: 'A sesame bread of al-Quds (Jerusalem).' }),

  // ── Tools ────────────────────────────────────────────────────────────────
  name('tabun', 'tool', 'طابون', ['tabun'], { meaning: 'A clay oven for baking bread.' }),
];

export const PALESTINE_NAMES = Object.freeze(Object.fromEntries(ENTRIES.map((e) => [e.id, e])));
