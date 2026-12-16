import { type ThemeChange } from "@/lib/theme/theme-change";
import { z } from "@/lib/zod";
import { createGuard } from "@/lib/zod-guard";

/**
 * The namespace YouTube's module loader shares its exports through (`(function(_){...}).call(this,
 * this.default_base_module_set)`), the export names in it minified
 */
const MODULE_SET_KEY = "default_base_module_set";
/** The stylesheet's name for a color token: `--yt-sys-color-baseline--text-primary` is `TEXT_PRIMARY` in the table */
const COLOR_TOKEN_PREFIX = "--yt-sys-color-baseline--";
/** The literal only YouTube's color resolver holds: it strips it from the reference it is given */
const RESOLVER_MARK = '"YT_SYS_COLOR_BASELINE_REFERENCE_"';
/**
 * YouTube's override setter, minified: `function(G){for(let [y,k]of Object.entries(G))guV[y]=k??void 0}`. The
 * resolver reads its overrides before the bundle's table
 */
const OVERRIDE_SETTER_SOURCE =
  /^function\(\w+\)\{for\(let \[(\w+),(\w+)\]of Object\.entries\(\w+\)\)\w+\[\1\]=\2\?\?void 0\}$/;
/** Both functions are one-liners; longer sources are skipped without being matched */
const MAX_SOURCE_LENGTH = 200;

const hasModuleSet = createGuard(z.object({ [MODULE_SET_KEY]: z.object({}) }));

const isColorResolver = createGuard(
  z.function({
    input: [z.string()],
    output: z.unknown()
  })
);

const isOverrideSetter = createGuard(
  z.function({
    input: [z.record(z.string(), z.string())],
    output: z.void()
  })
);

/** A one-argument export of YouTube's module set whose source matches `isMatch`, if exactly one does */
function findExport({ exports, isMatch }: { exports: unknown[]; isMatch: (source: string) => boolean }) {
  const matches = exports.filter(value => {
    if (typeof value !== "function" || value.length !== 1) {
      return false;
    }

    const source = Function.prototype.toString.call(value);
    return source.length <= MAX_SOURCE_LENGTH && isMatch(source);
  });
  return matches.length === 1 ? matches[0] : undefined;
}

/** YouTube's color resolver and its override setter, or undefined when a new bundle no longer has them as one each */
function findColorTable() {
  if (!hasModuleSet(window)) {
    return undefined;
  }

  const moduleSet: Record<string, unknown> = window[MODULE_SET_KEY];
  const exports = Object.values(moduleSet);
  const resolve = findExport({
    exports,
    isMatch: source => source.includes(RESOLVER_MARK)
  });
  const override = findExport({
    exports,
    isMatch: source => OVERRIDE_SETTER_SOURCE.test(source)
  });
  const isFound = isColorResolver(resolve) && isOverrideSetter(override);
  return isFound
    ? {
        resolve,
        override
      }
    : undefined;
}

/** The table's entries for the color tokens among `islandTokens` */
function toTableColors(islandTokens: Record<string, string>) {
  return Object.fromEntries(
    Object.entries(islandTokens)
      .filter(([name]) => name.startsWith(COLOR_TOKEN_PREFIX))
      .map(([name, value]) => [name.slice(COLOR_TOKEN_PREFIX.length).toUpperCase().replaceAll("-", "_"), value])
  );
}

/**
 * Components that resolve a `colorToken` in their data (a channel header's metadata row) do it in JS, from a color
 * table baked into the bundle the server sent for the page's theme: there is one bundle per theme, and nothing changes
 * the table after load. Its own override setter takes the new theme's colors: those a page served in that theme
 * resolved, when one was recorded, else those the page stylesheet declares for it, which lack the few the bundle
 * overrides. The server theme's own colors, read before the first override, are put back on the way back to it
 */
export function createColorTable() {
  const colorTable = findColorTable();
  const serverColors: Record<string, string> = {};

  /** The colors the table resolves for the server's theme, of the color tokens among `islandTokens` */
  function readServerColors(islandTokens: Record<string, string>) {
    if (!colorTable) {
      return serverColors;
    }

    for (const key of Object.keys(toTableColors(islandTokens))) {
      const serverColor = colorTable.resolve(key);
      const isFirstSeen = !(key in serverColors) && typeof serverColor === "string";
      if (isFirstSeen) {
        serverColors[key] = serverColor;
      }
    }
    return serverColors;
  }

  return {
    readServerColors,
    apply({ islandTokens, isServerTheme, tableColors }: Omit<ThemeChange, "theme">) {
      if (!colorTable) {
        return;
      }

      readServerColors(islandTokens);
      // Only colors the bundle's table holds: one it lacks is resolved by no component
      const islandColors = Object.fromEntries(
        Object.entries(toTableColors(islandTokens)).filter(([key]) => key in serverColors)
      );
      colorTable.override(isServerTheme ? serverColors : (tableColors ?? islandColors));
    }
  };
}

export type ColorTable = ReturnType<typeof createColorTable>;
