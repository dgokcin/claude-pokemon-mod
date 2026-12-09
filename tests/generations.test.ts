import { expect, mock } from 'claude-code/testing'
import { DEX, dexKey, dexOf, GENS, genOf, pickWild, wildGensOf } from '../hooks/dex.js'
import { SPRITES } from '../hooks/frames.js'
import { dropOf, dropsOf, findItem, itemGen, platesOf, stoneOfType } from '../hooks/items.js'
import { test, BAND, THEIRS, startedWith, ANSWERED, toastsOf, spawnOf, runningAgents, inBattle, weaken, run } from './helpers.ts'

// Diglett's idle GIF, served for every file of a fetched mon
const GIF = 'R0lGODlhIAAgAIMAAAAAAJh4OHBwcEBAQAAAAEAwEHBIIKioqJggSGgIKMjIyNBAaOhwmAAAAAAAAAAAACH/C05FVFNDQVBFMi4wAwEAAAAh+QQJHgAAACwAAAAAIAAgAAAIiQABCBxIsKDBgwgTKlzIsKHDhxAjSpxIsaLFixgzatzIsaPHjyBDihxJcmKBkyc1FgjAkmUBjCtbtnxpMabMADQrEjCgoKUCAwQsDti50wBQoAMoDhCwM8ECBgsSABWQNOJSAVQJINi6U8CBA1UfLj2AdSgBAljLCph41SvZAWDDKl06IOlShgEBACH5BAkeAAAALAAAAAAgACAAgwAAAHBwcJh4OEBAQEAwEAAAAHBIIKioqJggSGgIKMjIyNBAaOhwmAAAAAAAAAAAAAiLAAEIHEiwoMGDCBMqXMiwocOHECNKnEixosWLGDNq3Mixo8ePIEOKHHmRgEmTGgkIWLmSAEaVLFm6tAgzpoCZFQkYUMBSgQGcFAsYEGpg6FCLA4QmWMBgQYKhAygOCCC0AIKrVQNEjTg1QACdBcL+PHBAa0StAch29Xqg69azXcsOcHtR61yBUxkGBAA7'

// Answers GitHub and PokéAPI the way /pokemon new reads them. gens maps each generation
// to the mons in it, and status, when given, answers every GitHub request.
function serveMons(on, gens: Record<number, string[]>, { status = 200, types = ['water'] } = {}) {
  const asked: string[] = []
  on('http.fetch', ($, e) => {
    asked.push(e.url)
    const reply = (code: number, body: unknown) => ({ value: { status: code, ok: code < 300, headers: {}, text: JSON.stringify(body) } })
    if (e.url.startsWith('https://pokeapi.co/')) return reply(200, { types: types.map((name) => ({ type: { name } })) })
    if (status !== 200) return reply(status, {})
    const [, gen, name] = e.url.match(/media\/gen(\d)(?:\/([^/]+))?/) ?? []
    if (!name) return reply(200, (gens[Number(gen)] ?? []).map((n) => ({ name: n, type: 'dir' })))
    return gens[Number(gen)]?.includes(name) ? reply(200, { content: GIF, encoding: 'base64' }) : reply(404, {})
  })
  return asked
}

// A store in memory the test can read back, answering $.store as the engine does
function memoryStore(on, entries: Record<string, unknown> = {}) {
  const held = new Map<string, unknown>(Object.entries(entries))
  on('store.get', ($, e) => ({ value: held.get(e.key) }))
  on('store.set', ($, e) => {
    held.set(e.key, e.value)
    return { value: undefined }
  })
  on('store.keys', () => ({ value: [...held.keys()] }))
  on('store.delete', ($, e) => {
    held.delete(e.key)
    return { value: undefined }
  })
  return held
}

test('/pokemon new fetches a mon from the generation that has it, saves it, and shows it', async ($, on) => {
  mock.clock(on)
  const store = memoryStore(on)
  on('ui.render', () => THEIRS)
  const asked = serveMons(on, { 5: ['snivy'] })
  const answer = await $.command.run({ command: 'pokemon', args: 'new snivy' })
  expect(answer.text).toBe('Fetched gen 5 Snivy. It knows Water Gun, Bubble Beam, Tackle. Now showing default Snivy.')
  expect(asked.some((url) => url.includes('/gen1/snivy/'))).toBe(true)
  expect(store.get('mon')).toBe('snivy')
  const saved = store.get('custom:snivy') as { gen: number; sprite: typeof SPRITES.diglett }
  expect(saved.gen).toBe(5)
  // Decoded the way the build decodes Diglett's own idle GIF, on every sheet
  const { idle, palette } = SPRITES.diglett.variants.default
  expect(saved.sprite.variants.default.palette).toEqual(palette)
  expect(saved.sprite.variants.shiny.walk.map((f) => f.ms)).toEqual(idle.map((f) => f.ms))
  expect(saved.sprite.variants.default.idle.map((f) => f.rows.join('').replace(/\./g, ''))).toEqual(idle.map((f) => f.rows.join('').replace(/\./g, '')))
  expect((await $.command.run({ command: 'pokemon', args: 'attack list' })).text).toBe('Snivy knows Water Gun, Bubble Beam, Tackle.')
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  expect((await ui.find({ key: 'pokemon' })).props.rows).toBe(7)
})

