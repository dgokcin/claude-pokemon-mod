#!/usr/bin/env node

// Checks that the mod's tables agree with each other: every move has an effect, every
// mon has sprites and moves, evolutions name real mons without loops, levels round-trip,
// the generated frames match their mon's size and palette, every frame's eyes are
// marked inside it, every mon has its eyes marked, the Pokédex holds every mon once
// with a known tier, each species has one share of females, every item comes from a
// generation, each plate's type has mons and an Arceus forme, and every mon, move, item,
// berry, and type has a French name.
//
// node scripts/check-data.mjs

import { effectOf } from '../hooks/attacks.js'
import { DEX, GENS, LEGENDARY, RARE, TIERS, dexKey, tierOf } from '../hooks/dex.js'
import { BABIES, EVOLUTIONS, evolutionsOf } from '../hooks/evolutions.js'
import { EYES, eyesOf } from '../hooks/eyes.js'
import { SEX_LISTS, SEXES, sexedSprite } from '../hooks/genders.js'
import { SHINYLESS, SPRITES } from '../hooks/frames.js'
import { LOCALES } from '../hooks/i18n.js'
import { MAX_LEVEL, levelAt, xpAt } from '../hooks/levels.js'
import { ITEMS, PLATES } from '../hooks/items.js'
import { BERRIES } from '../hooks/art.js'
import { BERRIES as BERRIES_FR, ITEMS as ITEMS_FR, MOVES as MOVES_FR, SPECIES, TYPES as TYPES_FR } from '../hooks/locales/names-fr.js'
import { MOVE_FX, MOVES } from '../hooks/moves.js'
import { TYPE_MONS } from '../hooks/types.js'
import { displayName } from '../hooks/names.js'

const problems = []
const fail = (text) => problems.push(text)
const mons = Object.keys(SPRITES)

for (const [name, fx] of Object.entries(MOVE_FX)) {
  if (effectOf(fx.effect) !== fx.effect) fail(`move ${name} plays unknown effect ${fx.effect}`)
}

for (const [mon, moves] of Object.entries(MOVES)) {
  if (!SPRITES[mon]) fail(`moveset for ${mon}, which has no sprites`)
  for (const entry of moves) {
    const name = typeof entry === 'string' ? entry : entry.name
    if (!MOVE_FX[name]) fail(`${mon} knows ${name}, which has no entry in MOVE_FX`)
  }
}

for (const mon of mons) {
  if (!MOVES[mon]?.length) fail(`${mon} has no moves`)
  if (!displayName(mon)) fail(`${mon} has no display name`)
}

for (const [mon, entries] of Object.entries(EVOLUTIONS)) {
  if (!SPRITES[mon]) fail(`evolutions for ${mon}, which has no sprites`)
  for (const entry of entries) {
    if (!SPRITES[entry.into]) fail(`${mon} evolves into ${entry.into}, which has no sprites`)
    // It lands on its sprite for the evolving mon's sex, like wobbuffet_male for a male Wynaut
    for (const sex of SEXES) if (!SPRITES[sexedSprite(entry.into, sex)]) fail(`${mon} evolves into ${sexedSprite(entry.into, sex)}, which has no sprites`)
    if (entry.sex !== undefined && !SEXES.includes(entry.sex)) fail(`${mon} into ${entry.into} is for unknown sex ${entry.sex}`)
    if (entry.more !== undefined && !['food', 'happiness', 'neither'].includes(entry.more)) fail(`${mon} into ${entry.into} weighs unknown meter ${entry.more}`)
    if (entry.pick !== undefined && (entry.pick !== 'random' || entries.filter((other) => other.pick && other.level === entry.level).length < 2)) {
      fail(`${mon} into ${entry.into} is left to chance with nothing else at Lv. ${entry.level}`)
    }
    if (entry.also !== undefined && !SPRITES[entry.also]) fail(`${mon} into ${entry.into} brings ${entry.also}, which has no sprites`)
    const ways = ['level', 'item', 'trade'].filter((key) => entry[key] !== undefined)
    if (ways.length !== 1) fail(`${mon} into ${entry.into} needs exactly one of level, item, or trade`)
    if (entry.level !== undefined && !(entry.level > 1 && entry.level <= MAX_LEVEL)) fail(`${mon} evolves at level ${entry.level}`)
    if (entry.item !== undefined && !ITEMS.some((item) => item.name === entry.item)) fail(`${mon} evolves with ${entry.item}, which isn't an item`)
  }
}

