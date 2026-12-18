import { z } from "zod";
import { zContinuation } from "../../../schema/common.ts";

/**
 * `GET /search` query params — mirror of the vendor OpenAPI (read
 * 2026-12-08). "q unless page_token" is a cross-field rule the compiled
 * JSON Schema cannot hold; it is a note on the endpoint, and the vendor
 * answers 400 (not charged) when both are missing.
 */
export const zSearchQueryParams = z.object({
    q: z.string().min(2).describe(
        "Search query, at least 2 characters. Required unless page_token " +
            "is set.",
    ).optional(),
    page_token: zContinuation.optional(),
    type: z.enum(["video", "channel"]).describe(
        "'video' (vendor default) returns video_results; 'channel' returns " +
            "channel_results. One kind per call, never mixed.",
    ).optional(),
    country: z.string().min(1).describe(
        "Two-letter region code, e.g. us, gb, in.",
    ).optional(),
    language: z.string().min(1).describe(
        "Result language hint, e.g. en, es.",
    ).optional(),
    limit: z.number().int().min(1).describe(
        "Maximum results for this page.",
    ).optional(),
}).strict();
