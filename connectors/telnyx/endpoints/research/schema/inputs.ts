import { z } from "zod";

/**
 * `POST /v2/web_search/research` request body: the `ResearchRequest`
 * schema from the Telnyx OpenAPI spec (team-telnyx/openapi spec3.json,
 * commit 129679f8), optionality only (D25). Strict, like every Telnyx
 * Web Search body: the service ignores unknown keys silently.
 *
 * `background` is mirrored here because the vendor has it; the endpoint
 * binding omits it, since the connector always runs research in
 * background mode and sets the flag itself.
 */
export const zTelnyxResearchBody = z.object({
    query: z.string().min(1).max(2000).describe(
        "The research question or topic, 1 to 2000 characters.",
    ),
    research_effort: z.enum(["lite", "standard", "deep"]).describe(
        "Research depth, which also selects the price line: `lite` is " +
            "the fastest, `deep` the most thorough.",
    ).optional(),
    max_sources: z.number().int().min(1).max(50).describe(
        "Most sources the pipeline may draw from, 1 to 50.",
    ).optional(),
    background: z.boolean().describe(
        "Run asynchronously: the call returns a `task_id` at once and the " +
            "answer is read from GET /web_search/research/{task_id}.",
    ).optional(),
}).strict();
