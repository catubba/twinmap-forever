// The themes there are (M29, shared/themes.ts): the default, then one for each file of themes/, which is loaded with the
// page and counts only while <html> carries its name. A theme the page has not got (a phone on an older page, a name
// from a newer app) is shown as the default.
import { DEFAULT_THEME, themeOf } from '../../shared/themes'

const files = import.meta.glob('./themes/*.css', { eager: true })

/** Every theme, the default first. */
export const THEMES = [DEFAULT_THEME, ...Object.keys(files).map((file) => file.slice('./themes/'.length, -'.css'.length)).sort()]

/** The whole page in a theme, at once. */
export function showTheme(asked: unknown): void {
  const theme = themeOf(asked)
  document.documentElement.dataset.theme = THEMES.includes(theme) ? theme : DEFAULT_THEME
}
