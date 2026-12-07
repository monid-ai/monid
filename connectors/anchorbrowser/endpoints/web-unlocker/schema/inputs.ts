import { z } from "zod";

/** `POST /v1/tools/fetch/webpage` request body, as documented at
 *  docs.anchorbrowser.io/advanced/web-unlocker. Optionality only. */
export const zWebUnlockerBody = z.object({
    url: z.url({ protocol: /^https?$/ }).regex(
        /^[Hh][Tt][Tt][Pp][Ss]?:\/\/[^\s/?#]+\S*$/,
    )
        .describe(
            "The fully qualified URL to fetch, including the scheme.",
        ).meta({ examples: ["https://www.g2.com/products/notion/reviews"] }),
    options: z.object({
        return_partial_on_timeout: z.boolean().optional().describe(
            "When the page is still loading at the deadline, return what " +
                "has rendered so far instead of failing (vendor default " +
                "true). Set false to get a 504 instead of partial content.",
        ),
    }).optional().describe("Optional retrieval settings."),
});
