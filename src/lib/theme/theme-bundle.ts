import { Theme } from "@/lib/theme/theme";
import { z } from "@/lib/zod";

/** Colors by YouTube's color table keys (`TEXT_PRIMARY`) */
export const tableColorsSchema = z.record(z.string(), z.string());

/**
 * What the server sends a page for one theme and nothing in the page holds for the other: its stylesheet (one per
 * theme, whose `:root:root` overrides and baked gradients exist only there) and its JS color table's resolved colors.
 * Each page records its own, so a page served in the other theme can switch to them
 */
export const themeBundleSchema = z.object({
  theme: z.enum(Theme),
  /** The build both belong to: another build's stylesheet styles other markup */
  build: z.string(),
  stylesheetUrl: z.url(),
  tableColors: tableColorsSchema
});

export type ThemeBundle = z.infer<typeof themeBundleSchema>;
