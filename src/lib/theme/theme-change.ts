import { Theme } from "@/lib/theme/theme";
import { z } from "@/lib/zod";

/** A switch the isolated script has written to the DOM, for the page script to carry into YouTube's components */
export const themeChangeSchema = z.object({
  theme: z.enum(Theme),
  /** Whether this is the theme the server rendered the page in, whose late content needs no repair */
  isServerTheme: z.boolean(),
  /**
   * The theme's token values, by custom property name, as the page resolves them once switched: those of the theme's
   * own stylesheet when it is shown, else those its island declares
   */
  tokens: z.record(z.string(), z.string())
});

export type ThemeChange = z.infer<typeof themeChangeSchema>;