test('a mon fetched in another session loads at session start', async ($, on) => {
  mock.clock(on)
  const sprite = SPRITES.diglett
  mock.store(on, { mon: 'tepig', 'custom:tepig': { gen: 5, sprite, moves: ['Ember', 'Tackle'] } })
  on('ui.render', () => THEIRS)
  on('command.register', () => ({ value: undefined }))
  on('session.start', () => ({ cwd: '/work' }))
  on('env.get', () => ({ value: undefined }))
  await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/work' })
  expect((await $.command.run({ command: 'pokemon', args: '' })).text).toMatch(/^Showing default Tepig Lv\. /)
  expect((await $.command.run({ command: 'pokemon', args: 'list' })).text).toMatch(/, tepig$/)
  expect((await $.command.run({ command: 'pokemon', args: 'moves' })).text).toBe('Tepig knows Ember, Tackle.')
  expect((await $.command.run({ command: 'pokemon', args: 'dex tepig' })).text).toBe("Tepig isn't in the Pokédex. Only the mons the mod bundles appear in the wild.")
})

test('/pokemon new gen3 picks a bundled gen 3 mon you do not have yet', async ($, on) => {
  mock.clock(on)
  const others = DEX.filter((key) => genOf(key) === 3 && key !== 'treecko')
  const store = memoryStore(on, Object.fromEntries(others.map((key) => ['custom:' + key, { gen: 3, bundled: true }])))
  on('ui.render', () => THEIRS)
  const asked = serveMons(on, {})
  const answer = await $.command.run({ command: 'pokemon', args: 'new gen3' })
  expect(answer.text).toBe('Added gen 3 Treecko. It knows Leer, Absorb, Quick Attack, Pursuit. Now showing default Treecko.')
  expect(store.get('custom:treecko')).toEqual({ gen: 3, bundled: true })
  expect(asked).toEqual([])
  expect((await $.command.run({ command: 'pokemon', args: 'new random gen3' })).text).toBe('You already have every gen 3 mon.')
  expect((await $.command.run({ command: 'pokemon', args: 'new gen1' })).text).toBe('You already have every gen 1 mon.')
})

test('/pokemon new shows a bundled gen 2 to 5 mon by name, once', async ($, on) => {
  mock.clock(on)
  const store = memoryStore(on)
  on('ui.render', () => THEIRS)
  serveMons(on, {})
  expect((await $.command.run({ command: 'pokemon', args: 'new mudkip' })).text).toBe(
    'Added gen 3 Mudkip. It knows Growl, Mud-Slap, Water Gun, Bide. Now showing default Mudkip.',
  )
  expect(store.get('mon')).toBe('mudkip')
  expect((await $.command.run({ command: 'pokemon', args: 'new mudkip' })).text).toBe('Mudkip is already here. /pokemon mudkip shows it.')
})

test('a generation turned off stays out of the wild, and the Pokédex counts the ones on', () => {
  let seed = 1
  const random = () => {
    seed = (seed * 16807) % 2147483647
    return (seed - 1) / 2147483646
  }
  expect(wildGensOf(undefined)).toEqual([1, 2, 3, 4, 5])
  expect(wildGensOf([1, 3])).toEqual([1, 2, 4, 5])
  expect(GENS.map((gen) => dexOf([gen]).length)).toEqual([151, 100, 135, 107, 65])
  const every = Array.from({ length: 4000 }, () => pickWild(random))
  for (const gen of GENS) expect(every.some((pick) => genOf(pick.mon) === gen)).toBe(true)
  const gen1 = Array.from({ length: 4000 }, () => pickWild(random, { gens: [1] }))
  expect(gen1.every((pick) => genOf(pick.mon) === 1)).toBe(true)
  const withGen3 = Array.from({ length: 4000 }, () => pickWild(random, { gens: [1, 3] }))
  expect(withGen3.filter((pick) => genOf(pick.mon) === 3).length).toBeGreaterThan(1000)
  expect(withGen3.every((pick) => [1, 3].includes(genOf(pick.mon)))).toBe(true)
  for (const pick of withGen3) expect(pick.key).toBe(dexKey(pick.mon))
})

