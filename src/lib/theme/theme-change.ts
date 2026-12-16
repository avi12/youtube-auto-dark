import { Theme } from "@/lib/theme/theme";
import { tableColorsSchema } from "@/lib/theme/theme-bundle";
import { z } from "@/lib/zod";

/** A switch the isolated script has written to the DOM, for the page script to carry into YouTube's components */
export const themeChangeSchema = z.object({
  theme: z.enum(Theme),
  /** Whether this is the theme the server rendered the page in, whose late content needs no repair */
  isServerTheme: z.boolean(),
  /** The token values the page stylesheet declares for the theme, by custom property name */
  islandTokens: z.record(z.string(), z.string()),
  /** The colors YouTube's color table resolved on a page served in the theme, when one was recorded */
  tableColors: tableColorsSchema.optional()
});

export type ThemeChange = z.infer<typeof themeChangeSchema>;
