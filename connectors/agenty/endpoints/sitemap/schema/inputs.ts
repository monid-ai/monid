import { z } from "zod";
import { zPageUrl } from "../../../schema/common.ts";

/** POST /sitemap body — the vendor mirror (api.agenty.ai/openapi.json,
 *  2026-12-16). */
export const zSitemapBody = z.object({
    url: zPageUrl.describe(
        "A sitemap URL (https://example.com/sitemap.xml), a plain-text URL " +
            "list, or a site root (https://example.com/) to discover the " +
            "sitemaps from robots.txt.",
    ),
    exclusions: z.array(z.string().min(1)).describe(
        "Patterns of page URLs to leave out: each is tried as a regular " +
            "expression, and as a plain substring if it is not a valid one.",
    ).optional(),
    findSitemaps: z.boolean().describe(
        "Read the sitemaps listed in robots.txt and follow nested sitemap " +
            "indexes. Default true; robots.txt is always read for a site " +
            "root.",
    ).optional(),
}).strict();
