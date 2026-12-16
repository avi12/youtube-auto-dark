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
   * The isolated script records a theme bundle (its page's, or one it fetched) and gets the other theme's, when one of
   * the same build was recorded (extension messaging)
   */
  EXCHANGE_THEME_BUNDLE = "exchangeThemeBundle",
  /** The isolated script has YouTube record the device's theme in its PREF cookie again (page messaging) */
  RECORD_DEVICE_THEME = "recordDeviceTheme"
}

interface ProtocolMap {
  [MessageType.APPLY_THEME]: (change: ThemeChange) => void;
  [MessageType.INJECT_PAGE_SCRIPT]: () => void;
  [MessageType.EXCHANGE_THEME_BUNDLE]: (bundle: ThemeBundle) => ThemeBundle | undefined;
  [MessageType.RECORD_DEVICE_THEME]: () => void;
}

/**
 * Between the isolated script and the page script. A custom event is dispatched synchronously, so the page script
 * re-themes in the task the isolated script switched the theme in, before the browser paints; a window message would
 * be a task of its own, with a frame painted between. The page's scripts see these events too, so they carry a
 * namespace of their own and are validated on receipt
 */
export const pageMessenger = defineCustomEventMessaging<ProtocolMap>({ namespace: "youtube-auto-dark" });
export const extensionMessenger = defineExtensionMessaging<ProtocolMap>();
