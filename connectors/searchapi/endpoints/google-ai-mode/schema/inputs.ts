import { z } from "zod";

/**
 * `GET /search?engine=google_ai_mode` query parameters (the engine selector is
 * set by the endpoint's `toRequest`, never by the caller). Optionality
 * mirrors https://www.searchapi.io/docs/google-ai-mode-api (D25).
 */
export const zQuery = z.object({
    q: z.string().max(8193).optional().describe(
        "The question, required unless url is set; at most 8,193 characters.",
    ),
    url: z.string().optional().describe(
        "An image URL to ask about, instead of q.",
    ),
    location: z.string().optional().describe(
        'City-level origin of the search, e.g. "Austin,Texas,United States"; the most popular match for the name is used.',
    ),
    uule: z.string().optional().describe(
        "Google's encoded location, instead of `location`.",
    ),
    gl: z.string().optional().describe(
        "Two-letter country code of the search, e.g. us.",
    ),
    hl: z.string().optional().describe(
        "Interface language code, e.g. en.",
    ),
    conversation_token: z.string().optional().describe(
        "The `pagination.conversation_token` of a previous answer, to ask a follow-up.",
    ),
}).strict();
