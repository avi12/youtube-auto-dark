/** The two looks YouTube renders, spelled the way its `?theme=` URL parameter spells them */
export enum Theme {
  DARK = "dark",
  LIGHT = "light"
}

/** The theme a page served in `theme` switches to */
export function readOppositeTheme(theme: Theme) {
  return theme === Theme.DARK ? Theme.LIGHT : Theme.DARK;
}

/** One value per theme, made by `create`: the one place a record keyed by every theme is spelled out */
export function createPerTheme<Value>(create: (theme: Theme) => Value) {
  return {
    [Theme.DARK]: create(Theme.DARK),
    [Theme.LIGHT]: create(Theme.LIGHT)
  } as const satisfies Record<Theme, Value>;
}
