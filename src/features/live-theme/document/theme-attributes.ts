import { Theme } from "@/lib/theme/theme";

enum ThemeAttribute {
  DARK = "dark",
  LIGHT = "light"
}

/**
 * YouTube renders its theme once per load as `<html dark>`; the app's DARK_THEME_TOKEN reads it from there. `elHtml` is
 * another document's, for a page fetched rather than shown
 */
export function readRenderedTheme(elHtml = document.documentElement) {
  return elHtml.hasAttribute(ThemeAttribute.DARK) ? Theme.DARK : Theme.LIGHT;
}

/**
 * The server ships `:root` tokens for the theme it rendered, plus `[dark]` and `[light]` rules meant for islands. On
 * `<html>` the island re-points the tokens that variables declared there (live chat's `html[dark]` ones) resolve from.
 * The stylesheet's few `:root:root` tokens outrank it there, so while they are the other theme's (`isThemeStylesheet`
 * false: the page shows the theme the server did not render, and YouTube's stylesheet for it has not loaded), `<body>`,
 * which every visible surface lives under, carries the island too; otherwise it carries none, as on a page served in
 * the theme
 */
export function writeThemeAttributes({ theme, isThemeStylesheet }: { theme: Theme; isThemeStylesheet: boolean }) {
  const isDark = theme === Theme.DARK;
  const { documentElement: elHtml, body: elBody } = document;
  elHtml.toggleAttribute(ThemeAttribute.DARK, isDark);
  elHtml.toggleAttribute(ThemeAttribute.LIGHT, !isDark);
  elBody.toggleAttribute(ThemeAttribute.DARK, isDark && !isThemeStylesheet);
  elBody.toggleAttribute(ThemeAttribute.LIGHT, !isDark && !isThemeStylesheet);
}
