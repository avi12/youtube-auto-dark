import {
  isSignalComponent,
  readSignalComponent,
  rerenderSignalComponents,
  type SignalComponentUpdate
} from "@/features/live-theme/page/signal-host";
import { isElement } from "@/lib/dom-guards";

/**
 * The keys of data a component resolves for the theme while it renders: a themed palette (`darkThemePalette` /
 * `lightThemePalette`), a color token (`colorToken.ytSysColorBaselineReference`, resolved through the color table),
 * a color with a value per theme (`darkTheme` / `lightTheme`)
 */
const THEMED_KEYS: ReadonlySet<string> = new Set([
  "darkTheme",
  "lightTheme",
  "darkThemePalette",
  "lightThemePalette",
  "ytSysColorBaselineReference"
]);
/**
 * The themed parts of a component's data it draws only under the pointer: a video card's hover and touch tint
 * (`onFocusEffect.onFocusColor.darkTheme`, falling back to `themedPalette`, which also colors its menu button's hover)
 */
const HOVER_ONLY_KEYS: Readonly<Record<string, ReadonlySet<string>>> = {
  "yt-lockup-view-model": new Set(["onFocusEffect", "themedPalette"])
};
const NO_HOVER_ONLY_KEYS: ReadonlySet<string> = new Set();

/** How much of a component's look depends on the theme it last rendered in */
enum ThemedPart {
  NONE,
  /** Only what it draws under the pointer, unseen until the pointer reaches it */
  HOVER_TINT,
  /** Colors it shows now */
  SHOWN
}

/** The most visible themed part anywhere in `value`; stops at the first shown one, and copies nothing (a lockup's data
 * is ~20 KB) */
function readThemedPart({ value, hoverOnlyKeys }: { value: unknown; hoverOnlyKeys: ReadonlySet<string> }) {
  if (typeof value !== "object" || value === null) {
    return ThemedPart.NONE;
  }

  let part = ThemedPart.NONE;
  for (const [key, child] of Object.entries(value)) {
    if (hoverOnlyKeys.has(key)) {
      part = Math.max(part, ThemedPart.HOVER_TINT);
      continue;
    }

    const childPart = THEMED_KEYS.has(key)
      ? ThemedPart.SHOWN
      : readThemedPart({
          value: child,
          hoverOnlyKeys
        });
    if (childPart === ThemedPart.SHOWN) {
      return ThemedPart.SHOWN;
    }

    part = Math.max(part, childPart);
  }
  return part;
}

/**
 * Signal components pick the theme's half of their data only while they render (`html[dark]` is read, not watched),
 * so each whose data has a themed part renders again. One whose only themed part is its hover tint (every video card's)
 * renders again now only if the pointer is on it: a feed holds hundreds, at most a millisecond each, so the rest wait
 * for the pointer to reach them, which renders them before YouTube's own enter handlers draw the tint
 */
export function createThemedComponents() {
  let elStaleHoverTints = new WeakSet<Element>();

  document.addEventListener(
    "pointerover",
    event => {
      for (const target of event.composedPath()) {
        const isStale = isElement(target) && elStaleHoverTints.has(target);
        if (!isStale) {
          continue;
        }

        elStaleHoverTints.delete(target);
        const update = readSignalComponent(target);
        if (update) {
          rerenderSignalComponents([update]);
        }
      }
    },
    { capture: true }
  );

  return {
    /** The components showing colors of the old theme, to render again; `elRendered` holds those another step renders */
    readUpdates(elRendered: ReadonlySet<Element>) {
      elStaleHoverTints = new WeakSet();
      const updates: SignalComponentUpdate[] = [];
      for (const elHost of document.body.getElementsByTagName("*")) {
        const update = isSignalComponent(elHost) && !elRendered.has(elHost) ? readSignalComponent(elHost) : undefined;
        if (!update) {
          continue;
        }

        const part = readThemedPart({
          value: update.data,
          hoverOnlyKeys: HOVER_ONLY_KEYS[elHost.localName] ?? NO_HOVER_ONLY_KEYS
        });
        const isShownNow = part === ThemedPart.SHOWN || (part === ThemedPart.HOVER_TINT && elHost.matches(":hover"));
        if (isShownNow) {
          updates.push(update);
        } else if (part === ThemedPart.HOVER_TINT) {
          elStaleHoverTints.add(elHost);
        }
      }
      return updates;
    }
  };
}

export type ThemedComponents = ReturnType<typeof createThemedComponents>;
