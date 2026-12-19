import { z } from "zod";
import { zPageUrl, zReadOptions } from "../../../schema/common.ts";

/** Only the formats the flat page credit covers; summary, json and brand cost more. */
export const zScrapeBody = z.object({
    url: zPageUrl,
    formats: z.array(z.enum([
        "markdown",
        "html",
        "rawHtml",
        "links",
        "structured",
    ])).min(1).max(5).optional().describe(
        "What to return; omit for Markdown only. html is the cleaned main " +
            "content, rawHtml the page as served, links every link on the " +
            "page, structured the page's own embedded data (JSON-LD, " +
            "microdata, Open Graph).",
    ),
    ...zReadOptions,
}).strict();
