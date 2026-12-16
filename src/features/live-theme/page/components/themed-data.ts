import { textHostDataSchema } from "@/features/live-theme/page/attributed-text/attributed-text-schema";
import {
  isSignalComponent,
  readSignalComponent,
  rerenderSignalComponents,
  type SignalComponentUpdate
} from "@/features/live-theme/page/signal-host";
import { Theme } from "@/lib/theme/theme";

/** The data keys holding one value per theme, a pair to a value: a color (`stackColor`, `onFocusColor`), a palette */
const THEME_PAIRS = [
  {
    [Theme.DARK]: "darkTheme",
    [Theme.LIGHT]: "lightTheme"
  },
  {
    [Theme.DARK]: "darkThemePalette",
    [Theme.LIGHT]: "lightThemePalette"
  }
] as const satisfies Record<Theme, string>[];
/** A color token, resolved through the color table while the component renders */
const COLOR_TOKEN_KEY = "ytSysColorBaselineReference";
const THEMED_KEYS: ReadonlySet<string> = new Set([
  ...THEME_PAIRS.flatMap(pair => Object.values(pair)),
  COLOR_TOKEN_KEY
]);
/**
 * How far beyond the viewport, in viewport heights, a component counts as about to be seen: those within render in the
 * switch, the rest just before they scroll this close
 */
const NEAR_VIEWPORT_HEIGHTS = 1;
const PERCENT = 100;

/** Whether a themed key sits anywhere in `value`; stops at the first, and copies nothing (a card's data is ~20 KB) */
function hasThemedPart(value: unknown) {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  for (const [key, child] of Object.entries(value)) {
    const isThemed = THEMED_KEYS.has(key) || hasThemedPart(child);
    if (isThemed) {
      return true;
    }
  }
  return false;
}

/**
 * `value` with both halves of every theme pair set to `theme`'s value: a component that read the theme once, when it
 * was created (a playlist's stack), draws its half, now right whichever it holds. Objects on the way to a pair are
 * copied, the rest shared, and each copy is mapped to its source in `originals`, so a later switch starts from the
 * server's values
 */
function collapseThemePairs({
  value,
  theme,
  originals
}: {
  value: unknown;
  theme: Theme;
  originals: WeakMap<object, object>;
}) {
  if (typeof value !== "object" || value === null) {
    return value;
  }

  const source = originals.get(value) ?? value;
  let isChanged = source !== value;
  const entries = Object.entries(source).map(([key, child]) => {
    const childCopy: unknown = collapseThemePairs({
      value: child,
      theme,
      originals
    });
    isChanged ||= childCopy !== child;
    return [key, childCopy] as const;
  });
  const pair = THEME_PAIRS.find(themePair => Object.values(themePair).every(key => key in source));
  const isUnchanged = !pair && !isChanged;
  if (isUnchanged) {
    return value;
  }

  if (Array.isArray(source)) {
    return entries.map(([, child]) => child);
  }

  const copy: Record<string, unknown> = Object.fromEntries(entries);
  if (pair) {
    const themeValue = copy[pair[theme]];
    for (const key of Object.values(pair)) {
      copy[key] = themeValue;
    }
  }

  originals.set(copy, source);
  return copy;
}

/** Whether `elHost` is on screen or within `NEAR_VIEWPORT_HEIGHTS` of it */
function isNearViewport(elHost: Element) {
  const { top, bottom } = elHost.getBoundingClientRect();
  const margin = innerHeight * NEAR_VIEWPORT_HEIGHTS;
  return bottom >= -margin && top <= innerHeight + margin;
}

/**
 * Signal components pick the theme's half of their data only while they render (`html[dark]` is read, not watched),
 * and a few only when created, so each whose data has a themed part renders again, its theme pairs collapsed to the
 * new theme. A feed holds hundreds of such components (every video card's hover tint), so only those on screen or
 * near it render in the switch; the rest render as they come near, through an IntersectionObserver
 */
export function createThemedComponents() {
  const originals = new WeakMap<object, object>();
  let theme = Theme.DARK;

  function collapse({ setData, data }: SignalComponentUpdate) {
    return {
      setData,
      data: textHostDataSchema.parse(
        collapseThemePairs({
          value: data,
          theme,
          originals
        })
      )
    };
  }

  const nearViewportObserver = new IntersectionObserver(
    entries => {
      const updates: SignalComponentUpdate[] = [];
      for (const { target, isIntersecting } of entries) {
        const update = isIntersecting ? readSignalComponent(target) : undefined;
        if (update) {
          nearViewportObserver.unobserve(target);
          updates.push(collapse(update));
        }
      }
      rerenderSignalComponents(updates);
    },
    { rootMargin: `${NEAR_VIEWPORT_HEIGHTS * PERCENT}% 0px` }
  );

  return {
    /**
     * The components on screen or near it showing colors of the old theme, to render again in `newTheme`; those further
     * away are left to the observer. `elRendered` holds those another step renders
     */
    readUpdates({ elRendered, newTheme }: { elRendered: ReadonlySet<Element>; newTheme: Theme }) {
      theme = newTheme;
      nearViewportObserver.disconnect();
      const updates: SignalComponentUpdate[] = [];
      for (const elHost of document.body.getElementsByTagName("*")) {
        const update = isSignalComponent(elHost) && !elRendered.has(elHost) ? readSignalComponent(elHost) : undefined;
        const isThemed = update !== undefined && hasThemedPart(update.data);
        if (!isThemed) {
          continue;
        }

        if (isNearViewport(elHost)) {
          updates.push(collapse(update));
        } else {
          nearViewportObserver.observe(elHost);
        }
      }
      return updates;
    }
  };
}

export type ThemedComponents = ReturnType<typeof createThemedComponents>;
