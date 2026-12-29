import { z } from "zod";

/**
 * `POST /v1/tools/perform-web-task` request body — the OpenAPI
 * `PerformWebTaskRequestSchema`, optionality only, with seven fields left
 * out on purpose (none of them is invented away; each is a vendor field
 * this connector does not expose):
 *   - `async`: the lifecycle always sets it, so the caller never waits on
 *     one long request.
 *   - `agent`, `provider`, `model`: they select the AI step price tier
 *     (0.01, 0.05 or 0.10 credit). Leaving them out pins every run to
 *     Anchor's default model, Standard tier, so the step price is one
 *     known rate rather than a guess at a tier table that changes.
 *   - `human_intervention`: asks a person to answer on the session's live
 *     view, which a caller of this endpoint never receives.
 *   - `secret_values`: the host stores each run's input, so a password
 *     sent here would stay in the run record.
 *   - `tags`: labels for finding a task in Anchor's own dashboard and
 *     lists, which a caller of this endpoint never sees.
 * The `sessionId` query parameter is left out too: the lifecycle creates
 * and ends its own browser, so a caller can never point a task at another
 * session.
 */
export const zWebTaskBody = z.object({
    url: z.url({ protocol: /^https?$/ }).regex(
        /^[Hh][Tt][Tt][Pp][Ss]?:\/\/[^\s/?#]+\S*$/,
    )
        .describe(
            "The page the agent starts on.",
        ).meta({ examples: ["https://news.ycombinator.com"] })
        .optional(),
    prompt: z.string().min(1).describe(
        "The task to complete, in plain language.",
    ).meta({
        examples: ["Return the titles of the top 3 stories on this page."],
    }),
    max_steps: z.number().int().describe(
        "Maximum number of steps the agent may take (vendor default 200). " +
            "Each step is billed, so this bounds the cost of the run.",
    ).optional(),
    llm_timeout: z.number().int().min(10).max(600).describe(
        "Seconds to wait for each model call, from 10 to 600. Raise it " +
            "when a task with a long history or large pages runs into " +
            "model timeouts.",
    ).optional(),
    output_schema: z.record(z.string(), z.unknown()).describe(
        "JSON Schema the answer must follow. The agent returns data shaped " +
            "to it.",
    ).optional(),
    detect_elements: z.boolean().describe(
        "Detect page elements first, which helps the agent find and use " +
            "controls on complex pages.",
    ).optional(),
    highlight_elements: z.boolean().describe(
        "Highlight elements while the task runs.",
    ).optional(),
});
