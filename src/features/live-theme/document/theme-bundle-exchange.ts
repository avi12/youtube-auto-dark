import { createThemeStylesheets, readServedStylesheet } from "@/features/live-theme/document/theme-stylesheets";
import { extensionMessenger, MessageType, pageMessenger } from "@/lib/messaging/messaging";
import { type Theme } from "@/lib/theme/theme";
import { tableColorsSchema, themeBundleSchema } from "@/lib/theme/theme-bundle";

/**
 * Records the bundle this page was served (its stylesheet and its color table's colors) and returns what a switch needs
 * of the other theme's, when a page served in it was recorded for the same build: its color table's colors, and its
 * stylesheet, loading beside the served one
 */
export async function exchangeThemeBundles({
  serverTheme,
  islandSheet,
  serverIslandTokens
}: {
  serverTheme: Theme;
  islandSheet: CSSStyleSheet | undefined;
  serverIslandTokens: Record<string, string>;
}) {
  const served = readServedStylesheet(islandSheet);
  if (!served) {
    return undefined;
  }

  const tableColors = tableColorsSchema.parse(
    await pageMessenger.sendMessage(MessageType.READ_SERVER_TABLE_COLORS, serverIslandTokens)
  );
  const otherBundle = themeBundleSchema.safeParse(
    await extensionMessenger.sendMessage(MessageType.EXCHANGE_THEME_BUNDLE, {
      theme: serverTheme,
      build: served.build,
      stylesheetUrl: served.elLink.href,
      tableColors
    })
  );
  if (!otherBundle.success) {
    return undefined;
  }

  return {
    tableColors: otherBundle.data.tableColors,
    stylesheets: createThemeStylesheets({
      elServed: served.elLink,
      serverTheme,
      otherUrl: otherBundle.data.stylesheetUrl
    })
  };
}
