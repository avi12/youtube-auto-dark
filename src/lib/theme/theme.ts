/** The two looks YouTube renders, spelled the way its `?theme=` URL parameter spells them */
export enum Theme {
  DARK = "dark",
  LIGHT = "light"
}

/** The theme a page served in `theme` switches to */
export function readOppositeTheme(theme: Theme) {
  return theme === Theme.DARK ? Theme.LIGHT : Theme.DARK;
}
