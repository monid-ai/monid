import { z } from "zod";

/**
 * POST /v1/search body — mirror of the OpenAPI `SearchRequest`
 * (https://docs.seltz.ai/api-reference/openapi.json, v1.10.0, read
 * 2026-12-24), with the vendor's own bounds and nullability. The `tier`
 * default lives at the binding in endpoint.ts.
 *
 * `api_key` is deliberately absent: the vendor also accepts the key in the
 * body, and here the credential is only ever injected as a header. Strict,
 * because the vendor ignores unknown fields, so a misspelled filter would
 * otherwise return unfiltered results.
 */
const DATE_FORMAT = "A date (2026-10-28), a UTC datetime " +
    "(2026-10-28T23:00:00Z), or an offset before now: now-7d, now-12h, " +
    "now-1M. Units: s, m (minute), h, d, w, M (month), y; case matters.";

const zSeltzContentOptions = z.object({
    max_characters_per_result: z.number().int().min(100).max(1000000).nullable()
        .describe(
            "Ceiling on the characters of each document's content. Vendor " +
                "default 20000.",
        ).optional(),
}).strict();

const zSeltzSnippetOptions = z.object({
    max_snippets: z.number().int().min(1).max(512).nullable().describe(
        "Maximum snippets across all documents. Unset means no " +
            "response-wide cap.",
    ).optional(),
    max_snippets_per_result: z.number().int().min(1).max(256).nullable()
        .describe(
            "Maximum snippets from one document. Vendor default 16.",
        ).optional(),
    max_tokens: z.number().int().min(512).max(65536).nullable().describe(
        "Ceiling on snippet tokens across the response. Vendor default " +
            "8192. Set too low for the number of results, some documents " +
            "come back with no snippets.",
    ).optional(),
    max_tokens_per_result: z.number().int().min(128).max(32768).nullable()
        .describe(
            "Ceiling on snippet tokens from one document. Vendor default 4096.",
        ).optional(),
}).strict();

export const zSeltzSearchBody = z.object({
    query: z.string().describe("The search query, in natural language."),
    scope: z.enum([
        "web",
        "news",
        "wikipedia",
        "people",
        "companies",
        "financial-reports",
    ]).nullable().describe(
        "What to search. web (vendor default, beta): general crawl plus " +
            "Wikipedia. news: news articles. wikipedia: Wikipedia articles. " +
            "people: professional profiles, one person per result. " +
            "companies: company profiles, one company per result. " +
            "financial-reports: company financial filings.",
    ).optional(),
    tier: z.union([
        z.enum(["base", "pro"]),
        // The vendor ignores case and surrounding whitespace.
        z.string().regex(/^\s*([bB][aA][sS][eE]|[pP][rR][oO])\s*$/),
    ]).nullable().describe(
        "How results are ordered, which also sets the price. base: " +
            "first-stage ranking, lowest latency. pro: adds a ranking stage " +
            "for higher precision at the top of the list. Both search the " +
            "same data.",
    ).optional(),
    max_results: z.number().int().min(0).nullable().describe(
        "Maximum number of documents to return. The price does not depend " +
            "on it. Vendor default 10; a value above 1000 is served as 1000.",
    ).optional(),
    include_domains: z.array(z.string()).describe(
        "Return only results from these domains, e.g. ['sec.gov'].",
    ).optional(),
    exclude_domains: z.array(z.string()).describe(
        "Leave out results from these domains.",
    ).optional(),
    from_date: z.string().nullable().describe(
        "Only documents published on or after this point. " + DATE_FORMAT,
    ).optional(),
    to_date: z.string().nullable().describe(
        "Only documents published on or before this point; a date without a " +
            "time covers that whole day. " + DATE_FORMAT,
    ).optional(),
    fields: z.object({
        content: z.union([z.boolean(), zSeltzContentOptions]).describe(
            "Full document text. true, false, or an object with a ceiling. " +
                "On by default unless snippets is named.",
        ).optional(),
        snippets: z.union([z.boolean(), zSeltzSnippetOptions]).describe(
            "Only the passages that best match the query. true, false, or " +
                "an object of ceilings. Off by default.",
        ).optional(),
        properties: z.union([
            z.boolean(),
            z.array(
                z.string().min(1).max(256).regex(/^[^.\s]+(\.[^.\s]+)*$/),
            ).max(128),
        ]).describe(
            "Structured fields such as company.name, where the document has " +
                "them. true, false, or a list of dotted paths. On by default.",
        ).optional(),
    }).strict().nullable().describe(
        "Which parts of each document to return. Omitted, documents carry " +
            'their full text. {"snippets": true} returns the best matching ' +
            "passages and no full text, for a much smaller response.",
    ).optional(),
}).strict();
