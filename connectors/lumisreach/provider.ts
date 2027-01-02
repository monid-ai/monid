import { defineProvider, presets } from "@shared/core";

/**
 * LumisReach (lumisreach.com) — AI phone calls. One host
 * (`https://api.lumisreach.com/api`, paths carry `/v1`), one key
 * (`Authorization: Bearer`), `{data}` on success and
 * `{error: {code, message, doc_url}}` on refusal.
 *
 * SCOPE: this connector places ONE call and reads back that one call. The
 * key belongs to a single LumisReach workspace that every caller on a
 * broker shares, so the workspace surfaces are left out on purpose: call
 * and message history, contacts, numbers, usage and billing.
 *
 * KEY: a restricted key is enough — scopes `voice:write` (start, cancel),
 * `voice:read` (status) and `calls:read` (duration and transcript).
 *
 * BILLING: LumisReach prices quick calls in US dollars, so the pool is
 * dollars. No response carries a receipt, hence no `consolidate`.
 */
export default defineProvider({
    name: "lumisreach",
    meta: {
        displayName: "LumisReach",
        summary: "AI phone calls that work toward a goal you describe.",
        description: "LumisReach — AI voice agents on real phone calls. " +
            "Describe a goal in plain language; an AI agent calls the " +
            "person, holds the conversation and reports back. No number " +
            "to buy and no assistant to configure first.",
        homepageUrl: "https://www.lumisreach.com",
        docsUrl: "https://docs.lumisreach.com",
        categories: ["agentic-phone"],
    },
    auth: { inject: presets.auth.bearer() },
    request: { baseUrl: "https://api.lumisreach.com/api" },
    timeouts: { requestMs: 30_000, runMs: 60_000 },
    usage: { credits: { default: { label: "US dollars" } } },
});
