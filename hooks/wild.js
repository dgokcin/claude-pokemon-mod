import { TIERS } from './dex.js'
import { rnd } from './effects/draw.js'

// A wild mon's visit, kept as plain data. The home mon walks home while the foe is
// calling, then the foe walks in from the scene's left edge, stands facing the home mon
// in battle, and walks back off the way it came when it flees. A thrown ball holds it
// in the throw phase until it's caught or breaks free. Knocked out, it lies fainted a
// moment and blinks away, and can't be caught. A function that moves the visit on
// returns a new wild, or null once it's gone, and leaves its input alone.

const WILD_LEFT = 2
const WILD_GAP = 8
export const WILD_STAY_MS = 4 * 60 * 1000
// How long a weak foe waits for a ball
export const WEAK_MS = 90 * 1000
// The fewest milliseconds between the home mon's moves at the foe, and the most added at random
export const ATTACK_GAP_MS = 6000
export const ATTACK_JITTER_MS = 2000
// The same for the foe's strikes back
export const STRIKE_GAP_MS = 10000
export const STRIKE_JITTER_MS = 5000
// The happiness a landed strike takes, by how many strikes in a row have landed since you
// last caught at, attacked, or ran from the foe: a quarter heart, a half, then a full one
export const STRIKE_BITES = [5, 10, 20]
// What a foe ignored for its whole visit takes as it leaves on its own
export const PARTING_BITE = 20
// A fainted foe lies still, then blinks away over FAINT_BLINK_TICKS
const FAINT_TICKS = 40
const FAINT_BLINK_TICKS = 12
// Main turns that may end before an uncaught foe leaves
export const WILD_TURNS = 4
const WALK_TICKS = 2
const MAX_HP = 100
const MAX_CHARGE = 2
// A hit jolts the foe a pixel to either side in turn, and blinks it, in 2-tick phases
const JOLT_TICKS = 12
const BLINK_TICKS = 8
export const HP_BAR = 12
const HP_COLORS = [[0.5, 0x48c858], [0.2, 0xe8c030], [0, 0xe04040]]

// How long each stage of a throw takes, in ticks. The drop's length depends on how far
// the ball falls, and wobble takes shake ticks per shake.
export const THROW_TICKS = { arc: 14, open: 3, bounce: 4, shake: 12, caught: 20, breakout: 7 }

export const newWild = (pick, seed) => ({
  ...pick,
  seed,
  throws: 0,
  throw: null,
  phase: 'calling',
  walked: 0,
  x: 0,
  leaveAt: null,
  hp: MAX_HP,
  maxHp: MAX_HP,
  charge: 0,
  nextAttackAt: 0,
  hitAt: null,
  turns: 0,
  nextStrikeAt: 0,
  strike: null,
  ignored: 0,
  engaged: false,
  faintedAt: null,
})

// Work done while the foe is in battle, or held in a ball, banks a move, up to MAX_CHARGE
export const chargedWild = (wild) =>
  wild?.phase === 'battle' || wild?.phase === 'throw' ? { ...wild, charge: Math.min(MAX_CHARGE, wild.charge + 1) } : wild

// The odds grow from 0 at full HP to the foe's tier's best. A foe with a catchScale, like a
// mon that ran away from you, is that much harder to hold. A thriving home mon multiplies
// them by THRIVING_CATCH.
export const THRIVING_CATCH = 1.25
const catchChance = (wild, thriving) =>
  Math.min(1, TIERS[wild.tier].catch * (1 - wild.hp / wild.maxHp) * (wild.catchScale ?? 1) * (thriving ? THRIVING_CATCH : 1))

// The times the ball rocks before it clicks shut, or before the foe breaks out
const shakesFor = (chance, caught) => (caught ? 3 : Math.min(3, Math.floor(chance * 4)))

// Throw a ball, rolling its outcome up front. drop is how many pixels it falls from the foe to the ground.
export function thrownWild(wild, tick, drop, { thriving = false } = {}) {
  const throws = wild.throws + 1
  const chance = catchChance(wild, thriving)
  const caught = rnd(wild.seed, throws) < chance
  return { ...wild, phase: 'throw', throws, throw: { start: tick, caught, shakes: shakesFor(chance, caught), drop } }
}

// Which stage of the throw plays at tick, and the ticks since it began. Past the last, 'done'.
export function throwStage(thrown, tick) {
  let t = tick - thrown.start
  const stages = [
    ['arc', THROW_TICKS.arc],
    ['open', THROW_TICKS.open],
    ['drop', thrown.drop + THROW_TICKS.bounce],
    ['wobble', THROW_TICKS.shake * thrown.shakes],
    thrown.caught ? ['caught', THROW_TICKS.caught] : ['breakout', THROW_TICKS.breakout],
  ]
  for (const [stage, ticks] of stages) {
    if (t < ticks) return { stage, t }
    t -= ticks
  }
  return { stage: 'done', t }
}

// What a move takes off the foe: a share of its HP by tier, 0.8 to 1.2 of it by roll,
// and half again for a power 2 move
export const damageOf = (wild, power, roll) => (wild.maxHp / TIERS[wild.tier].hits) * (0.8 + 0.4 * roll) * (power >= 2 ? 1.5 : 1)

// Weak when the strongest move at its best roll could knock it out
export const isWeak = (wild) => wild.hp <= damageOf(wild, 2, 1)

export const faintedWild = (wild, tick) => ({ ...wild, hp: 0, phase: 'fainted', faintedAt: tick })

