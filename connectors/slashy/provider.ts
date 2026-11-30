import { defineProvider, presets } from "@shared/core";

/**
 * Slashy Labs (Echo) rate card, checked 2026-11-30:
 * - Published input/output rates: https://labs.slashy.com/docs/guides/limits
 *   ($1.00 / 1M input prompt tokens, $2.50 / 1M output completion tokens).
 * - Prompt-cache discount ($0.10 / 1M cached input tokens, with
 *   `usage.prompt_tokens_details.cached_tokens` included inside
 *   `usage.prompt_tokens` per OpenAI chat completions semantics): confirmed
 *   directly by Slashy Labs (2026-11-30).
 */
export default defineProvider({
    name: "slashy",
    meta: {
        displayName: "Slashy Labs",
        summary:
            "Human-like AI writing model (Echo) with voice matching via references.",
        description:
            "Slashy Labs' Echo writing model over an OpenAI-compatible API. " +
            "Drafts emails, posts, articles, and replies in plain, direct human " +
            "prose without robotic AI phrasing, with optional voice matching " +
            "from up to 5 reference URLs or pasted text samples.",
        homepageUrl: "https://labs.slashy.com",
        docsUrl: "https://labs.slashy.com/docs",
        categories: ["text-generation"],
        notes: [
            "Authenticate with a Slashy API key (slsh_live_...) from labs.slashy.com/keys via SLASHY_CREDENTIALS_API_KEY (or SLASHY_API_KEY).",
            "Rate limits: 60 requests/min per key, 120 requests/min per person, 4 concurrent requests per person.",
            "Errors follow OpenAI's { error: { message, type, code, param } } shape and settle at zero usage.",
        ],
    },
    auth: { inject: presets.auth.bearer() },
    request: { baseUrl: "https://api.slashy.com" },
    timeouts: { requestMs: 60_000, runMs: 90_000 },
    usage: {
        credits: { default: { label: "US dollars" } },
    },
});
