import { z } from "zod";

/** `/v1/scrape` request body. */
export const zScrapeBody = z.object({
    url: z.url().describe("The page to read."),
}).strict();
