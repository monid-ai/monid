import { z } from "zod";
import { zCountry, zPrompt, zState } from "../../../schema/common.ts";

/** cloro POST /v1/monitor/chatgpt request body (OpenAPI mirror). */
export const zChatgptBody = z.strictObject({
    prompt: zPrompt.describe("The prompt to send to ChatGPT."),
    country: zCountry,
    include: z.strictObject({
        html: z.boolean().optional().describe(
            "Include a URL to the full HTML of the response. The URL expires " +
                "after 24 hours.",
        ),
        markdown: z.boolean().optional().describe(
            "Include the answer as markdown.",
        ),
        rawResponse: z.boolean().optional().describe(
            "Include ChatGPT's raw response payload. Free.",
        ),
        searchQueries: z.boolean().optional().describe(
            "Include the query fan-out ChatGPT used. Free.",
        ),
        ads: z.boolean().optional().describe(
            "Include the ads shown in the answer. Free. ChatGPT currently " +
                "shows ads only in answers to a follow-up prompt, which " +
                "this endpoint does not send, so ads is almost always empty.",
        ),
        shopping: z.boolean().optional().describe(
            "Include shopping cards and inline products with prices and " +
                "offers. Adds 0.5 credits for each product whose offers " +
                "load.",
        ),
    }).optional().describe(
        "Optional response parts. All are free, except shopping: it " +
            "adds 0.5 credits for each product whose offers load.",
    ),
    legacy: z.boolean().optional().describe(
        "Serve ChatGPT's legacy desktop interface, which populates " +
            "result.model and, with include.searchQueries, " +
            "result.searchQueries and result.mapSearchQueries. Best-effort: " +
            "a response can still come back in the mobile-web shape.",
    ),
    disableWebSearch: z.boolean().optional().describe(
        "Do not force web search. ChatGPT then searches only when it " +
            "decides to, so sources are often empty. Default false.",
    ),
    state: zState.optional(),
});
