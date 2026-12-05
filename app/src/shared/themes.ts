// The look of the whole app (M29): Twinmap, as ui.css makes it, and each other theme a file of renderer/src/themes/ named
// after it, which sets the variables of ui.css (and any rule of its own) under :root[data-theme='<its name>']. The map is
// not the theme's (M21): the variables --game-* and --map-* stay as they are.

/** The theme of a player who never chose one: the app as it has always looked. */
export const DEFAULT_THEME = 'twinmap'

/** A theme's name as it is kept and told: small letters, figures and dashes; anything else is the default. */
export const themeOf = (asked: unknown): string => (typeof asked === 'string' && /^[a-z][a-z0-9-]{0,31}$/.test(asked) ? asked : DEFAULT_THEME)
