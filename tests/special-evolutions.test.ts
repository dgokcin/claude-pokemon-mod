import { expect } from 'claude-code/testing'
import { tierOf } from '../hooks/dex.js'
import { levelEvolutionOf, levelUpEvolutionOf, moreOf, startLevel } from '../hooks/evolutions.js'
import { test, ANSWERED, startedWith, toastsOf, run } from './helpers.ts'

test('chance picks Wurmple\'s evolution once, Feebas needs full food, and Tyrogue weighs its meters', () => {
  const at = (level: number, more: Record<string, unknown> = {}) => ({ level, sex: 'male', more: 'neither', fed: false, kept: null, ...more })
  expect(levelEvolutionOf('wurmple', 'male')).toBeNull()
  expect(levelUpEvolutionOf('wurmple', at(6), () => 0)).toBeNull()
  expect(levelUpEvolutionOf('wurmple', at(7), () => 0)?.into).toBe('silcoon')
  expect(levelUpEvolutionOf('wurmple', at(7), () => 0.99)?.into).toBe('cascoon')
  // A pick already made stays
  expect(levelUpEvolutionOf('wurmple', at(8, { kept: 'cascoon' }), () => 0)?.into).toBe('cascoon')
  expect(levelUpEvolutionOf('feebas', at(9, { fed: true }))?.into).toBe('milotic')
  expect(levelUpEvolutionOf('feebas', at(9))).toBeNull()
  expect(moreOf(5, 3)).toBe('food')
  expect(moreOf(2, 3)).toBe('happiness')
  expect(moreOf(4, 4)).toBe('neither')
  expect(levelUpEvolutionOf('tyrogue', at(19, { more: 'food' }))).toBeNull()
  expect(levelUpEvolutionOf('tyrogue', at(20, { more: 'food' }))?.into).toBe('hitmonlee')
  expect(levelUpEvolutionOf('tyrogue', at(20, { more: 'happiness' }))?.into).toBe('hitmonchan')
  expect(levelUpEvolutionOf('tyrogue', at(20))?.into).toBe('hitmontop')
  expect(levelEvolutionOf('tyrogue', 'male')).toBeNull()
  expect(startLevel('ninjask')).toBe(20)
  expect(tierOf('silcoon')).toBe('uncommon')
  expect(tierOf('milotic')).toBe('rare')
})

test('Wurmple reaching Lv. 7 evolves into Silcoon or Cascoon, picked by chance, and the pick stays out of its record', async ($, on) => {
  const toasts = toastsOf(on)
  on('turn.complete', () => ({ text: '' }))
  const saved: Record<string, any> = { mon: 'wurmple', wander: false, trainer: false, stats: { wurmple: { xp: 7 ** 3 - 1, sex: 'male' } } }
  const { clock } = await startedWith($, on, saved, 0)
  expect(await run($, 'stats')).toMatch(/ Can become Silcoon or Cascoon at Lv\. 7, by chance\./)
  expect(await run($, 'evolve')).toMatch(/^Wurmple can become Silcoon or Cascoon at Lv\. 7, by chance\. Try \/pokemon evolve (silcoon|cascoon)\.$/)
  await $.turn.complete(ANSWERED)
  expect(toasts[0]).toBe('Wurmple grew to Lv. 7!')
  await clock.advance(7200)
  expect(['silcoon', 'cascoon']).toContain(saved.mon)
  expect(toasts).toContain('Congratulations! Your Wurmple evolved into ' + (saved.mon === 'silcoon' ? 'Silcoon' : 'Cascoon') + '!')
  expect(saved.stats[saved.mon].pick).toBeUndefined()
})

test('with autoevolve off, Wurmple keeps the evolution chance picked, and /pokemon evolve takes it', async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  const saved: Record<string, any> = { mon: 'wurmple', wander: false, trainer: false, autoEvolve: false, stats: { wurmple: { xp: 7 ** 3 - 1, sex: 'male' } } }
  const { clock } = await startedWith($, on, saved, 0)
  await $.turn.complete(ANSWERED)
  const kept = saved.stats.wurmple.pick
  expect(['silcoon', 'cascoon']).toContain(kept)
  const other = kept === 'silcoon' ? 'cascoon' : 'silcoon'
  expect(await run($, 'evolve ' + other)).toMatch(/Chance picked another evolution for it\.$/)
  expect(await run($, 'evolve')).toBe('You let Wurmple evolve.')
  await clock.advance(7200)
  expect(saved.mon).toBe(kept)
})