test('/pokemon gen <N> turns a generation off and back on, saved across sessions, and the Pokédex counts it', async ($, on) => {
  const saved: Record<string, any> = { mon: 'pidgey', trainer: false }
  await startedWith($, on, saved, 0)
  const how = '/pokemon gen <N> turns gen 2, gen 3, gen 4, or gen 5 off or on.'
  expect(await run($, 'gen')).toBe('In the wild: gen 1, 2, 3, 4, and 5. ' + how)
  expect(await run($, 'dex')).toBe('Pokédex: seen 0, caught 0 of 558. No wild mons met yet.')
  expect(await run($, 'dex chikorita')).toBe('#152 Chikorita, common. Not seen yet.')
  expect(await run($, 'gen 2')).toBe('Gen 2 is off. Its mons no longer turn up in the wild. The ones in your box stay.')
  expect(saved.gensOff).toEqual([2])
  expect(await run($, 'gen')).toBe('In the wild: gen 1, 3, 4, and 5. ' + how)
  expect(await run($, 'dex')).toBe('Pokédex: seen 0, caught 0 of 458. No wild mons met yet.')
  expect(await run($, 'dex chikorita')).toBe('#152 Chikorita, common. Gen 2 is off, so it stays out of the wild: /pokemon gen 2 turns it on.')
  expect(await run($, 'help')).toContain('gen <N>')
  expect(await run($, 'gen 1')).toBe('Gen 1 is always in the wild. ' + how)
  expect(await run($, 'gen 6')).toBe("Gen 6 isn't in the mod. " + how)
  expect(await run($, 'gen two')).toBe('Unknown generation "two". ' + how)
  expect(await run($, 'gen 5')).toBe('Gen 5 is off. Its mons no longer turn up in the wild. The ones in your box stay.')
  expect(saved.gensOff).toEqual([2, 5])
  expect(await run($, 'gen2')).toBe('Gen 2 is on. Its mons turn up in the wild again.')
  expect(saved.gensOff).toEqual([5])
  // A mon named like gen isn't the command
  expect(await run($, 'gengar')).toBe('Now showing default Gengar.')
})

test('the generations turned off stay off in the next session', async ($, on) => {
  await startedWith($, on, { mon: 'pidgey', trainer: false, gensOff: [3, 4] }, 0)
  expect(await run($, 'gen')).toBe('In the wild: gen 1, 2, and 5. /pokemon gen <N> turns gen 2, gen 3, gen 4, or gen 5 off or on.')
  expect(await run($, 'dex')).toBe('Pokédex: seen 0, caught 0 of 316. No wild mons met yet.')
})

test('/pokemon new explains a mon it cannot fetch', async ($, on) => {
  mock.clock(on)
  const store = memoryStore(on)
  serveMons(on, { 3: ['mudkip'] })
  expect((await $.command.run({ command: 'pokemon', args: 'new snivy' })).text).toBe(
    "Couldn't fetch snivy: No mon named \"snivy\" in generations 1, 2, 3, 4, 5.",
  )
  expect((await $.command.run({ command: 'pokemon', args: 'new pikachu' })).text).toBe('Pikachu is already here. /pokemon pikachu shows it.')
  expect(store.has('mon')).toBe(false)
})

test('/pokemon new says when GitHub refuses for the hourly limit', async ($, on) => {
  mock.clock(on)
  mock.store(on)
  serveMons(on, {}, { status: 403 })
  expect((await $.command.run({ command: 'pokemon', args: 'new snivy' })).text).toBe(
    "Couldn't fetch snivy: GitHub's hourly limit for anonymous requests is used up. Try again in a while.",
  )
})

// Starts a session over the store, so its tick loop runs the cross-session sync
async function startSession($, on) {
  on('ui.render', () => THEIRS)
  on('command.register', () => ({ value: undefined }))
  on('session.start', () => ({ cwd: '/work' }))
  on('env.get', () => ({ value: undefined }))
  await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/work' })
}

test('with sync on, a session follows the mon picked in another, fetched mons included', async ($, on) => {
  const clock = mock.clock(on)
  const store = memoryStore(on, { mon: 'abra' })
  await startSession($, on)
  expect((await $.command.run({ command: 'pokemon', args: 'sync' })).text).toBe(
    'Sync is on. Every open session shows Abra, and follows the next mon you pick.',
  )
  expect(store.get('sync')).toBe(true)
  // Another session picks Vulpix, then fetches Torchic
  store.set('mon', 'vulpix')
  await clock.advance(50 * 25)
  expect((await $.command.run({ command: 'pokemon', args: '' })).text).toMatch(/^Showing default Vulpix /)
  store.set('custom:torchic', { gen: 3, sprite: SPRITES.diglett, moves: ['Ember'] })
  store.set('mon', 'torchic')
  await clock.advance(50 * 25)
  expect((await $.command.run({ command: 'pokemon', args: '' })).text).toMatch(/^Showing default Torchic /)
})

