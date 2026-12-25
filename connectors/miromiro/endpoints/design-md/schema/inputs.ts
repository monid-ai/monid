import { z } from "zod";
import { fieldsOf, zFresh, zPageUrl, zRender } from "../../../schema/common.ts";

/** GET /design-md query params — the vendor mirror
 *  (https://miromiro.app/api/docs/design-md, 2026-12-11). */
export const zDesignMdQueryParams = z.object({
    url: zPageUrl,
    format: z.enum(["json", "md"]).describe(
        "json (default): the file in designMd plus theme and note. md: " +
            "the DESIGN.md file itself as text, ready to save; fields is " +
            "ignored.",
    ).optional(),
    theme: z.enum(["light", "dark"]).describe(
        "Which colour scheme the file describes. Default light. A site " +
            "with no dark theme returns its only one, and note says so.",
    ).optional(),
    fields: fieldsOf("designMd, theme, note; json only").optional(),
    render: zRender.optional(),
    fresh: zFresh.optional(),
}).strict();
