import { defineExtensionMessaging } from "@webext-core/messaging";
import { defineCustomEventMessaging } from "@webext-core/messaging/page";

import type { ThemeBundle } from "@/lib/theme/theme-bundle";
import type { ThemeChange } from "@/lib/theme/theme-change";

/** Every message the extension's scripts send each other, so each name has one spelling */
export enum MessageType {
  /** The isolated script tells the page script of a switch it has written to the DOM (page messaging) */
  APPLY_THEME = "applyTheme",
  /** The isolated script asks the background to run the page script in the page's own world (extension messaging) */
  INJECT_PAGE_SCRIPT = "injectPageScript",
  /**
   * The isolated script asks the page script for the colors its color table resolves for the server's theme (page
   * messaging)
   */
  READ_SERVER_TABLE_COLORS = "readServerTableColors",
  /**
   * The isolated script records its page's theme bundle and gets the other theme's, when one of the same build was
   * recorded (extension messaging)
   */
  EXCHANGE_THEME_BUNDLE = "exchangeThemeBundle"
}

interface ProtocolMap {
  [MessageType.APPLY_THEME]: (change: ThemeChange) => void;
  [MessageType.INJECT_PAGE_SCRIPT]: () => void;
  [MessageType.READ_SERVER_TABLE_COLORS]: (islandTokens: Record<string, string>) => Record<string, string>;
  [MessageType.EXCHANGE_THEME_BUNDLE]: (bundle: ThemeBundle) => ThemeBundle | undefined;
}

/**
 * Between the isolated script and the page script. A custom event is dispatched synchronously, so the page script
 * re-themes in the task the isolated script switched the theme in, before the browser paints; a window message would
 * be a task of its own, with a frame painted between. The page's scripts see these events too, so they carry a
 * namespace of their own and are validated on receipt
 */
export const pageMessenger = defineCustomEventMessaging<ProtocolMap>({ namespace: "youtube-auto-dark" });
export const extensionMessenger = defineExtensionMessaging<ProtocolMap>();