test('with sync off, each session keeps its own mon', async ($, on) => {
  const clock = mock.clock(on)
  const store = memoryStore(on, { mon: 'abra' })
  await startSession($, on)
  store.set('mon', 'vulpix')
  await clock.advance(50 * 25)
  expect((await $.command.run({ command: 'pokemon', args: '' })).text).toMatch(/^Showing default Abra /)
  expect((await $.command.run({ command: 'pokemon', args: 'sync' })).text).toMatch(/^Sync is on/)
  expect((await $.command.run({ command: 'pokemon', args: 'sync' })).text).toBe('Sync is off. Each session keeps the mon picked in it.')
})

test('a knockout drops an item one time in 5: its own type\'s stone, or a Link Cable or Rare Candy, the same for the same foe', () => {
  const count = (key: string) => {
    const drops: Record<string, number> = {}
    let none = 0
    for (let seed = 0; seed < 18000; seed++) {
      const item = dropOf(key, seed)
      // Plates have a test of their own
      if (item?.endsWith('plate')) continue
      if (item) drops[item] = (drops[item] ?? 0) + 1
      else none++
    }
    return { drops, none }
  }
  const vulpix = count('vulpix')
  const pidgey = count('pidgey')
  expect(dropOf('vulpix', 42)).toBe(dropOf('vulpix', 42))
  expect(Object.keys(vulpix.drops).sort()).toEqual(['firestone', 'linkcable', 'rarecandy'])
  expect(Object.keys(count('ponyta').drops).sort()).toEqual(['firestone', 'linkcable', 'rarecandy'])
  expect(Object.keys(count('pikachu').drops).sort()).toEqual(['linkcable', 'rarecandy', 'thunderstone'])
  // A foe with no stone type drops only a Link Cable or Rare Candy
  expect(Object.keys(pidgey.drops).sort()).toEqual(['linkcable', 'rarecandy'])
  expect(stoneOfType('pikachu')).toBe('thunderstone')
  expect(stoneOfType('pidgey')).toBeNull()
  expect(vulpix.none / 18000).toBeGreaterThan(0.76)
  expect(vulpix.none / 18000).toBeLessThan(0.84)
  for (const { drops } of [vulpix, pidgey]) {
    expect(drops.rarecandy / 18000).toBeGreaterThan(0.008)
    expect(drops.rarecandy / 18000).toBeLessThan(0.019)
    expect(drops.linkcable / 18000).toBeGreaterThan(0.008)
    expect(drops.linkcable / 18000).toBeLessThan(0.022)
  }
})

test('a foe drops the held items its family evolves with, beside its type stone', () => {
  expect(dropsOf('magmar')).toEqual(['firestone', 'magmarizer'])
  expect(dropsOf('clamperl')).toEqual(['waterstone', 'deepseatooth', 'deepseascale'])
  expect(dropsOf('onix')).toEqual(['metalcoat'])
  expect(dropsOf('pidgey')).toEqual([])
  const magmar = new Set(Array.from({ length: 4000 }, (_, seed) => dropOf('magmar', seed)).filter((item) => !item?.endsWith('plate')))
  expect([...magmar].sort()).toEqual(['firestone', 'linkcable', 'magmarizer', 'rarecandy', null].sort())
})

test('a foe drops only items from generations in the wild, whatever its own gen, and Link Cable and Rare Candy always', () => {
  expect(itemGen('dawnstone')).toBe(4)
  expect(itemGen('prismscale')).toBe(5)
  expect(dropsOf('ralts')).toEqual(['dawnstone'])
  expect(dropsOf('ralts', [1, 2, 3, 5])).toEqual([])
  // A gen 1 foe's gen 4 item goes with gen 4, its stone stays
  expect(dropsOf('magmar', [1, 2, 3])).toEqual(['firestone'])
  expect(dropsOf('feebas', [1, 2, 3, 4])).toEqual(['waterstone'])
  const off = new Set(Array.from({ length: 4000 }, (_, seed) => dropOf('ralts', seed, { gens: [1, 2, 3, 5] })))
  expect([...off].sort()).toEqual(['linkcable', 'rarecandy', null].sort())
  const on = new Set(Array.from({ length: 4000 }, (_, seed) => dropOf('ralts', seed)).filter((item) => !item?.endsWith('plate')))
  expect([...on].sort()).toEqual(['dawnstone', 'linkcable', 'rarecandy', null].sort())
})

