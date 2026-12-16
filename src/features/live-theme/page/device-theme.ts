import { readControllerOf } from "@/features/live-theme/page/polymer";
import { z } from "@/lib/zod";
import { createGuard, VOID_METHOD_SCHEMA } from "@/lib/zod-guard";

const APP_SELECTOR = "ytd-app";

/** `ytd-app` records the device's theme in the PREF cookie, read from `prefers-color-scheme`, whenever it changes */
const isDeviceThemeRecorder = createGuard(z.object({ onDeviceThemeChanged: VOID_METHOD_SCHEMA }));

/** Has YouTube record the device's theme in its PREF cookie again, the way it does on a change */
export function recordDeviceTheme() {
  const controller = readControllerOf(APP_SELECTOR);
  if (isDeviceThemeRecorder(controller)) {
    controller.onDeviceThemeChanged();
  }
}