// Start one of the foe's moves at the home mon. attack is the move as prepareAttack
// settles it, played from start.
export const strikingWild = (wild, move, attack, tick, nextStrikeAt) => ({ ...wild, strike: { move, attack, start: tick, landed: false }, nextStrikeAt })

export const strikeBite = (wild) => STRIKE_BITES[Math.min(wild.ignored, STRIKE_BITES.length - 1)]

export const struckWild = (wild) => ({ ...wild, ignored: wild.ignored + 1 })

// You caught at, attacked, or ran from the foe, so its next strike is small again
export const engagedWild = (wild) => (wild ? { ...wild, ignored: 0, engaged: true } : wild)

export const partingBite = (wild) => (wild && !wild.engaged ? PARTING_BITE : 0)

export const foeJolt = (wild, tick) =>
  wild.hitAt !== null && tick - wild.hitAt < JOLT_TICKS ? (Math.floor((tick - wild.hitAt) / 2) % 2 === 0 ? -1 : 1) : 0

export function foeBlinks(wild, tick) {
  if (wild.phase === 'fainted') return tick - wild.faintedAt >= FAINT_TICKS && Math.floor((tick - wild.faintedAt) / 2) % 2 === 1
  return wild.hitAt !== null && tick - wild.hitAt < BLINK_TICKS && Math.floor((tick - wild.hitAt) / 2) % 2 === 1
}

// The HP bar as stamp rows and colors: filled from the left in green, yellow, or red by
// what's left, the rest in empty
export function hpBar(wild, empty, width = HP_BAR) {
  const share = wild.hp / wild.maxHp
  const filled = Math.ceil(share * width)
  const color = HP_COLORS.find(([above]) => share > above)?.[1] ?? HP_COLORS[2][1]
  return { rows: ['f'.repeat(filled) + 'e'.repeat(width - filled)], colors: { f: color, e: empty }, width }
}

// Drawn in the scene, from walking in to walking off or blinking away fainted
export const isOnStage = (wild) => wild !== null && wild.phase !== 'calling'

// Here to fight: walking in, standing, or held in a ball for now
export const isHere = (wild) => wild !== null && ['entering', 'battle', 'throw'].includes(wild.phase)

// The strip columns a battle takes: WILD_LEFT, the foe's body, the gap, and homeSpan, from
// the home mon's body to the strip's right edge. foe is the box of the foe's idle frame.
export const battleColumns = (homeSpan, foe) => WILD_LEFT + foe.right - foe.left + 1 + WILD_GAP + homeSpan

// The strip column of the foe's frame when its body stands WILD_GAP columns left of homeLeft
export const foeSpotX = (homeLeft, foe) => homeLeft - WILD_GAP - foe.right - 1

// Where the foe's frame is now. It enters from just past the scene's left edge, offLeft,
// so it starts out of sight however wide the strip grows meanwhile.
export function foeX(wild, { spot, offLeft }) {
  if (wild.phase === 'entering') return Math.min(spot, offLeft + wild.walked)
  if (wild.phase === 'fleeing') return wild.x
  return spot
}

// Walk off from where it is. One still calling hasn't shown up, so it just goes.
export function fleeingWild(wild, at) {
  if (wild.phase === 'calling') return null
  if (wild.phase === 'fleeing' || wild.phase === 'fainted') return wild
  return { ...wild, phase: 'fleeing', x: foeX(wild, at) }
}

// One tick of the visit, with the event it reached: 'arrived' when the foe takes its
// spot, 'timeout' when it leaves for want of a fight, 'caught' when the ball clicks shut,
// 'brokefree' when the foe breaks out, and 'gone' once it's out of sight, in the ball, or
// blinked away fainted.
// at holds spot and offLeft as foeX takes them, and stayTicks is how long it waits for a fight.
export function stepWild(wild, { tick, atHome, at, stayTicks }) {
  const moves = tick % WALK_TICKS === 0
  if (wild.phase === 'calling') return { wild: atHome ? { ...wild, phase: 'entering', walked: 0 } : wild }
  if (wild.phase === 'entering') {
    if (!moves) return { wild }
    const next = { ...wild, walked: wild.walked + 1 }
    if (at.offLeft + next.walked < at.spot) return { wild: next }
    return { wild: { ...next, phase: 'battle', leaveAt: tick + stayTicks }, event: 'arrived' }
  }
  if (wild.phase === 'battle') {
    if (tick < wild.leaveAt) return { wild }
    return { wild: fleeingWild(wild, at), event: 'timeout' }
  }
  if (wild.phase === 'throw') {
    const { stage } = throwStage(wild.throw, tick)
    if (stage === throwStage(wild.throw, tick - 1).stage) return { wild }
    if (stage === 'caught' || stage === 'breakout') return { wild, event: stage === 'caught' ? 'caught' : 'brokefree' }
    if (stage !== 'done') return { wild }
    if (wild.throw.caught) return { wild: null, event: 'gone' }
    return { wild: { ...wild, phase: 'battle', throw: null, leaveAt: tick + stayTicks } }
  }
  if (wild.phase === 'fainted') return tick - wild.faintedAt < FAINT_TICKS + FAINT_BLINK_TICKS ? { wild } : { wild: null, event: 'gone' }
  if (!moves) return { wild }
  if (wild.x - 1 <= at.offLeft) return { wild: null, event: 'gone' }
  return { wild: { ...wild, x: wild.x - 1 } }
}
