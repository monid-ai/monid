import { z } from "zod";
import {
    domainAndDateFilters,
    STRUCTURED_OUTPUT_SCHEMA_DESCRIPTION,
    zJsonSchema,
} from "../../../schema/common.ts";

/**
 * Linkup /research request body — mirrors `PostResearchInput` from
 * https://api.linkup.so/v1/openapi.json. Strict, like /search: an unknown
 * key is rejected here rather than sent on a task Linkup charges at once.
 */
export const zLinkupResearchBody = z.object({
    q: z.string().min(1).describe(
        "The question to research, in natural language.",
    ),
    outputType: z.enum(["sourcedAnswer", "structured"]).describe(
        "'sourcedAnswer' (default): a written report with inline " +
            "citations and its sources. 'structured': JSON shaped by " +
            "structuredOutputSchema, which is then required.",
    ).optional(),
    structuredOutputSchema: zJsonSchema.describe(
        STRUCTURED_OUTPUT_SCHEMA_DESCRIPTION,
    ).optional(),
    reasoningDepth: z.enum(["S", "M", "L", "XL"]).describe(
        "How thorough the research is, and its price: S $0.25, M $0.50, L " +
            "(default) $1.50, XL $2.50. Deeper runs read more sources and " +
            "take longer.",
    ).optional(),
    mode: z.enum(["auto", "answer", "investigate", "research"]).describe(
        "'answer': a precise answer to a question with one correct " +
            "answer. 'investigate': a focused report on one subject. " +
            "'research': a report across many topics. 'auto' (default) " +
            "picks one from the question. Same price.",
    ).optional(),
    ...domainAndDateFilters(
        "That a date leaves out pages with no known publication date is " +
            "documented for /search only; in our one test, a research task " +
            "with a date still cited such a page.",
    ),
}).strict();
