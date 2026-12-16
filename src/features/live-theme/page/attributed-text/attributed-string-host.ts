import { textHostDataSchema } from "@/features/live-theme/page/attributed-text/attributed-text-schema";
import { stripStyleRuns } from "@/features/live-theme/page/attributed-text/nested-style-runs";
import {
  learnThemeColorPairs,
  remapBakedColors,
  type ThemeColorPairs
} from "@/features/live-theme/page/attributed-text/theme-colors";
import { type Theme } from "@/lib/theme/theme";
import { z } from "@/lib/zod";
import { createGuard } from "@/lib/zod-guard";

/**
 * Attributed text renders each run's resolved color inline, inside `yt-attributed-string` or, where a view model draws
 * its text itself (a channel header's handle), inside a `.ytAttributedStringHost` span
 */
const RENDERED_COLOR_SELECTOR = ":is(yt-attributed-string, .ytAttributedStringHost) [style*='color']";

/**
 * Text is rendered by signal components behind a wrapper (`yt-attributed-string`, `yt-page-header-renderer`):
 * `rawProps.data` reads their data, `setters.data` sets it
 */
const isSignalHost = createGuard(
  z.object({
    rawProps: z.object({
      data: z.function({
        input: [],
        output: z.unknown()
      })
    }),
    setters: z.object({
      data: z.function({
        input: [textHostDataSchema],
        output: z.void()
      })
    })
  })
);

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

      if (isSignalHost(elAncestor)) {
        elHosts.add(elAncestor);
        break;
      }

      elAncestor = elAncestor.parentElement;
    }
  }
  return elHosts;
}

function readAttributedString(elHost: Element) {
  if (!isSignalHost(elHost)) {
    return undefined;
  }

  const parsedText = textHostDataSchema.safeParse(elHost.rawProps.data());
  return parsedText.success
    ? {
        text: parsedText.data,
        setData: elHost.setters.data
      }
    : undefined;
}

export type AttributedStringUpdate = NonNullable<ReturnType<typeof readAttributedString>>;

/** Reads every element's attributed string and teaches `colorPairs` the pairs they carry */
export function readLearnedAttributedStrings({
  elHosts,
  colorPairs
}: {
  elHosts: Iterable<Element>;
  colorPairs: ThemeColorPairs;
}) {
  const strings = [...elHosts].map(readAttributedString).filter(attributedString => attributedString !== undefined);
  learnThemeColorPairs({
    texts: strings.map(({ text }) => text),
    colorPairs
  });
  return strings;
}

/** Each string's update with the colors the server baked for the other theme translated to `theme` */
export function remapAttributedStrings({
  strings,
  colorPairs,
  theme
}: {
  strings: AttributedStringUpdate[];
  colorPairs: ThemeColorPairs;
  theme: Theme;
}) {
  return strings.map(({ text, setData }) => ({
    setData,
    text: remapBakedColors({
      text,
      colorPairs,
      theme
    })
  }));
}

/**
 * The renderer reads the theme on every render but compares the style runs below its data with what it last drew, so
 * each host renders once without style runs, at any depth, then with its (possibly remapped) data. A setter renders
 * synchronously, so both passes land in the task that switched the theme, before the browser paints
 */
export function rerenderAttributedStrings(updates: AttributedStringUpdate[]) {
  for (const { setData, text } of updates) {
    setData(textHostDataSchema.parse(stripStyleRuns(text)));
  }
  for (const { setData, text } of updates) {
    setData(text);
  }
}
