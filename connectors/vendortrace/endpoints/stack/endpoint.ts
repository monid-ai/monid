import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zStackQueryParams } from "./schema/inputs.ts";

/**
 * GET /v1/stack — one company's public footprint, read live.
 *
 * Usage overrides the provider's $0.02 page: $0.0005 per COMPLETE lookup.
 * The API charges nothing for a domain that does not resolve, a partial
 * read or a stored repeat, and the inherited evidence reads that off the
 * raw envelope (`meta.credits_used`), so those settle at zero as data.
 */
export default defineEndpoint({
    meta: {
        displayName: "Research Company for Outreach",
        summary: "Research one company for outbound: facts you name, " +
            "adoption gaps and technology evidence.",
        description: "Decide who on a prospect list to email, with which " +
            "message and when. $0.0005 per complete company; misses " +
            "and partials are free. Pass topics to check a " +
            "company's public pages for facts relevant to your " +
            "offer. Each topic returns found, not_found or unknown, " +
            "with verbatim sentences and source URLs when found. " +
            "Get adoption gaps, hiring signals, pricing motion and " +
            "technographics with per-technology evidence strength. " +
            "Use view 'brief' for recent changes and funding " +
            "matches when available. Segment your list and suppress " +
            "companies that already have what you sell. Unknown is " +
            "never a no. Will not return contacts. Find " +
            "companies with vendortrace#v1/discover or check " +
            "website changes over time with vendortrace#v1/changes.",
        docsUrl: "https://vendortrace.dev/docs",
        categories: ["company-enrichment", "jobs"],
        notes: [
            "$0.0005 per complete result. Free: a domain that does " +
            "not resolve (resolved: false) or a partial result (a " +
            "required layer failed in meta.layers_failed, " +
            "meta.deadline_exceeded or meta.homepage_blocked — " +
            "explained in meta.billing_note).",
            "Eligible repeats of a paid domain lookup with the same " +
            "API key within 30 days are free. Refresh, zero " +
            "retention or turning off subprocessor checks disables " +
            "free repeats. Charged reads may be up to 7 days old; " +
            "free repeats up to 30 days. Check fetched_at " +
            "(observed_at in the brief view) and pass refresh: true " +
            "for time-sensitive decisions.",
            "A topic is not_found only when every selected page was " +
            "read in full without a match. unknown is never a no; its " +
            "reason says what could not be read.",
            "Each topic sentence carries its page URL, page kind and " +
            "flags (negated, about a person, boilerplate, " +
            "headline-like, testimonial-like). Use the flags to judge " +
            "whether a match counts.",
            "Evidence strength per technology, strongest first: " +
            "observed, disclosed (the company's own subprocessor or " +
            "trust list), inferred, mentioned.",
            "Adoption gaps for a local business cover online booking, " +
            "live chat, AI chat, a reviews widget and the site " +
            "builder. Fields that do not apply to the business type " +
            "return not_applicable.",
            "Also returned: hiring (open roles and hiring triggers), " +
            "pricing motion (product-led, sales-led or hybrid, " +
            "enterprise tier), trust and compliance disclosures, " +
            "AI-search readiness and the company's own " +
            "self-description.",
            "view: 'brief' returns a compact account brief with " +
            "ranked why-now angles, recent changes and a funding " +
            "match when available.",
            "One domain per call: run it once per row of your list. " +
            "Pages behind a login are not read. Headcount, revenue, " +
            "emails and phone numbers are not returned.",
            "A live read can take tens of seconds; a stored result " +
            "returns quickly.",
        ],
    },
    request: { method: "GET", path: "/v1/stack" },
    input: {
        schema: { queryParams: zStackQueryParams },
        /** The API reads `topics` as JSON text in the query string (a
         *  vendor spelling, so it lives here — the engine sends scalars
         *  and repeated keys only). Everything else passes through. */
        toRequest: ({ data }) => {
            const query = data.input.queryParams ?? {};
            return query.topics === undefined ? data.input : {
                ...data.input,
                queryParams: {
                    ...query,
                    topics: JSON.stringify(query.topics),
                },
            };
        },
    },
    usage: {
        /** $0.0005 per complete lookup (vendortrace.dev/pricing,
         *  2026-12-15). Estimate (1) and evidence (the API's receipt)
         *  are the provider's. */
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "complete lookups",
            description: "1 when the domain resolved and every required " +
                "part of the lookup was read, 0 for a miss, a partial " +
                "read or a stored repeat",
            consumes: { credit: "default", amount: 0.0005 },
        },
    },
    // A live read waits for a slot, reads the site and then the topic
    // pages; the engine's 30 s request default would cut the slowest ones.
    timeouts: { requestMs: 60_000, runMs: 60_000 },
});
