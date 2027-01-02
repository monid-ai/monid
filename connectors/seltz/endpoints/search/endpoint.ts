import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zSeltzSearchBody } from "./schema/inputs.ts";

/**
 * POST /v1/search — ranked documents from Seltz's index.
 *
 * Priced per search by `tier`, however many documents come back
 * (https://docs.seltz.ai/pricing). The two rates are two lines of one
 * COMPOSITE and the resolved tier decides which one counts 1. The response
 * does not name the tier, so both fns read it from the validated input,
 * where the binding has already applied the vendor default. They normalize
 * it as the vendor does (case and surrounding whitespace are ignored), and an
 * explicit null is the vendor default, pro.
 */
export default defineEndpoint({
    meta: {
        displayName: "Seltz Search",
        summary:
            "Search the web, news, people, companies or filings, with page text.",
        description: "Ranked search over Seltz's own index. " +
            "Each result carries its URL, its publication date when known, " +
            "and the document text, so one call is search and read. Set " +
            "scope to match the question: web (default), news, wikipedia, " +
            "people (professional profiles), companies (company profiles) " +
            "or financial-reports (company filings). Filter by domain with " +
            "include_domains and exclude_domains, and by publication date " +
            'with from_date and to_date (e.g. "now-7d"). Pass fields: ' +
            '{"snippets": true} to get only the passages that match the ' +
            "query instead of full text. tier pro (default) reranks for " +
            "precision at the top of the list; tier base is faster and " +
            "cheaper. Will not: write an answer, reproduce Google's result " +
            "order, or return images, maps or shopping results. Next: " +
            "seltz#v1/fetch to read a page you already have the URL of.",
        docsUrl: "https://docs.seltz.ai/api-reference/search",
        categories: ["web-search", "news-search"],
        notes: [
            "$0.003 per search with tier pro (default), $0.001 with tier " +
            "base. The price does not depend on the number of results, and " +
            "a search that matches nothing is still billed.",
            "Full text is returned by default, up to 20,000 characters per " +
            "document. Use fields.snippets, or a lower " +
            "fields.content.max_characters_per_result, to keep responses " +
            "small.",
            "A very short date window such as now-1h can return nothing, " +
            "because the index refreshes on its own schedule.",
            "The people and companies scopes have no publication dates, so " +
            "do not combine them with from_date or to_date.",
        ],
    },
    request: { method: "POST", path: "/v1/search" },
    input: {
        schema: {
            body: zSeltzSearchBody.extend({
                query: zSeltzSearchBody.shape.query.min(1).regex(/\S/),
                // Vendor default, stated here because it selects the price.
                tier: zSeltzSearchBody.shape.tier.unwrap().default("pro"),
            }),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                pro_search: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "pro searches",
                    description: "searches run with tier pro (the default)",
                    consumes: { credit: "default", amount: 0.003 },
                },
                base_search: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "base searches",
                    description: "searches run with tier base",
                    consumes: { credit: "default", amount: 0.001 },
                },
            },
        },
        estimate: ({ data }) => ({
            counts: data.input.body.tier?.trim().toLowerCase() === "base"
                ? { "base_search": 1 }
                : { "pro_search": 1 },
        }),
        evidence: ({ data }) => ({
            counts: data.input.body.tier?.trim().toLowerCase() === "base"
                ? { "base_search": 1 }
                : { "pro_search": 1 },
        }),
    },
});
