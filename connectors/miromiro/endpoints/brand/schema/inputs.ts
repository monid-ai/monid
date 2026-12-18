import { z } from "zod";
import {
    fieldsOf,
    zFresh,
    zPageUrl,
    zRender,
    zScreenshot,
} from "../../../schema/common.ts";

/** GET /brand query params — the vendor mirror
 *  (https://miromiro.app/api/docs/brand, 2026-12-11). */
export const zBrandQueryParams = z.object({
    url: zPageUrl,
    fields: fieldsOf(
        "title, description, siteName, themeColor, theme, colors, " +
            "colorNames, palette, fonts, typography, logo, logoVariants, " +
            "logos, ogImage, socials, confidence, signals",
    ).optional(),
    render: zRender.optional(),
    fresh: zFresh.optional(),
    screenshot: zScreenshot.optional(),
}).strict();
