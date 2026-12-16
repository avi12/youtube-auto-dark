import { readRenderedTheme } from "@/features/live-theme/document/theme-attributes";
import { type Theme } from "@/lib/theme/theme";

/**
 * The page fetched for a theme's stylesheet URL: YouTube's home, which every visitor gets. It is fetched with the
 * user's own cookies, since the stylesheet's modules follow the visitor's experiments
 */
const THEME_PAGE_PATH = "/";
/**
 * YouTube's own parameter for the theme to render. It wins over the device theme the browser reports
 * (`Sec-CH-Prefers-Color-Scheme`) for dark only, so a page asked for light while the device shows dark comes back dark
 */
const THEME_PARAMETER = "theme";
const HTML_TAG_PATTERN = /<html\b[^>]*>/;
const ATTRIBUTE_QUOTE = '"';

/**
 * The bundle of a page of YouTube fetched in `theme`, of the same build as the served page: its stylesheet URL, or
 * none when the page came back in the other theme. Undefined when the page or the URL is not found
 */
export async function fetchThemeBundle({ theme, build }: { theme: Theme; build: string }) {
  const url = new URL(THEME_PAGE_PATH, location.origin);
  url.searchParams.set(THEME_PARAMETER, theme);
  const html = await (await fetch(url)).text();
  const [htmlTag] = HTML_TAG_PATTERN.exec(html) ?? [];
  if (!htmlTag) {
    return undefined;
  }

  // Only the root tag is parsed, the rest of the page (about a megabyte) is searched as text
  const elHtml = new DOMParser().parseFromString(`${htmlTag}</html>`, "text/html").documentElement;
  if (readRenderedTheme(elHtml) !== theme) {
    return {
      theme,
      build
    };
  }

  // The build segment is in the stylesheet's URL alone; its scripts carry builds of their own
  const buildIndex = html.indexOf(`/${build}/`);
  const urlStart = html.lastIndexOf(ATTRIBUTE_QUOTE, buildIndex) + ATTRIBUTE_QUOTE.length;
  const urlEnd = html.indexOf(ATTRIBUTE_QUOTE, buildIndex);
  const isFound = buildIndex >= 0 && urlEnd >= 0;
  return isFound
    ? {
        theme,
        build,
        stylesheetUrl: new URL(html.slice(urlStart, urlEnd), location.origin).href
      }
    : undefined;
}