test('Nincada evolving into Ninjask puts a Shedinja in the box too, caught at its level', async ($, on) => {
  const toasts = toastsOf(on)
  on('turn.complete', () => ({ text: '' }))
  const saved: Record<string, any> = { mon: 'nincada', wander: false, trainer: false, stats: { nincada: { xp: 20 ** 3 - 1, sex: 'male' } } }
  const { clock } = await startedWith($, on, saved, 0)
  expect(await run($, 'stats')).toMatch(/ Can become Ninjask at Lv\. 20\./)
  await $.turn.complete(ANSWERED)
  await clock.advance(7200)
  expect(saved.mon).toBe('ninjask')
  expect(saved.stats.shedinja).toEqual({ xp: 20 ** 3, caught: true, parked: true })
  expect(typeof saved.dex.shedinja.caught).toBe('number')
  expect(toasts).toContain('Shedinja joined your box too!')
  expect(await run($, 'box')).toContain('\nShedinja ◓, Lv. 20')
})

test('a Rare Candy with full food grows Feebas into Milotic whatever its hearts, or it trades holding a Prism Scale', async ($, on) => {
  const saved: Record<string, any> = {
    mon: 'feebas',
    wander: false,
    trainer: false,
    bag: { rarecandy: 1 },
    stats: { feebas: { xp: 10 ** 3, sex: 'female', happiness: { value: 0, at: 0 }, food: { value: 100, at: 0 } } },
  }
  const { clock } = await startedWith($, on, saved, 0)
  expect(await run($, 'stats')).toMatch(/ Can become Milotic on a level-up with full food or Milotic by trade holding a Prism Scale\./)
  expect(await run($, 'evolve milotic')).toBe('Feebas needs a Link Cable and a Prism Scale to evolve into Milotic. Wild mons you knock out drop items now and then, and /pokemon bag lists yours.')
  expect(await run($, 'use rare candy')).toBe('You give Feebas a Rare Candy. It grew to Lv. 11!')
  await clock.advance(7200)
  expect(saved.mon).toBe('milotic')
})

test('Feebas still trades into Milotic holding a Prism Scale', async ($, on) => {
  const saved: Record<string, any> = {
    mon: 'feebas',
    wander: false,
    trainer: false,
    bag: { linkcable: 1, prismscale: 1 },
    stats: { feebas: { xp: 10 ** 3, sex: 'female', food: { value: 20, at: 0 } } },
  }
  const { clock } = await startedWith($, on, saved, 0)
  expect(await run($, 'use prism scale')).toBe('You trade Feebas holding a Prism Scale to a friend, and they trade it right back.')
  await clock.advance(7200)
  expect(saved.mon).toBe('milotic')
  expect(saved.bag).toEqual({})
})

// A Tyrogue one XP short of Lv. 20, with its meters at food and happiness
const tyrogueAt = (food: number, happiness: number, more: Record<string, unknown> = {}) => ({
  mon: 'tyrogue',
  wander: false,
  trainer: false,
  stats: { tyrogue: { xp: 20 ** 3 - 1, sex: 'male', food: { value: food, at: 0 }, happiness: { value: happiness, at: 0 } } },
  ...more,
})

for (const [food, happiness, into] of [[100, 40, 'hitmonlee'], [40, 100, 'hitmonchan'], [100, 90, 'hitmontop']] as const) {
  test(`Tyrogue at Lv. 20 with food ${food}% and happiness ${happiness}% becomes ${into}`, async ($, on) => {
    on('turn.complete', () => ({ text: '' }))
    const saved: Record<string, any> = tyrogueAt(food, happiness)
    const { clock } = await startedWith($, on, saved, 0)
    await $.turn.complete(ANSWERED)
    await clock.advance(7200)
    expect(saved.mon).toBe(into)
  })
}

test('Tyrogue says how it evolves, and with needs off becomes Hitmontop', async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  const saved: Record<string, any> = tyrogueAt(100, 20, { needs: false })
  const { clock } = await startedWith($, on, saved, 0)
  const ways = 'Hitmonlee at Lv. 20 with more food than hearts, Hitmonchan at Lv. 20 with more hearts than food, or Hitmontop at Lv. 20 with as much food as hearts'
  expect(await run($, 'stats')).toContain(' Can become ' + ways + '.')
  expect(await run($, 'evolve hitmonlee')).toBe('Tyrogue evolves into Hitmonlee at Lv. 20 with more food than hearts. It\'s Lv. 19.')
  await $.turn.complete(ANSWERED)
  await clock.advance(7200)
  expect(saved.mon).toBe('hitmontop')
})
