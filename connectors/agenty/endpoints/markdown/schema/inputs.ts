import { z } from "zod";
import { navigationFields, zPageUrl } from "../../../schema/common.ts";

/** POST /markdown body — the vendor mirror (api.agenty.ai/openapi.json,
 *  2026-12-16). The vendor also takes raw `html` instead of `url`; this
 *  connector fetches pages, so `url` is the target. */
export const zMarkdownBody = z.object({
    url: zPageUrl,
    waitFor: navigationFields.waitFor.optional(),
    goToOptions: navigationFields.goToOptions.optional(),
    userAgent: navigationFields.userAgent.optional(),
    viewport: navigationFields.viewport.optional(),
    proxy: navigationFields.proxy.optional(),
    ignoreTags: z.array(z.string().min(1)).describe(
        "HTML tags to strip before conversion. Default: nav, footer, " +
            "header, script, style, noscript, aside, form, head, meta, " +
            "link, svg, iframe. Pass [] to keep every tag.",
    ).optional(),
    removeExternalLinks: z.boolean().describe(
        "Drop links that point to other domains. Default true.",
    ).optional(),
    relativeToAbsoluteLinks: z.boolean().describe(
        "Resolve relative links against the page URL. Default true.",
    ).optional(),
    removeDataImages: z.boolean().describe(
        "Drop base64-encoded inline images. Default true.",
    ).optional(),
}).strict();
