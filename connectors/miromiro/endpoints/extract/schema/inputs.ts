import { z } from "zod";
import {
    fieldsOf,
    zFresh,
    zPageUrl,
    zRender,
    zScreenshot,
} from "../../../schema/common.ts";

/** GET /extract query params — the vendor mirror
 *  (https://miromiro.app/api/docs/design-tokens, 2026-12-11). */
export const zExtractQueryParams = z.object({
    url: zPageUrl,
    format: z.enum(["json", "css", "tailwind", "dtcg"]).describe(
        "Output shape. json (default): every token group with usage " +
            "counts. css: a :root {} block of custom properties. tailwind: " +
            "a theme config block. dtcg: a W3C Design Tokens file for " +
            "Style Dictionary, Terrazzo or a Figma variables importer. The " +
            "three file formats ignore fields.",
    ).optional(),
    fields: fieldsOf(
        "colors, fontSizes, fontFamilies, fontWeights, letterSpacings, " +
            "lineHeights, spacing, borderRadiuses, boxShadows, gradients, " +
            "durations, easings, textShadows, borderWidths, opacities, " +
            "breakpoints, zIndexes, colorSchemes, colorRoles; json only",
    ).optional(),
    merge: z.boolean().describe(
        "Fold near-identical colors into the most-used one, never across " +
            "a WCAG contrast line or a different opacity, and name each " +
            "color on the Tailwind v4 scale (gray-300, blue-600). Applies " +
            "to every format. Default false.",
    ).optional(),
    render: zRender.optional(),
    fresh: zFresh.optional(),
    screenshot: zScreenshot.optional(),
}).strict();
