import { fetchThemeBundle } from "@/features/live-theme/document/fetch-theme-bundle";
import { createThemeStylesheets, readServedStylesheet } from "@/features/live-theme/document/theme-stylesheets";
import { extensionMessenger, MessageType } from "@/lib/messaging/messaging";
import { readOppositeTheme, type Theme } from "@/lib/theme/theme";

/**
 * Finds and loads YouTube's stylesheet for the theme the server did not render, and records this page's: from the
 * record of a page of the same build, else from a page fetched in that theme now. A theme the server would not render
 * on request (light, while the device shows dark) is recorded as such and fetched on the first switch to it, once the
 * device shows it; its stylesheet then comes in after the switch, and `onLoad` shows it
 */
export async function prepareThemeStylesheets({
  serverTheme,
  islandSheet,
  onLoad
}: {
  serverTheme: Theme;
  islandSheet: CSSStyleSheet | undefined;
  onLoad: () => void;
}) {
  const served = readServedStylesheet(islandSheet);
  if (!served) {
    return undefined;
  }

  const { build } = served;
  const otherTheme = readOppositeTheme(serverTheme);
  const stylesheets = createThemeStylesheets({
    elServed: served.elLink,
    serverTheme
  });
  let loading: Promise<void> | undefined;

  async function fetchStylesheetUrl() {
    const bundle = await fetchThemeBundle({
      theme: otherTheme,
      build
    });
    if (bundle) {
      await extensionMessenger.sendMessage(MessageType.EXCHANGE_THEME_BUNDLE, bundle);
    }

    return bundle?.stylesheetUrl;
  }

  function startLoading(url: Promise<string | undefined>) {
    loading = url
      .then(async stylesheetUrl => {
        if (!stylesheetUrl) {
          // Nothing to load yet: the next switch to the theme fetches again
          loading = undefined;
          return;
        }

        await stylesheets.load(stylesheetUrl);
        onLoad();
      })
      .catch((error: unknown) => {
        loading = undefined;
        console.error(error);
      });
  }

  const recorded = await extensionMessenger.sendMessage(MessageType.EXCHANGE_THEME_BUNDLE, {
    theme: serverTheme,
    build,
    stylesheetUrl: served.elLink.href
  });
  // A record without a URL is a theme the server would not render on request: it waits for a switch to it
  if (!recorded || recorded.stylesheetUrl) {
    startLoading(recorded ? Promise.resolve(recorded.stylesheetUrl) : fetchStylesheetUrl());
  }

  return {
    /** Shows `theme`'s stylesheet, if loaded; whether the stylesheet applying is `theme`'s own */
    show(theme: Theme) {
      const isThemeStylesheet = stylesheets.show(theme);
      if (!isThemeStylesheet && !loading) {
        startLoading(fetchStylesheetUrl());
      }

      return isThemeStylesheet;
    }
  };
}
