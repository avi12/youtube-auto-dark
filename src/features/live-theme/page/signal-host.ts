import { textHostDataSchema } from "@/features/live-theme/page/attributed-text/attributed-text-schema";
import { stripStyleRuns } from "@/features/live-theme/page/attributed-text/nested-style-runs";
import { isCustomElement } from "@/lib/dom-guards";
import { z } from "@/lib/zod";
import { createGuard } from "@/lib/zod-guard";

/**
 * YouTube's signal components (`yt-attributed-string`, `yt-lockup-view-model`, `yt-page-header-renderer`) sit behind a
 * wrapper element: `rawProps.data` reads their data, `setters.data` sets it and renders synchronously when the value
 * is not the one they hold (`Object.is`)
 */
const isSignalHost = createGuard(
  z.object({
    rawProps: z.object({
      data: z.function({
        input: [],
        output: z.unknown()
      })
    }),
    setters: z.object({
      data: z.function({
        input: [textHostDataSchema],
        output: z.void()
      })
    })
  })
);

/** Whether `element` is a signal component's wrapper; the name check runs first, as the guard is too slow for every
 * element of a page */
export function isSignalComponent(element: Element) {
  return isCustomElement(element) && isSignalHost(element);
}

/** A signal component's data and its setter, or undefined for any other element */
export function readSignalComponent(elHost: Element) {
  if (!isSignalHost(elHost)) {
    return undefined;
  }

  const parsedData = textHostDataSchema.safeParse(elHost.rawProps.data());
  return parsedData.success
    ? {
        data: parsedData.data,
        setData: elHost.setters.data
      }
    : undefined;
}

export type SignalComponentUpdate = NonNullable<ReturnType<typeof readSignalComponent>>;

/**
 * Renders each component again with its (possibly changed) data, for colors it resolved for the old theme. A component
 * compares the style runs below its data with what it last drew, and its children skip data they already hold, so each
 * renders first without style runs, at any depth (a copy: every part is a new value), then with its data. Setters render
 * synchronously, so both passes land in the task that switched the theme, before the browser paints
 */
export function rerenderSignalComponents(updates: SignalComponentUpdate[]) {
  for (const { setData, data } of updates) {
    setData(textHostDataSchema.parse(stripStyleRuns(data)));
  }
  for (const { setData, data } of updates) {
    setData(data);
  }
}
