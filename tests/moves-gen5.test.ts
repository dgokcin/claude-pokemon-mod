import { test, playsEveryMove } from './helpers.ts'

test('every move of every gen 5 mon plays to the end without breaking a frame', { timeoutMs: 300000 }, ($, on) => playsEveryMove($, on, 5))