// Following evolutions from any mon must end, or a chain loops back on itself
for (const start of Object.keys(EVOLUTIONS)) {
  const seen = new Set()
  const walk = (mon) => {
    if (seen.has(mon)) return fail(`evolution loop through ${mon}`)
    seen.add(mon)
    for (const entry of EVOLUTIONS[mon] ?? []) walk(entry.into)
    seen.delete(mon)
  }
  walk(start)
}

for (let level = 2; level <= MAX_LEVEL; level++) {
  if (levelAt(xpAt(level)) !== level || levelAt(xpAt(level) - 1) !== level - 1) fail(`levelAt is off at level ${level}`)
}

for (const mon of mons) {
  const { width, height, variants } = SPRITES[mon]
  for (const [variant, sheet] of Object.entries(variants)) {
    const letters = new Set(sheet.palette.map((_, i) => String.fromCharCode(97 + i)))
    for (const anim of ['idle', 'walk']) {
      sheet[anim].forEach((frame, k) => {
        const where = `${mon} ${variant} ${anim} frame ${k}`
        if (frame.rows.length !== height) fail(`${where} has ${frame.rows.length} rows, not ${height}`)
        if (frame.rows.some((row) => row.length !== width)) fail(`${where} has a row that isn't ${width} wide`)
        if (frame.rows.some((row) => [...row].some((ch) => ch !== '.' && !letters.has(ch)))) fail(`${where} uses a color outside its palette`)
        if (!(frame.ms > 0)) fail(`${where} has no duration`)
      })
    }
  }
}

for (const mon of Object.keys(EYES)) if (!SPRITES[mon]) fail(`eyes for ${mon}, which has no sprites`)

for (const mon of mons) {
  if (!EYES[mon]) fail(`${mon} has no eyes marked`)
  const { width, height, variants } = SPRITES[mon]
  for (const [variant, sheet] of Object.entries(variants)) {
    for (const anim of ['idle', 'walk']) {
      const marked = (EYES[mon]?.[variant] ?? EYES[mon])?.[anim]
      if (marked && marked.length !== sheet[anim].length) fail(`${mon} ${variant} ${anim} has eyes for ${marked.length} frames, not ${sheet[anim].length}`)
      sheet[anim].forEach((frame, k) => {
        for (const box of eyesOf(mon, variant, anim, k) ?? []) {
          const [x, y, w, h] = box
          const where = `${mon} ${variant} ${anim} frame ${k} eye ${JSON.stringify(box)}`
          if (box.length !== 4 || !box.every(Number.isInteger)) fail(`${where} isn't [x, y, width, height]`)
          else if (x < 0 || y < 0 || x + w > width || y + h > height) fail(`${where} is outside the ${width}x${height} frame`)
          else if (w < 1 || h < 1) fail(`${where} is empty`)
          else if (![...frame.rows[y + h - 1].slice(x, x + w)].some((ch) => ch !== '.')) fail(`${where} has no lid row on the sprite`)
        }
      })
    }
  }
}

// Each type lists Pokédex entries once, and each plate's type has its Arceus forme
for (const [type, keys] of Object.entries(TYPE_MONS)) {
  for (const key of keys) if (!DEX.includes(key)) fail(`${type} type lists ${key}, which isn't a Pokédex entry`)
  if (new Set(keys).size !== keys.length) fail(`${type} type lists a mon twice`)
}
for (const [type, plate] of Object.entries(PLATES)) {
  if (!TYPE_MONS[type]) fail(`${plate} gives ${type}, which lists no mons`)
  if (!SPRITES['arceus_' + type]) fail(`${plate} gives arceus_${type}, which has no sprites`)
  if (!ITEMS.some((item) => item.key === plate)) fail(`${plate} isn't an item`)
}
for (const item of ITEMS) if (!GENS.includes(item.gen)) fail(`item ${item.key} comes from unknown gen ${item.gen}`)

