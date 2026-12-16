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
 * YouTube's stylesheet for the other theme, recorded on a page served in it, loaded beside the served one ahead of a
 * switch. A switch to the other theme shows it in place of the served one, so its few rules the served one lacks (the
 * `:root:root` overrides, gradients baked with the theme's background) apply as on a page served in it. Until it has
 * loaded, the served one stays; `loaded` settles when it has
 */
export function createThemeStylesheets({
  elServed,
  serverTheme,
  otherUrl
}: {
  elServed: HTMLLinkElement;
  serverTheme: Theme;
  otherUrl: string;
}) {
  // A copy of this script that ran before (a dev server swap) has added it already
  const elExisting = [...document.querySelectorAll("link")].find(elLink => elLink.href === otherUrl);
  const elOther = elExisting ?? document.createElement("link");
  const loaded = new Promise<void>((resolve, reject) => {
    if (elOther.sheet) {
      resolve();
      return;
    }

    elOther.addEventListener("load", () => {
      resolve();
    });
    elOther.addEventListener("error", () => {
      reject(new Error(`YouTube's stylesheet for the other theme did not load: ${otherUrl}`));
    });
  });
  if (!elExisting) {
    elOther.rel = "stylesheet";
    elOther.media = NO_MEDIA;
    elOther.href = otherUrl;
    elServed.after(elOther);
  }

  return {
    loaded,
    /** Shows `theme`'s stylesheet, if loaded; whether the stylesheet applying is `theme`'s own */
    show(theme: Theme) {
      const isServerTheme = theme === serverTheme;
      const isOtherShown = !isServerTheme && elOther.sheet !== null;
      elOther.media = isOtherShown ? ALL_MEDIA : NO_MEDIA;

      if (elServed.sheet) {
        elServed.sheet.disabled = isOtherShown;
      }

      return isServerTheme || isOtherShown;
    }
  };
}
