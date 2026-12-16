import { Theme } from "@/lib/theme/theme";
import { z } from "@/lib/zod";

/** Custom property values by name, as a stylesheet declares them or the page resolves them */
export const tokenValuesSchema = z.record(z.string(), z.string());

export type TokenValues = z.infer<typeof tokenValuesSchema>;

/** A switch the isolated script has written to the DOM, for the page script to carry into YouTube's components */
export const themeChangeSchema = z.object({
  theme: z.enum(Theme),
  /** Whether this is the theme the server rendered the page in, whose late content needs no repair */
  isServerTheme: z.boolean(),
  /**
   * The theme's token values, by custom property name, as the page resolves them once switched: those of the theme's
   * own stylesheet when it is shown, else those its island declares
   */
  tokens: tokenValuesSchema
});

export type ThemeChange = z.infer<typeof themeChangeSchema>;
