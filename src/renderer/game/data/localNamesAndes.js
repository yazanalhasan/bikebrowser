/**
 * Local names for the Andes (card #405, rulings #391-#394), in Quechua and
 * Aymara, with the sources that were opened for them. Source notes and the
 * unverified list are in docs/regions/andes-local-names.md.
 *
 * Same record shape as data/localNames.js (card #398), kept in its own file
 * and not yet merged into LOCAL_NAMES. Where an id here matches an id there,
 * this record is the one with the sources.
 *
 * `language` 'und' means the source does not say which language the name is.
 * `meaning` is a plain-English shortening of the source; null where no opened
 * source gives one. No pronunciation was found, so none is claimed. Every
 * record is nativeCheck 'pending'.
 */

const OPENED = '2026-12-25';
const source = (title, url) => Object.freeze({ pack: 'andes', title, url, opened: OPENED });

export const ANDES_NAME_SOURCES = Object.freeze({
  'andes:ddc-glosario': source('Dirección Desconcentrada de Cultura de Cusco, Material lingüístico Quechua, glosario básico', 'https://www.culturacusco.gob.pe/wp-content/uploads/2025/07/Material_linguistico_QUECHUA_GLOSARIO_BASICO.pdf'),
  'andes:ddc-chakitaklla': source('Dirección Desconcentrada de Cultura de Cusco, Tecnologías de desarrollo Inka (Museo Chakitaklla catalogue)', 'https://museogarcilaso.culturacusco.gob.pe/mediaelement/pdf/catalogos/2017/CAT%C3%81LOGO%20TECNOLOG%C3%8DAS%20DE%20DESARROLLO%20INKA.pdf'),
  'andes:cea-glosario': source('Consejo Educativo Aymara (CEA), Semillero de palabras, glosario pedagógico aymara (La Paz, 2020)', 'https://cemse.edu.bo/wp-content/uploads/cartillas/GLOSARIO_AYMARA_FIN.pdf'),
  'andes:minam-acora': source('Ministerio del Ambiente, Las cartas de Marcelina: saberes de las comunidades de Ácora, Puno (2023)', 'https://sinia.minam.gob.pe/sites/default/files/archivos/public/docs/Las%20cartas%20de%20Marcelina.%20Saberes%20y%20pr%C3%A1cticas%20ancestrales%20para%20la%20crianza%20de%20la%20agrobiodiversidad.%20Compendio%20de%20saberes%20Puno.pdf'),
  'andes:bcp-yachaykuna': source('Biblioteca del Congreso del Perú, Yachaykuna: aprendamos quechua juntos (2025)', 'https://www3.congreso.gob.pe/Docs/biblioteca/files/c_intercultural/YACHAYKUNA.pdf'),
  'andes:bcp-kirkinchu': source('Biblioteca del Congreso del Perú, Raíces con el Kirkinchu (Quechua chanka, 2026)', 'https://www3.congreso.gob.pe/Docs/biblioteca/files/c_intercultural/kirkinchu.pdf'),
  'andes:unesco-qeswachaka': source('UNESCO, Q\'eswachaka bridge renewal', 'https://ich.unesco.org/en/RL/knowledge-skills-and-rituals-related-to-the-annual-renewal-of-the-q-eswachaka-bridge-00594'),
  'andes:qhapaq-nan': source('Chirinos and Borba, Qhapaq Ñan, patrimonio vivo (Proyecto Qhapaq Ñan, Ministry of Culture site)', 'https://qhapaqnan.cultura.pe/sites/default/files/articulos/Qhapaq%20%C3%91an%20-%20Patrimonio%20Vivo.pdf'),
  'andes:hms-huayrachina': source('Cohen, Van Buren, Mills and Rehren, Current silver smelting in the Bolivian Andes, Historical Metallurgy 44(2), 2010', 'https://hmsjournal.org/index.php/home/article/download/155/151'),
});

/** A name an opened source states; `sources` are ids without the pack prefix. */
const name = (id, kind, localName, language, meaning, sources, alsoKnownAs = []) => Object.freeze({
  id: `andes-${id}`,
  kind,
  regionId: 'andes',
  localName,
  romanized: localName,
  language,
  meaning,
  pronunciation: null,
  ipa: null,
  scientificName: null,
  alsoKnownAs: Object.freeze(alsoKnownAs.map(([other, lang, note]) => Object.freeze({ name: other, language: lang, note }))),
  sourceIds: Object.freeze(sources.map((s) => `andes:${s}`)),
  verified: 'source',
  nativeCheck: 'pending',
  audioKey: null,
  artLabelKey: null,
});

