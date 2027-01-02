import { z } from "zod";
import { navigationFields, zPageUrl } from "../../../schema/common.ts";

/** POST /links body — the vendor mirror (api.agenty.ai/openapi.json,
 *  2026-12-16). The vendor also takes raw `html` instead of `url`; this
 *  connector fetches pages, so `url` is the target. */
export const zLinksBody = z.object({
    url: zPageUrl,
    waitFor: navigationFields.waitFor.optional(),
    goToOptions: navigationFields.goToOptions.optional(),
    userAgent: navigationFields.userAgent.optional(),
    viewport: navigationFields.viewport.optional(),
    proxy: navigationFields.proxy.optional(),
    details: z.boolean().describe(
        "Return an object per link (url, anchor text, title, rel flags, " +
            "internal or external, nofollow, page section, nearest " +
            "heading, position) plus a summary, instead of a plain URL " +
            "list. Default false.",
    ).optional(),
    filter: z.enum(["all", "internal", "external"]).describe(
        "Keep all links, only those on the page's own site, or only those " +
            "to other sites. Default all.",
    ).optional(),
}).strict();
