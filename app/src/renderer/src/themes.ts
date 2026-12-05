// The themes there are (M29, shared/themes.ts): the default, then one for each file of themes/, which is loaded with the
// page and counts only while <html> carries its name. A theme the page has not got (a phone on an older page, a name
// from a newer app) is shown as the default.
import { DEFAULT_THEME, themeOf } from '../../shared/themes'

const files = import.meta.glob('./themes/*.css', { eager: true })
// The picture of each theme for its card in Settings (themes/<name>.webp, made by design/themes/minis.js): an address
// only, the picture itself loaded when the card is drawn.
const pictures = import.meta.glob<string>('./themes/*.webp', { eager: true, query: '?url', import: 'default' })
const nameOf = (file: string): string => file.slice('./themes/'.length, file.lastIndexOf('.'))

/** Every theme, the default first. */
export const THEMES = [DEFAULT_THEME, ...Object.keys(files).map(nameOf).sort()]

/** The picture of a theme's card, by its name. */
export const THEME_PICTURES: Record<string, string> = Object.fromEntries(Object.entries(pictures).map(([file, url]) => [nameOf(file), url]))

/** A theme's name as the player reads it: a name, the same in every language. */
export const themeName = (theme: string): string => theme.charAt(0).toUpperCase() + theme.slice(1)

/** The whole page in a theme, at once. */
export function showTheme(asked: unknown): void {
  const theme = themeOf(asked), root = document.documentElement, shown = THEMES.includes(theme) ? theme : DEFAULT_THEME
  // Only when it is another: the same name written again would still have the page's style looked at anew.
  if (root.dataset.theme !== shown) root.dataset.theme = shown
}
