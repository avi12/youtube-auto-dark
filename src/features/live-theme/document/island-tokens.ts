import { isCssGroupingRule, isCssStyleRule } from "@/lib/dom-guards";
import { createPerTheme, Theme } from "@/lib/theme/theme";

const CUSTOM_PROPERTY_PREFIX = "--";

/** YouTube's token islands, which its page stylesheet ships for both themes */
const ISLAND_SELECTORS = {
  [Theme.DARK]: "[dark]",
  [Theme.LIGHT]: "[light]"
} as const satisfies Record<Theme, string>;

/** The theme whose island `rule` declares: its selector alone (`[dark]`) or as one of a list (`[dark], html[dark]`) */
function readIslandTheme({ selectorText }: CSSStyleRule) {
  const selectors = selectorText.split(",").map(selector => selector.trim());
  return Object.values(Theme).find(theme => selectors.includes(ISLAND_SELECTORS[theme]));
}

/** A cross-origin stylesheet (the player's, an ad's) refuses reads; it holds no island either */
function readRules(sheet: CSSStyleSheet) {
  try {
    return [...sheet.cssRules];
  } catch {
    return [];
  }
}

function collectIslandTokens({ rules, tokens }: { rules: CSSRule[]; tokens: Record<Theme, Map<string, string>> }) {
  for (const rule of rules) {
    // Not exclusive: where CSS nesting makes every style rule a grouping rule too (Firefox), it is read as both
    if (isCssGroupingRule(rule)) {
      collectIslandTokens({
        rules: [...rule.cssRules],
        tokens
      });
    }

    if (!isCssStyleRule(rule)) {
      continue;
    }

    const theme = readIslandTheme(rule);
    if (!theme) {
      continue;
    }

    for (const name of rule.style) {
      if (name.startsWith(CUSTOM_PROPERTY_PREFIX)) {
        tokens[theme].set(name, rule.style.getPropertyValue(name).trim());
      }
    }
  }
}

function countTokens(tokens: Record<Theme, Map<string, string>>) {
  return Object.values(tokens).reduce((count, themeTokens) => count + themeTokens.size, 0);
}

/**
 * Reads, never writes: the token values YouTube's own page stylesheet declares for each theme (its hashed `--t…` tokens,
 * the `--yt-sys-color-baseline--…` colors), and that stylesheet, the one the server picked for its theme. Walking every
 * rule takes tens of milliseconds, so it runs once, before any switch, for both themes at a time: the islands are in the
 * page stylesheet, loaded before YouTube's first rendered page
 */
export function readIslandTokens() {
  const tokens = createPerTheme(() => new Map<string, string>());
  let islandSheet: CSSStyleSheet | undefined;
  for (const sheet of document.styleSheets) {
    const tokenCount = countTokens(tokens);
    collectIslandTokens({
      rules: readRules(sheet),
      tokens
    });
    const isIslandSheet = !islandSheet && countTokens(tokens) > tokenCount;
    if (isIslandSheet) {
      islandSheet = sheet;
    }
  }
  return {
    tokens: createPerTheme(theme => Object.fromEntries(tokens[theme])),
    islandSheet
  };
}