test('a foe drops the plate of one of its types once gen 4 is on, 1 drop in 20, and never a plate you have', () => {
  expect(platesOf('pikachu')).toEqual(['zapplate'])
  expect(platesOf('charizard')).toEqual(['flameplate', 'skyplate'])
  expect(platesOf('litwick')).toEqual(['flameplate', 'spookyplate'])
  expect(platesOf('rattata')).toEqual([])
  const count = (key: string, gens: number[], owned: string[] = []) => {
    const drops: Record<string, number> = {}
    let dropped = 0
    for (let seed = 0; seed < 30000; seed++) {
      const item = dropOf(key, seed, { gens, owned })
      if (!item) continue
      dropped++
      drops[item] = (drops[item] ?? 0) + 1
    }
    return { drops, dropped }
  }
  expect(count('charizard', [1, 2, 3]).drops.flameplate).toBeUndefined()
  const { drops, dropped } = count('charizard', [1, 4])
  expect(drops.flameplate).toBeGreaterThan(0)
  expect(drops.skyplate).toBeGreaterThan(0)
  expect((drops.flameplate + drops.skyplate) / dropped).toBeGreaterThan(0.03)
  expect((drops.flameplate + drops.skyplate) / dropped).toBeLessThan(0.07)
  const owned = count('charizard', [1, 4], ['flameplate']).drops
  expect(owned.flameplate).toBeUndefined()
  expect(owned.skyplate).toBeGreaterThan(0)
  expect(count('rattata', [1, 4]).drops).not.toHaveProperty('flameplate')
})

test('a wild Arceus is always Normal', () => {
  // The last of everything: the legendary tier, Arceus as the last of gen 4's, and the last
  // of its formes, were it to take one
  expect(pickWild(() => 0.99999, { gens: [4] })).toMatchObject({ key: 'arceus', mon: 'arceus' })
})

test('Arceus holds a plate from the bag and takes its type\'s forme, gives the old one back, and /pokemon take makes it Normal again', async ($, on) => {
  const toasts = toastsOf(on)
  const saved: Record<string, any> = {
    trainer: false,
    wander: false,
    mon: 'arceus',
    bag: { flameplate: 1, splashplate: 1 },
    stats: { arceus: { xp: 50 ** 3, nickname: 'Arc' }, pikachu: { xp: 5 ** 3, sex: 'male', parked: true } },
  }
  await startedWith($, on, saved, 0)
  expect(await run($, 'take')).toBe('Arc holds nothing.')
  expect(await run($, 'use flame plate')).toBe('Arc holds the Flame Plate and becomes fire type!')
  expect(saved.mon).toBe('arceus_fire')
  expect(saved.stats.arceus).toBeUndefined()
  expect(saved.stats.arceus_fire).toEqual({ xp: 50 ** 3, nickname: 'Arc', plate: 'flameplate' })
  expect(saved.bag).toEqual({ splashplate: 1 })
  expect(await run($, 'stats')).toMatch(/^Arc \(Arceus Fire\), Lv\. 50, .* Holds the Flame Plate\. /)
  expect(await run($, 'use flame plate')).toBe('Arc already holds the Flame Plate.')
  expect(await run($, 'use splash plate')).toBe('Arc holds the Splash Plate and becomes water type! The Flame Plate went back in your bag.')
  expect(saved.mon).toBe('arceus_water')
  expect(saved.bag).toEqual({ flameplate: 1 })
  expect(await run($, 'take')).toBe('You take the Splash Plate from Arc. It\'s Normal again.')
  expect(saved.mon).toBe('arceus')
  expect(saved.stats.arceus).toEqual({ xp: 50 ** 3, nickname: 'Arc' })
  expect(saved.bag).toEqual({ flameplate: 1, splashplate: 1 })
  expect(toasts.some((text) => text.includes('evolved'))).toBe(false)
  await run($, 'pikachu')
  expect(await run($, 'use flame plate')).toBe('Pikachu can\'t use a Flame Plate. Only Arceus holds a plate.')
})

// Local noon and midnight, for evolutions that go by the time of day
const NOON = new Date(2026, 0, 1, 12).getTime()
const MIDNIGHT = new Date(2026, 0, 1, 0).getTime()
const fullMeters = (now: number) => ({ happiness: { value: 100, at: now }, food: { value: 100, at: now } })

