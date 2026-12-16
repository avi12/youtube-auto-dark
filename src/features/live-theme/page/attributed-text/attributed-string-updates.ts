import {
  findTextHosts,
  readLearnedAttributedStrings,
  remapAttributedStrings
} from "@/features/live-theme/page/attributed-text/attributed-string-host";
import { type ThemeColorPairs } from "@/features/live-theme/page/attributed-text/theme-colors";
import { type Theme } from "@/lib/theme/theme";

/**
 * The components drawing attributed text whose colors were resolved for the old theme, each with its data, colors the
 * server baked into it translated to `theme`; the pairs learned on the way join `colorPairs`
 */
export function readAttributedStringUpdates({ theme, colorPairs }: { theme: Theme; colorPairs: ThemeColorPairs }) {
  const elHosts = findTextHosts(document.body);
  const updates = remapAttributedStrings({
    strings: readLearnedAttributedStrings({
      elHosts,
      colorPairs
    }),
    colorPairs,
    theme
  });
  return {
    elHosts,
    updates
  };
}
