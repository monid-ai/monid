import { z } from "zod";
import { zPageUrl, zReadOptions } from "../../../schema/common.ts";

export const zScrapeBody = z.object({
    url: zPageUrl,
    formats: z.array(z.enum([
        "markdown",
        "html",
        "rawHtml",
        "links",
        "structured",
        "summary",
        "json",
        "brand",
    ])).optional().describe(
        "What to return; omit for Markdown only. html is the cleaned main " +
            "content, rawHtml the page as served, links every link on the " +
            "page, structured the page's own embedded data (JSON-LD, " +
            "microdata, Open Graph).",
    ),
    ...zReadOptions,
}).strict();
