import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zTelnyxContentsBody } from "./schema/inputs.ts";

/**
 * Telnyx /web_search/contents: clean page content for known URLs.
 *
 * Billed $0.001 per URL requested, a leaf PER_UNIT on `PAGE`, the
 * exa#contents posture. Rate supplied by Telnyx on 2026-12-09, not yet
 * in the pricing API or on the product page. Telnyx counts each URL
 * sent, not each page returned, and counts nothing when the whole
 * request fails. The service drops a URL it cannot fetch from `results`
 * instead of failing the call (verified live 2026-12-08: one good and
 * one unresolvable URL returned one result with a 200), so estimate and
 * settle both count `urls`, and an error status bills nothing. No
 * `usage.consolidate`: the response carries no cost receipt.
 */
export default defineEndpoint({
    meta: {
        displayName: "Telnyx Web Contents",
        summary: "Fetch clean Markdown or HTML for up to 20 known URLs, " +
            "billed per URL requested.",
        description: "Fetch the full content of pages you already have " +
            "URLs for: up to 20 per call, each returned as clean Markdown " +
            "and/or HTML plus light metadata, ready to hand to a model. " +
            "Ask for `markdown` in `formats` when the text is going to an " +
            "LLM; the service returns `html` and `metadata` when " +
            "`formats` is omitted. Content comes from a crawl cache when " +
            "possible (fast), or is crawled fresh (one to a few seconds " +
            "per URL); `max_age` bounds how stale a cached copy may be and " +
            "`crawl_timeout` caps each fetch. A URL that cannot be fetched " +
            "is left out of `results` but still billed. " +
            "This endpoint does not search and does not follow links: use " +
            "`telnyx#web_search` to find URLs for a query, and " +
            "`telnyx#web_search/research` when you want a synthesized, " +
            "cited answer instead of raw pages.",
        docsUrl: "https://developers.telnyx.com/docs/web-search/contents",
        categories: ["web-scraping"],
        notes: [
            "Formats are best-effort per URL: a freshly crawled page may " +
            "carry `html` even when only `markdown` was requested, while a " +
            "cached page returns exactly the requested formats.",
            "`metadata.site_name` is frequently an empty string; use " +
            "`title` instead.",
            "Results are matched to URLs by their `url` field, not by " +
            "position: an unfetchable URL is omitted, so `results` can be " +
            "shorter than `urls`.",
            "The whole call must finish within 90 seconds. With many " +
            "uncached URLs and a long `crawl_timeout`, split the list " +
            "across calls.",
        ],
    },
    request: { method: "POST", path: "/web_search/contents" },
    input: { schema: { body: zTelnyxContentsBody } },
    // Longer than the provider's 30 s: one URL may take up to the
    // vendor's 60 s `crawl_timeout` ceiling, plus the call overhead.
    timeouts: { requestMs: 90_000, runMs: 90_000 },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.PAGE,
            label: "pages",
            consumes: {
                credit: "default",
                amount: 0.001,
            },
        },
        /** The hold: one page per requested URL (`urls` is required,
         *  1 to 20). */
        estimate: ({ data }) => ({
            counts: { "PAGE": data.input.body.urls.length },
        }),
        /** The settle: Telnyx bills every URL sent, so a 2xx settles the
         *  same count even when `results` comes back shorter. */
        evidence: ({ data }) => ({
            counts: { "PAGE": data.input.body.urls.length },
        }),
    },
});
