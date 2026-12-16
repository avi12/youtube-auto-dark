import { z } from "@/lib/zod";
import { createGuard } from "@/lib/zod-guard";

const isPolymerHost = createGuard(
  /*
   * An object with no declared keys, as a class instance passes it and a record does not: `z.record` accepts plain
   * objects only, so it would turn every controller away
   */
  z.object({ polymerController: z.object({}) })
);

/** The component instance YouTube's Polymer elements keep their properties on, its members read by name */
export function readPolymerController(elHost: Element) {
  if (!isPolymerHost(elHost)) {
    return undefined;
  }

  const controller: Record<string, unknown> = elHost.polymerController;
  return controller;
}

/** The Polymer controller of the first element matching `selector` */
export function readControllerOf(selector: string) {
  const elMatch = document.querySelector(selector);
  return elMatch ? readPolymerController(elMatch) : undefined;
}