const ENTRIES = [
  // places
  name('qusqu', 'place', 'Qusqu', 'qu', 'The city that was the capital of Tawantinsuyu.', ['ddc-glosario']),
  name('qhapaq-nan', 'place', 'Qhapaq Ñan', 'qu', 'In Quechua, the road of the Inca, or of the lord.', ['qhapaq-nan']),
  name('qeswachaka', 'place', 'Q\'eswachaka', 'und', null, ['unesco-qeswachaka']),
  name('urqu', 'place', 'Urqu', 'qu', 'A hill or mountain.', ['ddc-glosario']),
  name('qullu', 'place', 'Qullu', 'ay', 'A hill.', ['cea-glosario']),
  name('quta', 'place', 'Quta', 'ay', 'A lake.', ['cea-glosario']),
  // plants
  name('sara', 'plant', 'Sara', 'qu', 'Maize.', ['ddc-glosario']),
  name('ayara', 'plant', 'Ayara', 'qu', 'Wild quinoa.', ['ddc-glosario']),
  name('jupha', 'plant', 'Jupha', 'ay', 'Quinoa.', ['cea-glosario'], [['juyra', 'ay', 'Another Aymara word for quinoa in the same glossary.'], ['jiwra', 'und', 'From the Ácora document, not the glossary: the word its communities use at quinoa harvest.']]),
  name('kita-apilla', 'plant', 'K\'ita apilla', 'ay', 'Wild oca, a root crop growing on the hills.', ['minam-acora']),
  name('muna', 'plant', 'Muña', 'ay', 'A sweet-smelling mint plant.', ['cea-glosario'], [['q\'uwa', 'ay', 'Another name in the same glossary.']]),
  name('iru-wichhu', 'plant', 'Iru wichhu', 'ay', 'A tough wild grass.', ['cea-glosario']),
  name('tutura', 'plant', 'Tutura', 'ay', 'Totora, the reed by the water.', ['cea-glosario']),
  // animals
  name('kuntur', 'animal', 'Kuntur', 'qu', 'The condor.', ['ddc-glosario', 'bcp-kirkinchu']),
  name('llama', 'animal', 'Llama', 'qu', 'The llama.', ['ddc-glosario']),
  name('paqucha', 'animal', 'Paqucha', 'qu', 'The alpaca.', ['ddc-glosario']),
  name('wikuna', 'animal', 'Wik\'uña', 'qu', 'The vicuña.', ['ddc-glosario']),
  name('wiskacha', 'animal', 'Wisk\'acha', 'qu', 'The vizcacha, a furry mountain animal.', ['ddc-glosario']),
  name('atuq', 'animal', 'Atuq', 'qu', 'The fox.', ['ddc-glosario', 'bcp-yachaykuna']),
  name('ukuku', 'animal', 'Ukuku', 'qu', 'The bear.', ['ddc-glosario', 'bcp-yachaykuna']),
  name('quwi', 'animal', 'Quwi', 'qu', 'The guinea pig.', ['ddc-glosario', 'bcp-yachaykuna']),
  name('taruka', 'animal', 'Taruka', 'qu', 'A deer.', ['ddc-glosario']),
  name('qinti', 'animal', 'Q\'inti', 'qu', 'The hummingbird.', ['ddc-glosario']),
  name('hampatu', 'animal', 'Hamp\'atu', 'qu', 'The toad.', ['ddc-glosario']),
  name('pariwana', 'animal', 'Pariwana', 'qu', 'The flamingo.', ['ddc-glosario', 'cea-glosario'], [['parina', 'ay', 'The Aymara glossary gives this name beside pariwana.']]),
  name('allpachu', 'animal', 'Allpachu', 'ay', 'The alpaca.', ['cea-glosario']),
  name('mallku', 'animal', 'Mallku', 'ay', 'The condor. The word is also the title of a community’s highest leader.', ['cea-glosario']),
  name('uthurunku', 'animal', 'Uthurunku', 'ay', 'The puma, or a wild cat.', ['cea-glosario'], [['titi', 'ay', 'Another name in the same glossary.']]),
  name('jampatu', 'animal', 'Jamp\'atu', 'ay', 'The toad.', ['cea-glosario']),
  name('anu', 'animal', 'Anu', 'ay', 'The dog.', ['cea-glosario']),
  // foods
  name('chuno', 'food', 'Ch\'uñu', 'qu', 'Chuño, a food made from potatoes.', ['ddc-glosario']),
  name('charki', 'food', 'Ch\'arki', 'qu', 'Meat salted and dried in the sun.', ['ddc-glosario']),
  name('wathiya', 'food', 'Wathiya', 'qu', 'Potatoes and other tubers cooked in a small oven.', ['ddc-glosario']),
  name('qachu-chuno', 'food', 'Qachu chuño', 'ay', 'New chuño.', ['minam-acora']),
  name('tanta-ay', 'food', 'T\'ant\'a', 'ay', 'Bread.', ['cea-glosario']),
  name('amka', 'food', 'Amka', 'ay', 'A tuber, such as the potato.', ['cea-glosario']),
  // tools
  name('chakitaklla', 'tool', 'Chakitaklla', 'qu', 'A foot plough for turning soil.', ['ddc-chakitaklla', 'ddc-glosario'], [['chaki taklla', 'qu', 'The Cusco glossary writes it this way.']]),
  name('allachu', 'tool', 'Allachu', 'und', 'A hand tool for weeding and for digging up tubers.', ['ddc-chakitaklla']),
  name('waqtana', 'tool', 'Waqtana', 'qu', 'A tool for knocking grain loose by hitting it.', ['ddc-chakitaklla', 'ddc-glosario']),
  name('yupana', 'tool', 'Yupana', 'qu', 'A counting tool, used like a calculator.', ['ddc-chakitaklla', 'ddc-glosario']),
  name('awana', 'tool', 'Awana', 'qu', 'A loom for weaving.', ['ddc-glosario']),
  name('huayrachina', 'tool', 'huayrachina', 'qu', 'From the Quechua huayra, wind: a small furnace that the wind blows through.', ['hms-huayrachina']),
  name('lijuana', 'tool', 'Lijuana', 'ay', 'A pick-like tool for heaping soil around plants.', ['minam-acora']),
  name('qhuna', 'tool', 'Qhuna', 'ay', 'A stone mill for grinding.', ['cea-glosario']),
  name('walsa', 'tool', 'Walsa', 'ay', 'A boat or raft made of totora reed.', ['cea-glosario'], [['wampu', 'ay', 'Another name in the same glossary.']]),
];

export const ANDES_NAMES = Object.freeze(
  Object.fromEntries(ENTRIES.map((r) => [r.id, r])),
);
