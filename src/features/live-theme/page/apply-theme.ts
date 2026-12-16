import { findTextHosts, readTextUpdates } from "@/features/live-theme/page/attributed-text/attributed-string-host";
import { type ThemeColorPairs } from "@/features/live-theme/page/attributed-text/theme-colors";
import { type ColorTable } from "@/features/live-theme/page/color-table";
import { syncCachedThemeProperties } from "@/features/live-theme/page/components/cached-theme-properties";
import { syncCinematics } from "@/features/live-theme/page/components/cinematics";
import { repaintColorPalettes } from "@/features/live-theme/page/components/color-palettes";
import { rerenderDecorations } from "@/features/live-theme/page/components/decorations";
import { rethemeLiveChat } from "@/features/live-theme/page/components/live-chat";
import { syncMasthead } from "@/features/live-theme/page/components/masthead";
import { type ThemedComponents } from "@/features/live-theme/page/components/themed-data";
import { type ContinuationPlaceholders } from "@/features/live-theme/page/section-refetch/continuation-placeholders";
import { refetchPanelSections } from "@/features/live-theme/page/section-refetch/refetch-panel-sections";
import { rerenderSignalComponents } from "@/features/live-theme/page/signal-host";
import { runThemeActions } from "@/features/live-theme/page/theme-toggled-action";
import { Theme } from "@/lib/theme/theme";
import { type ThemeChange } from "@/lib/theme/theme-change";

/**
 * Re-themes the loaded page the way YouTube would if it didn't reload, once the theme attributes every token and
 * component reads are written: the values components cached from them, YouTube's own theme action, then the palettes
 * and text colored for the old theme, then panel content the server baked for it
 */
export function applyTheme({
  change: { theme, isServerTheme, tokens },
  colorTable,
  themedComponents,
  colorPairs,
  placeholders
}: {
  change: ThemeChange;
  colorTable: ColorTable;
  themedComponents: ThemedComponents;
  colorPairs: ThemeColorPairs;
  placeholders: ContinuationPlaceholders;
}) {
  const isDark = theme === Theme.DARK;
  syncCachedThemeProperties(isDark);
  syncMasthead(isDark);
  syncCinematics(isDark);
  runThemeActions(isDark);
  rerenderDecorations();

  rethemeLiveChat(tokens);
  // Before any component renders again, so the colors it resolves in JS are the new theme's
  colorTable.apply({
    tokens,
    isServerTheme
  });
  repaintColorPalettes();
  // Text and themed data render through one path, in one batch
  const elTextHosts = findTextHosts(document.body);
  rerenderSignalComponents([
    ...readTextUpdates({
      elHosts: elTextHosts,
      theme,
      colorPairs
    }),
    ...themedComponents.readUpdates({
      elRendered: elTextHosts,
      newTheme: theme
    })
  ]);
  // A response that never comes must not hold the switch, so this is not awaited
  refetchPanelSections(placeholders).catch(console.error);
}