test('a friendship evolution needs full hearts on a level-up, and Eevee becomes Espeon by day', { timeoutMs: 30000 }, async ($, on) => {
  const stats = { golbat: { xp: 22 ** 3, ...fullMeters(NOON), happiness: { value: 50, at: NOON } }, eevee: { xp: 10 ** 3, ...fullMeters(NOON) } }
  const saved: Record<string, any> = { trainer: false, wander: false, mon: 'golbat', stats, bag: { rarecandy: 2 } }
  const { clock } = await startedWith($, on, saved, NOON)
  expect(await run($, 'use rare candy')).toBe('You give Golbat a Rare Candy. It grew to Lv. 23!')
  expect(await run($, 'evolve')).toBe('Golbat evolves into Crobat on a level-up with full hearts. Its hearts aren\'t full. Pet it to fill them.')
  expect(saved.mon).toBe('golbat')

  await run($, 'eevee')
  expect(await run($, 'evolve umbreon')).toBe('Eevee evolves into Umbreon on a level-up with full hearts at night. It\'s day now.')
  expect(await run($, 'evolve espeon')).toBe('Eevee evolves into Espeon on a level-up with full hearts by day. Its next level-up can evolve it.')
  expect(await run($, 'use rare candy')).toBe('You give Eevee a Rare Candy. It grew to Lv. 11!')
  await clock.advance(9000)
  expect(saved.mon).toBe('espeon')
})

test('a held item evolves by its time of day, and a trade holding an item spends it along with the cable', { timeoutMs: 30000 }, async ($, on) => {
  const saved: Record<string, any> = { trainer: false, wander: false, mon: 'happiny', bag: { ovalstone: 1, razorclaw: 1, linkcable: 1 } }
  const { clock } = await startedWith($, on, saved, MIDNIGHT)
  expect(await run($, 'use oval stone')).toBe('Happiny evolves into Chansey with an Oval Stone by day. It\'s night now.')
  await run($, 'sneasel')
  expect(await run($, 'use razor claw')).toBe('You use a Razor Claw on Sneasel.')
  await clock.advance(9000)
  expect(saved.mon).toBe('weavile')

  await run($, 'onix')
  expect(await run($, 'evolve')).toBe('Onix needs a Metal Coat to evolve into Steelix. Wild mons you knock out drop items now and then, and /pokemon bag lists yours.')
  saved.bag = { ...saved.bag, metalcoat: 1 }
  expect(await run($, 'use metal coat')).toBe('You trade Onix holding a Metal Coat to a friend, and they trade it right back.')
  await clock.advance(9000)
  expect(saved.mon).toBe('steelix')
  expect(saved.bag).toEqual({ ovalstone: 1 })
})

test('Mantyke evolves on a level-up with Remoraid in the party', { timeoutMs: 30000 }, async ($, on) => {
  const stats = { mantyke: { xp: 10 ** 3 }, remoraid: { xp: 20 ** 3, parked: true } }
  const saved: Record<string, any> = { trainer: false, wander: false, mon: 'mantyke', partyPicks: [], stats, bag: { rarecandy: 2 } }
  const { clock } = await startedWith($, on, saved, 0)
  expect(await run($, 'use rare candy')).toBe('You give Mantyke a Rare Candy. It grew to Lv. 11!')
  expect(await run($, 'evolve')).toBe('Mantyke evolves into Mantine on a level-up with Remoraid in your party. Remoraid isn\'t in your party.')
  await run($, 'party add remoraid')
  expect(await run($, 'use rare candy')).toBe('You give Mantyke a Rare Candy. It grew to Lv. 12!')
  await clock.advance(9000)
  expect(saved.mon).toBe('mantine')
})

test('item names match loosely', () => {
  expect(findItem('kings rock')).toBe('kingsrock')
  expect(findItem('up-grade')).toBe('upgrade')
  expect(findItem('scale')).toBeNull()
  expect(['Thunder Stone', 'thunderstone', 'THUNDER', 'thunder-stone'].map(findItem)).toEqual(Array(4).fill('thunderstone'))
  expect(findItem('candy')).toBe('rarecandy')
  expect(findItem('link cable')).toBe('linkcable')
  expect(findItem('stone')).toBeNull()
  expect(findItem('potion')).toBeNull()
})

