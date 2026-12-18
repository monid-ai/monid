import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zEnrichWebsiteBody } from "./schema/inputs.ts";

/**
 * `POST /enrich/website` — X handle → the company domain behind it.
 *
 * The vendor also serves `GET /enrich/website?handle=` for one handle with
 * a single-result body; the POST batch covers 1-10 handles in one shape,
 * so only it is exposed (one def per path, D22).
 *
 * BILLING: $0.01 per domain found. A handle with no domain (or one that
 * errors) is free and still answers inside the 200 with an `error` code.
 * The estimate promises one domain per DISTINCT handle sent (the vendor
 * de-duplicates); the evidence counts results carrying a domain, and the
 * top-level `charged_usd` is the vendor's claim (provider consolidate).
 */
export default defineEndpoint({
    meta: {
        displayName: "Scrapely Website Finder",
        summary: "Turn X (Twitter) handles into the company website behind " +
            "them, plus first and last name.",
        description: "Give up to 10 X handles and get, for each, the " +
            "company domain behind the account, the company's name and X " +
            "handle when known, the person's first and last name, and how " +
            "the domain was found (`source`: the company account named in " +
            "the bio, an AI company match, a bio link, a verified name " +
            "guess, or a personal site as the last resort). It follows " +
            "company accounts the bio mentions, skips social, link-in-bio " +
            "and shortener links, checks that the domain actually loads, " +
            "and follows its redirect (`redirected_from` keeps the " +
            "original). Paid per domain found; a handle with no domain " +
            "comes back with `domain: null` and an `error` reason " +
            "(no_domain_found, handle_not_found, ...) and costs nothing. " +
            "Returns a domain, not contacts: chain scrapely#enrich/email " +
            "for the person's verified work email, or pass the domain to " +
            "a company-enrichment provider for firmographics.",
        docsUrl: "https://scrapely.co/documentation",
        categories: ["twitter", "company-enrichment"],
        notes: [
            "Lookups can take up to ~50 seconds per handle; a batch runs " +
            "its handles concurrently.",
            "If the operator's data balance runs out midway, the remaining " +
            "results carry `error: insufficient_balance` and are not " +
            "charged.",
        ],
    },
    request: { method: "POST", path: "/enrich/website" },
    input: { schema: { body: zEnrichWebsiteBody } },
    /** The route's own ceiling is 120 s; stay above it. */
    timeouts: { requestMs: 125_000, runMs: 130_000 },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "domains found",
            description: "handles that resolved to a company domain",
            consumes: { credit: "default", amount: 0.01 },
        },
        /** At most one domain per distinct handle. */
        estimate: ({ data }) => {
            const handles = data.input.body.handles;
            const distinct = handles.filter((handle, index) =>
                handles.indexOf(handle) === index
            );
            return { counts: { RESULT: distinct.length } };
        },
        evidence: ({ data, utils }) => {
            const results = utils.json.optionalGet(data.output, "$.results");
            let found = 0;
            if (Array.isArray(results)) {
                for (const row of results) {
                    const domain = utils.json.optionalGet(row, "$.domain");
                    if (typeof domain === "string" && domain !== "") found += 1;
                }
            }
            return { counts: { RESULT: found } };
        },
    },
});
