import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import { DEFAULT_THEME, themeOf } from './themes'
import en from './i18n/en'

const FOLDER = join(__dirname, '..', 'renderer', 'src', 'themes')
const themes = [DEFAULT_THEME, ...readdirSync(FOLDER).filter((f) => f.endsWith('.css')).map((f) => f.slice(0, -4))]

test('every theme has its picture and its line in English, and its file sets the variables under its own name only (M29)', () => {
  const lines = en.settings.themes.lines as Record<string, string>
  for (const theme of themes) {
    expect(existsSync(join(FOLDER, `${theme}.webp`)), `${theme}.webp`).toBe(true)
    expect(lines[theme], `settings.themes.lines.${theme}`).toBeTruthy()
    expect(themeOf(theme), theme).toBe(theme)
    if (theme === DEFAULT_THEME) continue
    // Every rule of a theme's file starts with its name: nothing in it counts while another theme is on.
    const rules = readFileSync(join(FOLDER, `${theme}.css`), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').match(/[^{}]+(?=\{)/g) ?? []
    for (const rule of rules) for (const selector of rule.split(',')) expect(selector.trim(), `${theme}.css`).toMatch(new RegExp(`^:root\\[data-theme='${theme}'\\]`))
  }
})

test('a name that is not one is the default', () => {
  expect(themeOf('../ui')).toBe(DEFAULT_THEME)
  expect(themeOf(7)).toBe(DEFAULT_THEME)
  expect(themeOf('Slate')).toBe(DEFAULT_THEME)
})
