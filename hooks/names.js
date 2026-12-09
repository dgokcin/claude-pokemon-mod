import { BASE_FORM } from './evolutions.js'
import { MOVES, SPECIES, TYPES } from './locales/names-fr.js'
import { S } from './state.js'

// How a mon's key reads in messages: "nidoran_female" is "Nidoran♀", "abra" is "Abra",
// a gendered sprite like "heracross_male" reads as its species, "Heracross", and in
// French "charmander" is "Salamèche"
const DISPLAY_NAMES = {
  nidoran_female: 'Nidoran♀',
  nidoran_male: 'Nidoran♂',
  mrmime: 'Mr. Mime',
  farfetchd: "Farfetch'd",
  hooh: 'Ho-Oh',
  mimejr: 'Mime Jr.',
  porygonz: 'Porygon-Z',
  unown_exclamation: 'Unown !',
  unown_question: 'Unown ?',
}

// A name with "a" or "an" before it: "a Fire Stone", "an Ice Stone"
export const withArticle = (name) => (/^[AEIOU]/i.test(name) ? 'an ' : 'a ') + name

// A form's word in French, like Rotom's wash as Lavage. Arceus' types read as types.
const FORM_WORDS_FR = {
  plant: 'Plante', sandy: 'Sable', trash: 'Déchet', west: 'Ouest', east: 'Est', heat: 'Chaleur', wash: 'Lavage', frost: 'Froid',
  fan: 'Hélice', mow: 'Tonte', origin: 'Originelle', sky: 'Céleste', attack: 'Attaque', defense: 'Défense', speed: 'Vitesse',
  spiky_eared: 'Troizépi', blue_striped: 'Motif Bleu', red_striped: 'Motif Rouge', spring: 'Printemps', summer: 'Été',
  autumn: 'Automne', winter: 'Hiver', exclamation: '!', question: '?',
}

// A mon's French name: its species' name, with its form's word after it, like "Motisma
// Lavage" or "Zarbi B", and none for a sex's sprite. A mon PokéAPI doesn't name, like
// one fetched from gen 6 on, keeps its English name.
function frenchName(mon) {
  if (SPECIES[mon] && !mon.includes('_')) return SPECIES[mon]
  if (SPECIES[mon] && /_(fe)?male$/.test(mon) && !BASE_FORM[mon.replace(/_(fe)?male$/, '')]) return SPECIES[mon]
  const name = SPECIES[BASE_FORM[mon] ?? mon]
  if (!name) return null
  const form = mon.replace(/_(fe)?male$/, '').split('_').slice(1).join('_')
  if (!form) return name
  return name + ' ' + (FORM_WORDS_FR[form] ?? TYPES[form] ?? form.toUpperCase())
}

export function displayName(mon) {
  if (S.lang === 'fr') {
    const french = frenchName(mon)
    if (french) return french
  }
  if (DISPLAY_NAMES[mon]) return DISPLAY_NAMES[mon]
  return mon.replace(/_(fe)?male$/, '').split('_').map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')
}

// A move's name in the band's language, or the one given, like "Vine Whip" or "Fouet Lianes"
export const moveName = (name, lang = S.lang) => (lang === 'fr' && MOVES[name]) || name
