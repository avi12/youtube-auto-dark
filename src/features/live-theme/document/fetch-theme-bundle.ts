import { readRenderedTheme } from "@/features/live-theme/document/theme-attributes";
import { readPrefCookie, readPrefEntries, withPathPref } from "@/features/live-theme/prefs/pref-cookie";
import { PrefFlag, writePrefFlag } from "@/features/live-theme/prefs/pref-flags";
import { MessageType, pageMessenger } from "@/lib/messaging/messaging";
import { Theme } from "@/lib/theme/theme";

/**
 * A page of YouTube no one visits that renders the whole app, so a PREF cookie scoped to its path reaches no other
 * request. It is fetched with the user's own cookies, since the stylesheet's modules follow the visitor's experiments
 */
const PROBE_PATH = "/hashtag/youtubeautodarkprobe";
const HTML_TAG_PATTERN = /<html\b[^>]*>/;
const ATTRIBUTE_QUOTE = '"';

/**
 * The page fetched as the server renders it for a device showing `theme`. The server picks the theme from the PREF
 * cookie alone (no URL parameter or client hint overrides its device flag), so the request carries the user's PREF with
 * that flag set for `theme`, scoped to the probe's path. Should the response still rewrite the user's own PREF,
 * YouTube's own `onDeviceThemeChanged` records the device's theme in it again
 */
async function fetchProbePage(theme: Theme) {
  const prefCookie = readPrefCookie();
  const response = await withPathPref({
    entries: writePrefFlag({
      entries: readPrefEntries(),
      flag: PrefFlag.DEVICE_DARK_THEME,
      isSet: theme === Theme.DARK
    }),
    path: PROBE_PATH,
    request: async () => fetch(PROBE_PATH)
  });
  if (readPrefCookie() !== prefCookie) {
    await pageMessenger.sendMessage(MessageType.RECORD_DEVICE_THEME);
  }

  return response.text();
}

/** The bundle of a page of YouTube fetched in `theme`, of the same build as the served page; undefined when not found */
export async function fetchThemeBundle({ theme, build }: { theme: Theme; build: string }) {
  const html = await fetchProbePage(theme);
  const [htmlTag] = HTML_TAG_PATTERN.exec(html) ?? [];
  if (!htmlTag) {
    return undefined;
  }

  // Only the root tag is parsed, the rest of the page (about a megabyte) is searched as text
  const elHtml = new DOMParser().parseFromString(`${htmlTag}</html>`, "text/html").documentElement;
  // The build segment is in the stylesheet's URL alone; its scripts carry builds of their own
  const buildIndex = html.indexOf(`/${build}/`);
  const urlEnd = html.indexOf(ATTRIBUTE_QUOTE, buildIndex);
  const isFound = readRenderedTheme(elHtml) === theme && buildIndex >= 0 && urlEnd >= 0;
  if (!isFound) {
    return undefined;
  }

  const urlStart = html.lastIndexOf(ATTRIBUTE_QUOTE, buildIndex) + ATTRIBUTE_QUOTE.length;
  return {
    theme,
    build,
    stylesheetUrl: new URL(html.slice(urlStart, urlEnd), location.origin).href
  };
}
