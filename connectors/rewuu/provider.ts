import { defineProvider, presets, UsageModelKind } from "@shared/core";

/**
 * Rewuu (rewuu.com) — AI customer feedback software that asks follow-up
 * questions. Ten synchronous JSON endpoints on ONE host,
 * `https://rewuu.com/api/rest/v1`, with a business's own API key in
 * `Authorization: Bearer rwu_...`.
 *
 * BILLING: BYOK. The caller supplies the business's own Rewuu API key, and
 * every call draws on that business's own Rewuu plan and allowances. Monid
 * buys no shared balance and bills nothing for these calls, so every doc is
 * FREE (design D25/D27: one model, no quantities fns, no consolidate). The
 * vendor's own 429 carries Retry-After and is returned as provider data.
 *
 * ONE BUSINESS PER KEY: the key alone decides whose forms and conversations
 * a call reaches; no argument can name another business. A read-only key
 * covers the reads, and making a form or sending an event needs full access
 * (forms:write, events:write). The key is made in Settings › Integrations ›
 * API keys and is shown once.
 *
 * DOCS: https://rewuu.com/docs/api (read 2026-12-12).
 */
export default defineProvider({
    name: "rewuu",
    meta: {
        displayName: "Rewuu",
        summary: "AI customer feedback software that asks follow-up questions",
        description: "Rewuu Feedback Forms is AI customer feedback software " +
            "for businesses. Set a purpose, add rules if you need them, and " +
            "share one link. The form asks follow-up questions based on what " +
            "each customer writes. Read the original conversations in your " +
            "Rewuu inbox. The REST API makes forms, sends events that can " +
            "start a conversation, and reads conversations and withdrawals " +
            "for one business.",
        homepageUrl: "https://rewuu.com",
        docsUrl: "https://rewuu.com/docs/api",
        categories: ["customer-feedback"],
        notes: [
            "The key stands for one business: it decides which forms and " +
            "conversations every call reads. Make it in Settings › " +
            "Integrations › API keys; a read-only key covers the reads, " +
            "and making a form or sending an event needs full access.",
            "Calls draw on the business's own Rewuu plan, not a Monid " +
            "balance, and Rewuu's allowances apply (120 calls a minute per " +
            "key, and 30 tries at making a form an hour). Monid bills " +
            "nothing for these calls.",
            "A 429 from Rewuu is returned as provider data and is not " +
            "charged; Retry-After says how many seconds to wait.",
        ],
    },
    auth: { inject: presets.auth.bearer() },
    request: { baseUrl: "https://rewuu.com/api/rest/v1" },
    usage: { model: { kind: UsageModelKind.FREE } },
});
