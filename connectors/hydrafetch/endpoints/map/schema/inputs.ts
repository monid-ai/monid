import { z } from "zod";
import { zPageUrl } from "../../../schema/common.ts";

export const zMapBody = z.object({
    url: zPageUrl.describe("The site whose URLs to list, http(s)."),
    limit: z.number().int().min(1).max(5_000).optional().describe(
        "Most URLs to return.",
    ),
    search: z.string().min(1).max(200).optional().describe(
        "Keep only URLs containing this term.",
    ),
    sitemap: z.enum(["skip", "include", "only"]).optional().describe(
        "Use the site's published page list: skip it, include it beside " +
            "discovered links, or use it only.",
    ),
    includeLinks: z.boolean().optional().describe(
        "Also include same-site links found on the starting page.",
    ),
    includeSubdomains: z.boolean().optional().describe(
        "Also include URLs on subdomains. Default off.",
    ),
    ignoreQueryParameters: z.boolean().optional().describe(
        "Treat URLs that differ only by query string as one.",
    ),
    order: z.enum(["newest", "oldest", "sitemap"]).optional().describe(
        "Sort by last-modified date; newest first by default.",
    ),
    before: z.string().min(1).max(40).optional().describe(
        "Only URLs last modified at or before this ISO timestamp, to page " +
            "through a large archive.",
    ),
    offset: z.number().int().min(0).max(100_000).optional().describe(
        "Skip this many URLs in the sorted order.",
    ),
}).strict();
