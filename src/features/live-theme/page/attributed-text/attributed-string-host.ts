import {
  learnThemeColorPairs,
  remapBakedColors,
  type ThemeColorPairs
} from "@/features/live-theme/page/attributed-text/theme-colors";
import { isSignalComponent, readSignalComponent } from "@/features/live-theme/page/signal-host";
import { type Theme } from "@/lib/theme/theme";

/**
 * Attributed text renders each run's resolved color inline, inside `yt-attributed-string` or, where a view model draws
 * its text itself (a channel header's handle), inside a `.ytAttributedStringHost` span
 */
const RENDERED_COLOR_SELECTOR = ":is(yt-attributed-string, .ytAttributedStringHost) [style*='color']";

/** The nearest component rendering each colored text under `root`, `root` included */
export function findTextHosts(elRoot: Element) {
  const elColoredTexts = [...elRoot.querySelectorAll(RENDERED_COLOR_SELECTOR)];
  if (elRoot.matches(RENDERED_COLOR_SELECTOR)) {
    elColoredTexts.push(elRoot);
  }

  const elHosts = new Set<Element>();
  // Runs of one text share their ancestors, so each is checked once: a walk reaching a checked one has its answer
  const elChecked = new Set<Element>();
  for (const elColoredText of elColoredTexts) {
    let elAncestor: Element | null = elColoredText;
    while (elAncestor && !elChecked.has(elAncestor)) {
      elChecked.add(elAncestor);

      if (isSignalComponent(elAncestor)) {
        elHosts.add(elAncestor);
        break;
      }

      elAncestor = elAncestor.parentElement;
    }
  }
  return elHosts;
}

/**
 * Each host's attributed string as an update, with the colors the server baked for the other theme translated to
 * `theme` (`isTranslated` when it had any); the pairs its color maps carry join `colorPairs` first
 */
export function readTextUpdates({
  elHosts,
  theme,
  colorPairs
}: {
  elHosts: Iterable<Element>;
  theme: Theme;
  colorPairs: ThemeColorPairs;
}) {
  const strings = [...elHosts].map(readSignalComponent).filter(update => update !== undefined);
  learnThemeColorPairs({
    texts: strings.map(({ data }) => data),
    colorPairs
  });
  return strings.map(({ data, setData }) => {
    const translated = remapBakedColors({
      text: data,
      colorPairs,
      theme
    });
    return {
      setData,
      data: translated,
      isTranslated: translated !== data
    };
  });
}
