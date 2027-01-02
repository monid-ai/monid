import { defineProvider, presets } from "@shared/core";

/**
 * FSOME (fsome.com): B2B contacts, companies and deal signals. Synchronous
 * JSON endpoints under `https://fsome.com/api/v2`, bearer auth, filters in a
 * JSON body (https://fsome.com/api-docs, 2026-12-30).
 *
 * BILLING. FSOME draws one credit per record it returns, from two pools of
 * the plan: `contacts` and `companies` (deals and signals draw from
 * `companies`). A search that finds nothing and an enrichment without a
 * match draw nothing. Every endpoint's `evidence` counts the records.
 *
 * Errors are problem+json with the message in `detail`; they relay verbatim.
 */
export default defineProvider({
    name: "fsome",
    meta: {
        displayName: "FSOME",
        summary:
            "Human-verified B2B contacts, companies, and funding and leadership signals.",
        description: "FSOME is a B2B data platform for agents: search " +
            "human-verified contacts and companies, enrich a person or a " +
            "company you already know, and follow funding rounds and " +
            "leadership changes.",
        homepageUrl: "https://fsome.com",
        docsUrl: "https://fsome.com/api-docs",
        categories: ["people-enrichment", "company-enrichment"],
        notes: [
            "A 429 carries retry-after in seconds.",
            "Create an API key at https://fsome.com/my-account#api-keys.",
        ],
    },
    auth: { inject: presets.auth.bearer() },
    request: { baseUrl: "https://fsome.com/api/v2" },
    timeouts: { requestMs: 60_000, runMs: 60_000 },
    usage: {
        credits: {
            contacts: {
                label: "FSOME contact credits",
                description: "1 credit per contact returned",
            },
            companies: {
                label: "FSOME company credits",
                description: "1 credit per company, deal or signal returned",
            },
        },
    },
});
