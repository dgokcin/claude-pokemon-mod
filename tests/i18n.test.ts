import { expect } from 'claude-code/testing'
import { languageOf } from '../hooks/i18n.js'
import { test } from './helpers.ts'

test('Claude Code\'s language setting names French in any spelling, and any other language is English', () => {
  expect(languageOf('Français')).toBe('fr')
  expect(languageOf('french')).toBe('fr')
  expect(languageOf('fr')).toBe('fr')
  expect(languageOf('Default (English)')).toBe('en')
  expect(languageOf('Deutsch')).toBe('en')
})
