import { z } from "zod";
import { zCountry, zPrompt, zState } from "../../../schema/common.ts";

/** cloro POST /v1/monitor/meta-ai request body (OpenAPI mirror). */
export const zMetaAiBody = z.strictObject({
    prompt: zPrompt.describe(
        "The prompt to send to Meta AI. At most 10,000 characters.",
    ),
    country: zCountry.regex(/^(?!(?:CN|RU)$)/).describe(
        "ISO 3166-1 alpha-2 country code (for example US). All countries " +
            "except CN and RU. The supported set is at GET " +
            "https://api.cloro.dev/v1/countries?model=meta_ai.",
    ),
    state: zState.optional(),
    include: z.strictObject({
        markdown: z.boolean().optional().describe(
            "Include the answer as markdown.",
        ),
        html: z.boolean().optional().describe(
            "Include a URL to the full HTML of the response.",
        ),
    }).optional(),
});
