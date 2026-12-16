import { isSignalComponent } from "@/features/live-theme/page/signal-host";
import { isCustomElement } from "@/lib/dom-guards";
import { z } from "@/lib/zod";
import { createGuard, VOID_METHOD_SCHEMA } from "@/lib/zod-guard";

/** What a decoration never holds: its output is empty shapes, so drawing it again shows nothing but their new colors */
const CONTENT_SELECTOR = "img, video, canvas, iframe, svg, picture, object";

/**
 * A signal web component a Polymer template stamped (`hasRendered`: it renders itself, where one a signal component
 * renders into has its parent draw it). It renders once, on connect, from its static attributes, and its class and
 * style bindings run again only when a signal they read changes, never when the theme does
 */
const isStampedSignalComponent = createGuard(
  z.object({
    isWebComponentWrapper: z.literal(true),
    hasRendered: z.literal(true),
    connectedCallback: VOID_METHOD_SCHEMA,
    disconnectedCallback: VOID_METHOD_SCHEMA
  })
);

/** Whether `elHost` draws only empty shapes: no text, no media, no component of its own inside */
function isDecoration(elHost: Element) {
  const hasContent =
    Boolean(elHost.textContent.trim()) ||
    elHost.querySelector(CONTENT_SELECTOR) !== null ||
    [...elHost.querySelectorAll("*")].some(isCustomElement);
  return !hasContent;
}

/**
 * Stamped signal components that read the theme while rendering keep it until they render again: the guide's branded
 * hover glow picks `…HoverOverlayBrandedDark` from `<html dark>` once. Those with data render again through their data
 * (`themed-data.ts`); the rest are rendered again in place through their own lifecycle, `disconnectedCallback` then
 * `connectedCallback`, without leaving the DOM. Only decorations are, since rendering a component again restarts what it
 * plays (the miniplayer, a rolling counter's digits)
 */
export function rerenderDecorations() {
  for (const elHost of document.body.getElementsByTagName("*")) {
    const isStampedDecoration =
      isCustomElement(elHost) && isStampedSignalComponent(elHost) && !isSignalComponent(elHost) && isDecoration(elHost);
    if (isStampedDecoration) {
      elHost.disconnectedCallback();
      elHost.connectedCallback();
    }
  }
}
