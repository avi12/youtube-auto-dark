import { applyTheme } from "@/features/live-theme/page/apply-theme";
import { createLateTextRepair } from "@/features/live-theme/page/attributed-text/late-text-repair";
import { createThemeColorPairs } from "@/features/live-theme/page/attributed-text/theme-colors";
import { createColorTable } from "@/features/live-theme/page/color-table";
import { createThemedComponents } from "@/features/live-theme/page/components/themed-data";
import { createContinuationPlaceholders } from "@/features/live-theme/page/section-refetch/continuation-placeholders";
import { learnPanelColors } from "@/features/live-theme/page/section-refetch/learn-panel-colors";
import { MessageType, pageMessenger } from "@/lib/messaging/messaging";
import { themeChangeSchema } from "@/lib/theme/theme-change";

/** The page script: carries each switch the isolated script announces into YouTube's own components */
export function startThemeListener() {
  const lateTextRepair = createLateTextRepair();
  const colorPairs = createThemeColorPairs();
  const colorTable = createColorTable();
  const themedComponents = createThemedComponents();
  const placeholders = createContinuationPlaceholders({
    onRemember(target) {
      learnPanelColors({
        target,
        colorPairs
      }).catch(console.error);
    }
  });

  pageMessenger.onMessage(MessageType.READ_SERVER_TABLE_COLORS, ({ data }) =>
    colorTable.readServerColors(themeChangeSchema.shape.islandTokens.parse(data))
  );
  pageMessenger.onMessage(MessageType.APPLY_THEME, ({ data }) => {
    const change = themeChangeSchema.parse(data);
    const { theme, isServerTheme } = change;
    // A repair still aimed at the old theme would translate this switch's own re-renders straight back
    lateTextRepair.stop();
    applyTheme({
      change,
      colorTable,
      themedComponents,
      colorPairs,
      placeholders
    });

    if (!isServerTheme) {
      lateTextRepair.watch({
        theme,
        colorPairs
      });
    }
  });
}