if (new Set(DEX).size !== DEX.length) fail('the Pokédex lists a mon twice')
for (const mon of DEX) if (!SPRITES[mon]) fail(`Pokédex entry ${mon} has no sprites`)
for (const mon of mons) if (!DEX.includes(dexKey(mon))) fail(`${mon} has no Pokédex entry`)
for (const mon of [...LEGENDARY, ...RARE, ...BABIES]) if (!DEX.includes(mon)) fail(`tier list names ${mon}, which isn't in the Pokédex`)
for (const mon of BABIES) if (evolutionsOf(mon).length === 0) fail(`baby ${mon} grows into nothing`)
for (const mon of SHINYLESS) if (!SPRITES[mon]) fail(`${mon} is shinyless but has no sprites`)
for (const mon of DEX) if (!TIERS[tierOf(mon)]) fail(`${mon} has unknown tier ${tierOf(mon)}`)

// Each species listed with a share of females is a Pokédex entry, listed once
const sexed = [SEX_LISTS.GENDERLESS, ...Object.values(SEX_LISTS.FEMALE_EIGHTHS)].flat()
for (const key of sexed) if (!DEX.includes(key)) fail(`${key} has a share of females but isn't a Pokédex entry`)
if (new Set(sexed).size !== sexed.length) fail('a species has two shares of females')

// Every language says every message, a message taking as many names in each, help and
// the needs an evolution lacks included
const [base, ...others] = Object.entries(LOCALES)
const sameMessages = (lang, ours, theirs, where) => {
  for (const key of Object.keys(ours)) {
    if (!(key in theirs)) fail(`${lang} has no message ${where}${key}`)
    else if (typeof ours[key] === 'function' && theirs[key].length !== ours[key].length) fail(`${lang} message ${where}${key} takes ${theirs[key].length} names, not ${ours[key].length}`)
  }
  for (const key of Object.keys(theirs)) if (!(key in ours)) fail(`${lang} has message ${where}${key}, which ${base[0]} hasn't`)
}
for (const [lang, messages] of others) {
  sameMessages(lang, base[1], messages, '')
  for (const nested of ['unmet', 'help', 'helpGroups']) sameMessages(lang, base[1][nested], messages[nested], nested + '.')
}

// Every mon, move, item, berry, and type has its French name
for (const mon of DEX) if (!SPECIES[mon]) fail(`${mon} has no French name`)
for (const name of Object.keys(MOVE_FX)) if (!MOVES_FR[name]) fail(`move ${name} has no French name`)
for (const item of ITEMS) if (!ITEMS_FR[item.key]) fail(`${item.key} has no French name`)
for (const berry of BERRIES) if (!BERRIES_FR[berry.name]) fail(`${berry.name} has no French name`)
for (const type of Object.keys(TYPE_MONS)) if (!TYPES_FR[type]) fail(`type ${type} has no French name`)

if (problems.length > 0) {
  for (const problem of problems) console.error(problem)
  console.error(`${problems.length} problems`)
  process.exit(1)
}
const moves = Object.values(MOVES).flat().length
const tiers = Object.keys(TIERS).map((tier) => `${DEX.filter((mon) => tierOf(mon) === tier).length} ${tier}`).join(', ')
console.log(`${mons.length} mons (${SHINYLESS.size} with no shiny sprite), ${Object.keys(MOVE_FX).length} moves (${moves} in movesets), ${Object.keys(EVOLUTIONS).length} evolving mons, ${DEX.length} in the Pokédex (${tiers}): all consistent`)