test('the first bag grants the item every stone or trade mon in the box needs, and /pokemon bag lists it', async ($, on) => {
  const stats = {
    pikachu: { xp: 12 ** 3 }, eevee: { xp: 10 ** 3 }, kadabra: { xp: 20 ** 3 }, charmander: { xp: 9 ** 3 },
    growlithe: { xp: 15 ** 3, ranAway: { at: 0, variant: 'default' } }, vulpix: { dead: { at: 0 } },
  }
  const saved: Record<string, any> = { mon: 'charmander', stats }
  await startedWith($, on, saved, 0)
  expect(await run($, 'bag')).toBe('Your bag:\nFire Stone, 1\nWater Stone, 1\nThunder Stone, 2\nLeaf Stone, 1\nIce Stone, 1\nLink Cable, 1')
  expect(saved.bag).toEqual({ thunderstone: 2, waterstone: 1, firestone: 1, leafstone: 1, icestone: 1, linkcable: 1 })
  // Made once, the bag is never granted again
  saved.bag = {}
  expect(await run($, 'bag')).toBe('Your bag is empty. Knock out a wild mon with /pokemon attack, and it may drop an item.')
})

test('a stone or trade evolution needs its item, says which is missing, and spends it once the evolution is done', { timeoutMs: 30000 }, async ($, on) => {
  const saved: Record<string, any> = { trainer: false, mon: 'pikachu', bag: { moonstone: 1 } }
  const { clock } = await startedWith($, on, saved, 0)
  expect(await run($, 'evolve')).toBe('Pikachu needs a Thunder Stone to evolve into Raichu. Wild mons you knock out drop items now and then, and /pokemon bag lists yours.')
  await run($, 'kadabra')
  expect(await run($, 'evolve')).toBe('Kadabra needs a Link Cable to evolve into Alakazam. Wild mons you knock out drop items now and then, and /pokemon bag lists yours.')

  saved.bag = { thunderstone: 1 }
  await run($, 'pikachu')
  expect(await run($, 'evolve')).toBe('You use a Thunder Stone on Pikachu.')
  await clock.advance(1000)
  // Stopped, the evolution keeps the stone
  expect(await run($, 'stop')).toBe('Huh? Pikachu stopped evolving!')
  expect(saved.bag).toEqual({ thunderstone: 1 })
  expect(await run($, 'use thunder stone')).toBe('You use a Thunder Stone on Pikachu.')
  await clock.advance(7100)
  expect(saved.mon).toBe('raichu')
  expect(saved.bag).toEqual({})
})

test('/pokemon use takes an item by a loose name, and a stone on a mon is the same as evolve', { timeoutMs: 30000 }, async ($, on) => {
  const saved: Record<string, any> = { trainer: false, mon: 'eevee', bag: { firestone: 1, waterstone: 1 } }
  const { clock } = await startedWith($, on, saved, 0)
  expect(await run($, 'use')).toBe('Name the item, like /pokemon use rare candy. /pokemon bag lists yours.')
  expect(await run($, 'use potion')).toBe('Unknown item "potion". Items: Fire Stone, Water Stone, Thunder Stone, Leaf Stone, Moon Stone, Sun Stone, Shiny Stone, Dusk Stone, Dawn Stone, Ice Stone, Oval Stone, King\'s Rock, Metal Coat, Dragon Scale, Up-Grade, Dubious Disc, Protector, Electirizer, Magmarizer, Reaper Cloth, Razor Claw, Razor Fang, Deep Sea Tooth, Deep Sea Scale, Prism Scale, Flame Plate, Splash Plate, Zap Plate, Meadow Plate, Icicle Plate, Fist Plate, Toxic Plate, Earth Plate, Sky Plate, Mind Plate, Insect Plate, Stone Plate, Spooky Plate, Draco Plate, Dread Plate, Iron Plate, Link Cable, Rare Candy.')
  expect(await run($, 'use dusk stone')).toBe('Eevee can\'t use a Dusk Stone.')
  expect(await run($, 'use fire stone growlithe')).toBe('Show Growlithe first with /pokemon growlithe, then use the Fire Stone.')
  expect(await run($, 'use FireStone eevee')).toBe('You use a Fire Stone on Eevee.')
  await clock.advance(7100)
  expect(saved.mon).toBe('flareon')
  expect(saved.bag).toEqual({ waterstone: 1 })
})

