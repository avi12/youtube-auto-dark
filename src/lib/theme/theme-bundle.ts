import { Theme } from "@/lib/theme/theme";
import { z } from "@/lib/zod";

/**
 * Where YouTube's stylesheet for one theme is: the server sends one per theme, and the rules only it holds (the
 * `:root:root` overrides, gradients baked with the theme's background) exist nowhere in a page served in the other. Its
 * URL is signed, so it is recorded from a page served in the theme or read from one fetched in it
 */
export const themeBundleSchema = z.object({
  theme: z.enum(Theme),
  /** The build it belongs to: another build's stylesheet styles other markup */
  build: z.string(),
  stylesheetUrl: z.url()
});

export type ThemeBundle = z.infer<typeof themeBundleSchema>;
