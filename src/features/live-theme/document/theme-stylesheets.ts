import { isLinkElement } from "@/lib/dom-guards";
import { type Theme } from "@/lib/theme/theme";

/**
 * The path segment of YouTube's bundle URLs naming their build (`k=ytmainappweb.base_module_set.<hash>…`); the others
 * pick the theme's modules and sign the URL, so another theme's URL cannot be derived, only recorded
 */
const BUILD_SEGMENT_PREFIX = "k=";
/** A media query nothing matches: the stylesheet loads and parses ahead of a switch and applies to nothing */
const NO_MEDIA = "not all";
const ALL_MEDIA = "all";

/** The stylesheet the server picked for its theme, its link and the build it belongs to */
export function readServedStylesheet(islandSheet: CSSStyleSheet | undefined) {
  const elLink = islandSheet?.ownerNode;
  if (!isLinkElement(elLink)) {
    return undefined;
  }

  const build = new URL(elLink.href).pathname.split("/").find(segment => segment.startsWith(BUILD_SEGMENT_PREFIX));
  return build
    ? {
        elLink,
        build
      }
    : undefined;
}

/**
 * YouTube's stylesheet for the other theme, loaded beside the served one ahead of a switch. A switch to the other theme
 * shows it in place of the served one, so its few rules the served one lacks (the `:root:root` overrides, gradients
 * baked with the theme's background) apply as on a page served in it. Until it has loaded, the served one stays
 */
export function createThemeStylesheets({ elServed, serverTheme }: { elServed: HTMLLinkElement; serverTheme: Theme }) {
  let elOther: HTMLLinkElement | undefined;

  return {
    /** Loads the other theme's stylesheet from `url`, applying to nothing; settles once it has loaded */
    async load(url: string) {
      // A copy of this script that ran before (a dev server swap) has added it already
      const elExisting = [...document.querySelectorAll("link")].find(elLink => elLink.href === url);
      const elLink = elExisting ?? document.createElement("link");
      elOther = elLink;

      if (elLink.sheet) {
        return;
      }

      const loaded = new Promise<void>((resolve, reject) => {
        elLink.addEventListener("load", () => {
          resolve();
        });
        elLink.addEventListener("error", () => {
          reject(new Error(`YouTube's stylesheet for the other theme did not load: ${url}`));
        });
      });
      if (!elExisting) {
        elLink.rel = "stylesheet";
        elLink.media = NO_MEDIA;
        elLink.href = url;
        elServed.after(elLink);
      }

      await loaded;
    },
    /** Shows `theme`'s stylesheet, if loaded; whether the stylesheet applying is `theme`'s own */
    show(theme: Theme) {
      const isServerTheme = theme === serverTheme;
      const otherSheet = elOther?.sheet;
      const isOtherShown = !isServerTheme && Boolean(otherSheet);
      // The loaded sheet's own media list, not the link's attribute: Firefox loads the sheet again when that changes, and
      // until then no stylesheet applies
      if (otherSheet) {
        otherSheet.media.mediaText = isOtherShown ? ALL_MEDIA : NO_MEDIA;
      }

      if (elServed.sheet) {
        elServed.sheet.disabled = isOtherShown;
      }

      return isServerTheme || isOtherShown;
    }
  };
}