test('Rare Candy raises a level, evolves the shown mon at its level, and a box mon once it\'s shown', { timeoutMs: 30000 }, async ($, on) => {
  const toasts = toastsOf(on)
  const stats = {
    charmander: { xp: 15 ** 3 + 10 },
    bulbasaur: { xp: 15 ** 3, sex: 'male', parked: true },
    abra: { xp: 30 ** 3, fainted: { ms: 0, at: 0 }, parked: true },
    pidgey: { xp: 9 ** 3, ranAway: { at: 0, variant: 'default' } },
  }
  const saved: Record<string, any> = { mon: 'charmander', wander: false, stats, bag: { rarecandy: 2 } }
  const { clock } = await startedWith($, on, saved, 0)
  expect(await run($, 'use rare candy abra')).toBe('Abra has fainted, and a Rare Candy won\'t revive it. /pokemon revive takes it to a Pokémon Center.')
  expect(await run($, 'use rare candy pidgey')).toBe('Pidgey ran away. It may turn up in the wild.')
  expect(await run($, 'use rare candy squirtle')).toBe('Squirtle isn\'t in your box. /pokemon box lists yours.')
  expect(saved.bag).toEqual({ rarecandy: 2 })

  expect(await run($, 'use candy bulbasaur')).toBe('You give Bulbasaur a Rare Candy. It grew to Lv. 16!')
  expect(saved.stats.bulbasaur).toEqual({ xp: 16 ** 3, sex: 'male', parked: true, evolveReady: true })
  expect(await run($, 'use rare candy')).toBe('You give Charmander a Rare Candy. It grew to Lv. 16!')
  expect(saved.bag).toEqual({})
  expect(await run($, 'use rare candy')).toBe('You have no Rare Candy. Wild mons you knock out drop one now and then.')
  await clock.advance(9000)
  expect(saved.mon).toBe('charmeleon')

  await run($, 'bulbasaur')
  await clock.advance(9000)
  expect(saved.mon).toBe('ivysaur')
  expect(saved.stats.ivysaur.evolveReady).toBeUndefined()
  expect(toasts).toContain('Congratulations! Your Bulbasaur evolved into Ivysaur!')
})

test('a knocked out foe drops an item into the bag, or nothing', async ($, on) => {
  const saved: Record<string, any> = {}
  const { clock, toasts } = await inBattle($, on, saved)
  await weaken($, clock, toasts)
  const fainted = /^Wild Pidgey fainted! It can't be caught now\.( It dropped a (Link Cable|Rare Candy), and it's in your bag\.)?$/
  for (let k = 0; k < 60 && !toasts.some((text) => fainted.test(text)); k++) {
    if (k % 12 === 0) await run($, 'attack')
    await clock.advance(500)
  }
  const toast = toasts.find((text) => fainted.test(text))
  expect(toast).toBeDefined()
  expect(Object.values(saved.bag ?? {})).toEqual(toast?.includes('dropped') ? [1] : [])
})

test('a long answered turn now and then turns up a Rare Candy, and a short one never does', { timeoutMs: 60000 }, async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  const saved: Record<string, any> = { bag: {} }
  await startedWith($, on, saved, 0)
  for (let k = 0; k < 40; k++) await $.turn.complete(ANSWERED)
  expect(saved.bag).toEqual({})
  for (let k = 0; k < 150; k++) await $.turn.complete({ ...ANSWERED, durationMs: 150000 })
  expect(saved.bag.rarecandy).toBeGreaterThan(0)
})

test('a party mon earns half XP for its own subagent\'s answered turns, and evolves once it\'s shown', { timeoutMs: 30000 }, async ($, on) => {
  runningAgents(on)
  on('turn.complete', () => ({ text: '' }))
  const toasts = toastsOf(on)
  const saved: Record<string, any> = { wander: false, stats: { abra: { xp: 20 ** 3 }, charmander: { xp: 16 ** 3 - 5, sex: 'male', parked: true } } }
  const { clock } = await startedWith($, on, saved, 0)
  await $.ui.mount({ ...BAND, surface: 'terminal' })
  await $.agent.spawn(spawnOf('t1'))
  await clock.advance(4000)
  await $.turn.complete({ ...ANSWERED, agentId: 'agent-t1', reason: 'aborted', isAborted: true })
  expect(saved.stats.charmander.xp).toBe(16 ** 3 - 5)
  expect(saved.stats.abra.xp).toBe(20 ** 3)
  await clock.advance(4000)

  await $.agent.spawn(spawnOf('t2'))
  await clock.advance(4000)
  await $.turn.complete({ ...ANSWERED, agentId: 'agent-t2' })
  // Half of 10 + 2 x 15, 1.25 times for a 30 s turn, 1.4 times at 80% meters
  expect(saved.stats.charmander.xp).toBe(16 ** 3 - 5 + 35)
  expect(saved.stats.charmander.evolveReady).toBe(true)
  expect(saved.stats.abra.xp).toBe(20 ** 3)
  expect(toasts).toContain('Charmander grew to Lv. 16 working beside Abra!')
  expect(await run($, 'party')).toBe('1 mon in your party, beside Abra:\nCharmander ♂, Lv. 16, ready to evolve, free')

  await run($, 'charmander')
  await clock.advance(9000)
  expect(saved.mon).toBe('charmeleon')
})
