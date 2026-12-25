/**
 * Mexico & Andes guides, their lines and the story beats (boards #509, #258).
 *
 * Owner 2026-12-25 (#505): named guides are wanted. Two are invented people;
 * Manco Cápac is a figure from Inca legend and is told as a story, never as
 * history. Phrases are keys into the region data (languages.js holds the
 * words), so no Quechua or Spanish is typed twice. Every Quechua and Spanish
 * line still needs a native speaker's check. No real person is drawn or
 * voiced.
 *
 * Pure data, no Phaser.
 */

const LEGEND_SOURCE = 'https://en.wikipedia.org/wiki/Mama_Ocllo';

export const ANDES_GUIDES = Object.freeze([
  Object.freeze({
    role: 'legend_guide', name: 'Manco Cápac', real: false, legend: true,
    why: 'The owner named him as legend mentor: the story of where the road people began, told at Lake Titicaca. Historians are not sure he lived, so the game calls it a story.',
    sources: Object.freeze([LEGEND_SOURCE, 'https://en.wikipedia.org/wiki/Manco_C%C3%A1pac']),
    lines: Object.freeze({
      greeting: 'greeting_quechua', thanks: 'thanks_quechua', help: 'help_quechua',
    }),
    story: 'This is a very old Inca story. Manco Cápac and Mama Ocllo came up out of Lake Titicaca with a golden rod from the Sun, Inti. Where the rod sank into the ground, they built the city of Cusco.',
  }),
  Object.freeze({
    role: 'altitude_guide', name: 'Sumaq', real: false,
    why: 'An invented neighbor who looks after the road and its batteries.',
    sources: Object.freeze([]),
    lines: Object.freeze({
      greeting: 'greeting_spanish', thanks: 'thanks_quechua', help: 'help_quechua',
    }),
    story: 'I keep the road open. Up here a battery does not take you as far as it does at home. Check your range before you go.',
  }),
  Object.freeze({
    role: 'counting_guide', name: 'Illari', real: false,
    why: 'An invented neighbor who counts sacks and jars at the cooperative.',
    sources: Object.freeze([]),
    lines: Object.freeze({
      greeting: 'greeting_quechua', thanks: 'thanks_spanish', help: 'help_quechua',
    }),
    story: 'I count what comes in and what goes out. Count with me in Quechua!',
  }),
]);

export const GUIDE_BY_ROLE = Object.freeze(Object.fromEntries(ANDES_GUIDES.map((g) => [g.role, g])));

/** One beat for each sibling when a region quest is finished. */
export const STORY_BEATS = Object.freeze({
  andes_altitude: Object.freeze({
    zuzu: 'Thin air, cold and hills all ask more of my battery. Now I plan before I ride.',
    jamilla: 'I will watch how the llamas take the hill. They do not hurry up here either.',
  }),
  andes_counting: Object.freeze({
    zuzu: 'Huk, iskay, kinsa. I can count my spare parts in Quechua now.',
    jamilla: 'Next time I count the herd, I will try it too.',
  }),
  andes_repair: Object.freeze({
    zuzu: 'One strand was weak. Many strands twisted together hold the whole crate.',
    jamilla: 'People here spin wool into cord. The animals give the fibre, and we say thank you.',
  }),
  husbandry_andes_llama: Object.freeze({
    zuzu: 'My legs lose push up high, just like on your chart. That is why the motor works harder there.',
    jamilla: 'So we pack lighter for the high path, and let the llamas take their time.',
  }),
});
