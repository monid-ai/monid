import { z } from "zod";
import {
    domainAndDateFilters,
    STRUCTURED_OUTPUT_SCHEMA_DESCRIPTION,
    zFlag,
    zJsonSchema,
} from "../../../schema/common.ts";

/**
 * Linkup /search request body — mirrors `SearchInput` from
 * https://api.linkup.so/v1/openapi.json. Strict: every field that moves the
 * price is modeled, so an unknown key is rejected here rather than sent
 * unpriced. `maxResults` stops at 20: Linkup cuts a higher number to 20
 * without saying so.
 */
export const zLinkupSearchBody = z.object({
    q: z.string().min(1).describe(
        "The question or query to search the web for, in natural language.",
    ),
    depth: z.enum(["flash", "fast", "standard", "deep"]).describe(
        "How hard to search. 'flash' and 'fast' match q as keywords, so " +
            "keep it short: they do not follow instructions or open a " +
            "URL in q. 'flash': ranked snippets at the lowest latency. " +
            "'fast' (default): better one-shot retrieval in about a " +
            "second. 'standard': one agentic pass, for questions that " +
            "span several topics or sources; follows instructions and " +
            "can read one URL in q. 'deep': several search iterations " +
            "for multi-hop questions, and can read several URLs in q; " +
            "slower and about 10x the price.",
    ),
    outputType: z.enum(["searchResults", "sourcedAnswer", "structured"])
        .describe(
            "'searchResults' (default): the pages found (name, url, " +
                "content). 'sourcedAnswer': a written answer with its " +
                "sources. 'structured': JSON shaped by " +
                "structuredOutputSchema, which is then required.",
        ),
    structuredOutputSchema: zJsonSchema.describe(
        STRUCTURED_OUTPUT_SCHEMA_DESCRIPTION,
    ).optional(),
    includeSources: zFlag.describe(
        "With outputType 'structured' only: also return the sources, which " +
            "wraps the response as {data, sources}. Default false.",
    ).optional(),
    includeInlineCitations: zFlag.describe(
        "With outputType 'sourcedAnswer' only: put citations in the answer " +
            "text. Default false.",
    ).optional(),
    includeImages: zFlag.describe(
        "Also return image results. Default false.",
    ).optional(),
    maxResults: z.number().int().min(1).max(20).describe(
        "Maximum results to return, 1-20 (default 10).",
    ).optional(),
    maxTokensPerSnippet: z.number().int().min(1).describe(
        "Best-effort cap on the tokens of each result's content. Some " +
            "sources can exceed it.",
    ).optional(),
    ...domainAndDateFilters(
        "Pages with no known publication date are left out, often official " +
            "pages and documentation: send no date for facts not tied to " +
            "one, such as pricing.",
    ),
    tune: z.object({
        rules: z.array(
            z.object({
                action: z.enum(["buff", "nerf"]).describe(
                    "'buff' ranks matching pages higher, 'nerf' lower.",
                ),
                pattern: z.string().describe(
                    "Host with an optional path and up to two * wildcards, " +
                        "e.g. 'docs.python.org/3/library/*'.",
                ),
                value: z.number().min(1).max(10).describe(
                    "Strength, from 1 (no change) to 10 (strongest).",
                ),
            }).strict(),
        ).max(1000),
    }).strict().describe(
        "Beta. Rules that rank matching sites higher or lower, at most " +
            "1,000. Cannot be combined with includeDomains.",
    ).optional(),
}).strict();
