import {
  findTextHosts,
  readLearnedAttributedStrings,
  remapAttributedStrings
} from "@/features/live-theme/page/attributed-text/attributed-string-host";
import { hasBakedColor, type ThemeColorPairs } from "@/features/live-theme/page/attributed-text/theme-colors";
import { rerenderSignalComponents } from "@/features/live-theme/page/signal-host";
import { isElement } from "@/lib/dom-guards";
import { type Theme } from "@/lib/theme/theme";

function collectAttributedStringElements(records: MutationRecord[]) {
  const elHosts = new Set<Element>();
  for (const record of records) {
    for (const elAdded of record.addedNodes) {
      if (!isElement(elAdded)) {
        continue;
      }

      for (const elHost of findTextHosts(elAdded)) {
        elHosts.add(elHost);
      }
    }
  }
  return elHosts;
}

/**
 * Data the page loaded with was colored by the server for its theme, so text rendered from it after a switch (a
 * collaborators dialog, a menu, an expanded description) still carries the old theme's colors. While the page shows
 * the other theme, each newly rendered attributed string with such a color is translated and re-rendered. Already
 * translated text carries no old color, so a re-render never triggers another
 */
export function createLateTextRepair() {
  let observer: MutationObserver | undefined;

  function stop() {
    observer?.disconnect();
    observer = undefined;
  }

  function watch({ theme, colorPairs }: { theme: Theme; colorPairs: ThemeColorPairs }) {
    stop();
    observer = new MutationObserver(records => {
      const strings = readLearnedAttributedStrings({
        elHosts: collectAttributedStringElements(records),
        colorPairs
      }).filter(({ data }) =>
        hasBakedColor({
          text: data,
          colorPairs,
          theme
        })
      );
      const updates = remapAttributedStrings({
        strings,
        colorPairs,
        theme
      });
      if (updates.length) {
        rerenderSignalComponents(updates);
      }
    });
    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  return {
    watch,
    stop
  };
}
