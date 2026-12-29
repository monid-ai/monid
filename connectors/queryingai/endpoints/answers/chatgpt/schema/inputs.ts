import { z } from "zod";
import {
    brandAnalysisFields,
    zCountry,
    zLocation,
    zPrompt,
    zState,
} from "../../../../schema/common.ts";

const zSelectForm = z.strictObject({
    button: z.number().int().min(0).optional().describe(
        "Zero-based index of the follow-up button to submit.",
    ),
    choices: z.union([
        z.array(z.union([z.string().min(1).max(500), z.number().int().min(0)]))
            .max(20),
        z.record(
            z.string(),
            z.union([z.string().min(1).max(500), z.number().int().min(0)]),
        ),
    ]).optional().describe(
        "Form option values, labels or zero-based positions (up to 20).",
    ),
});

const zFollowUp = z.union([
    z.strictObject({
        prompt: zPrompt.describe("Follow-up prompt for the next turn."),
    }),
    z.strictObject({
        select: zSelectForm.describe(
            "Form selection replying to a follow-up form offered by the previous turn.",
        ),
    }),
]);

/** querying.ai POST /v1/answers/chatgpt request body mirror. */
export const zChatgptBody = z.strictObject({
    prompt: zPrompt.describe("Prompt to send to ChatGPT."),
    country: zCountry.optional(),
    state: zState.optional(),
    location: zLocation.optional(),
    webSearch: z.boolean().optional().describe(
        "Whether ChatGPT searches the web (default true).",
    ),
    locale: z.string().regex(/^[A-Za-z]{2,3}-[A-Za-z]{2}$/).optional()
        .describe(
            "BCP-47 language-region locale such as en-GB, de-DE or sv-SE.",
        ),
    images: z.array(z.string().min(1)).min(1).max(4).optional().describe(
        "Up to 4 public http(s) image URLs or base64 data:image/* URLs attached to the prompt. Cannot be combined with location.",
    ),
    followUps: z.array(zFollowUp).min(1).max(4).optional().describe(
        "1–4 sequential follow-up turns in the same conversation. Each follow-up turn adds 1 base credit.",
    ),
    include: z.strictObject({
        markdown: z.boolean().optional().describe(
            "Include the answer formatted as Markdown.",
        ),
        html: z.boolean().optional().describe(
            "Include a signed URL to the captured HTML page. Adds 0.25 credits.",
        ),
        rawHtml: z.boolean().optional().describe(
            "Include the raw HTML capture URL. Adds 0.25 credits.",
        ),
        rawResponse: z.boolean().optional().describe(
            "Include the raw upstream response payload.",
        ),
        searchQueries: z.boolean().optional().describe(
            "Include generated search fan-out queries.",
        ),
        ads: z.boolean().optional().describe(
            "Include ads shown in the answer.",
        ),
        shopping: z.boolean().optional().describe(
            "Include shopping cards and product offers.",
        ),
        entityDetails: z.boolean().optional().describe(
            "Open entity cards to return enriched entity metadata.",
        ),
        conversationStream: z.boolean().optional().describe(
            "Include captured SSE conversation stream (requires include.html or include.rawHtml).",
        ),
        analysis: z.boolean().optional().describe(
            "Run brand/competitor visibility analysis on the answer. Adds 1 credit.",
        ),
        resolvedPlaces: z.boolean().optional().describe(
            "Resolve mentioned local businesses to Google Place IDs. Adds 1 credit.",
        ),
    }).optional().describe("Optional response fields and add-ons."),
    ...brandAnalysisFields,
});
