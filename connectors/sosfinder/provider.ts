import { defineProvider, presets } from "@shared/core";

/**
 * SOSfinder (sosfinder.com) — live business-entity lookups against every US
 * Secretary of State registry (50 states + DC), normalized into one fixed
 * record schema, plus UCC Article 9 lien search for the states whose
 * registries publish it. One host, `https://api.sosfinder.com`, auth
 * `x-api-key`, billed in SOSfinder lookups (1 lookup = 1 credit, one pool
 * shared by entity and UCC search — sosfinder.com/docs/api-credits).
 *
 * Billing is decided by SOSfinder's own charge policy, which the metered
 * endpoints mirror in their `usage.evidence` (the API reports the charge
 * only in an `x-credits-charged` RESPONSE HEADER, which the declarative
 * path does not expose, so there is no body meter to consolidate):
 * an answered lookup is one lookup — records, a genuine no-match, or a
 * request the caller got wrong — and a lookup the registry blocked, that
 * timed out, hit maintenance, or that our scraper failed on counts zero.
 */
export default defineProvider({
    name: "sosfinder",
    meta: {
        displayName: "SOSfinder",
        summary: "Live US Secretary of State business-entity and UCC lien " +
            "lookups, normalized across all 50 states + DC.",
        description: "SOSfinder — live lookups against every US Secretary " +
            "of State business registry (all 50 states and DC), each " +
            "answer normalized into one fixed 60+ field record: legal " +
            "name, state entity id, status and standing, entity type, " +
            "formation / dissolution dates, registered agent, officers, " +
            "principal and mailing addresses, filing history, annual " +
            "reports, and document links. Plus UCC Article 9 lien search " +
            "(debtor, secured party, or file number) with collateral, the " +
            "full amendment / continuation / termination history, and " +
            "filing images. Every call is fetched from the registry at " +
            "request time — nothing is cached — so status, agent, and " +
            "lien data are current as of the call. Suited for KYB and " +
            "vendor onboarding, verifying a company is in good standing, " +
            "finding a business's registered agent or officers, and " +
            "lien checks before lending.",
        homepageUrl: "https://sosfinder.com",
        docsUrl: "https://sosfinder.com/docs",
        categories: ["government-data", "company-enrichment"],
        notes: [
            "Every lookup is live against the state registry: there is no " +
            "result cache, so repeating the same query runs (and is " +
            "charged as) a new lookup. Store results you reuse.",
            "Input mistakes and registry failures come back as HTTP 200 " +
            "with `ErrorMessage` (or `success: false` plus `error`) in the " +
            "body, not as a 4xx. A missing or invalid key answers 401 and " +
            "an exhausted credit pool 402, both with `{error}`.",
            "Charged: records returned, a genuine no-match (the registry " +
            "answered), or a request the caller got wrong (missing value, " +
            "unsupported state, a query too broad to answer). Not charged: " +
            "`blocked: true` (the registry blocked or timed out), " +
            "`maintenance: true`, or a scraper / parser failure.",
            "Latency follows the state registry: most answer in 2-10 s, a " +
            "few slow registries take up to ~60 s, and a lookup is cut off " +
            "at ~100 s.",
            "Document links under `https://api.sosfinder.com/document` or " +
            "`/ucc/document` are SOSfinder's proxy for registries that block " +
            "direct downloads and need a SOSfinder API key to open; links " +
            "to the state's own site are public.",
        ],
    },
    auth: { inject: presets.auth.header("x-api-key") },
    request: { baseUrl: "https://api.sosfinder.com" },
    // the API's own budget: Vercel kills a function at 120 s and UCC search
    // answers by 100 s; entity searches retry blocked registries 3x inside it
    timeouts: { requestMs: 120_000, runMs: 125_000 },
    usage: {
        /** ONE pool: SOSfinder lookups. Plan lookups, overage, and one-time
         *  credit packs all draw the same balance, and entity and UCC
         *  search share it (sosfinder.com/docs/api-credits). */
        credits: { default: { label: "SOSfinder lookups" } },
    },
    output: {
        /** SOSfinder's non-2xx envelope is `{error}` (401 missing / invalid
         *  key, 402 credits exhausted, 4xx-5xx from the document proxy). */
        fromError: ({ data, utils }) => {
            const error = utils.json.optionalGet(data.output, "$.error");
            return {
                message: typeof error === "string" && error !== ""
                    ? error
                    : "SOSfinder API error",
                raw: data.output,
            };
        },
    },
});
