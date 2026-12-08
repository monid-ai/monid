import { z } from "zod";
import {
    zHttpUrl,
    zResponseLength,
    zSearchDate,
} from "../../../schema/common.ts";

// Vendor mirror: https://docs.valyu.ai/api-reference/endpoint/contents
// OpenAPI v2.3.0 (verified 2026-12-08). Includes the asynchronous surface;
// the endpoint binding narrows it to synchronous retrieval.
export const zValyuContentsBody = z.looseObject({
    urls: z.array(zHttpUrl).min(1).max(50)
        .describe("HTTP/HTTPS URLs; Valyu silently removes duplicates."),
    response_length: zResponseLength.optional(),
    max_price_dollars: z.number().positive()
        .describe("Total extraction budget in US dollars.")
        .optional(),
    summary: z.union([
        z.boolean(),
        z.string().max(500),
        z.record(z.string(), z.json()),
    ]).describe(
        "AI processing: false (default), true (summary), custom instructions (max 500 chars), or JSON schema.",
    ).optional(),
    extract_effort: z.enum(["auto", "normal", "high"])
        .describe(
            "Rendering effort: auto (default), normal (HTTP-only), or high (full Chrome rendering).",
        )
        .optional(),
    start_date: zSearchDate.optional(),
    end_date: zSearchDate.optional(),
    historical_cache: z.boolean()
        .describe(
            "Serve a snapshot captured inside the date window instead of a live crawl (strictly snapshot-only on Contents).",
        )
        .optional(),
    historical_cache_strict: z.enum(["off", "prefer", "only"])
        .describe(
            "Snapshot policy accepted for Search parity; Contents always uses 'only' when historical_cache is true.",
        )
        .optional(),
    screenshot: z.boolean()
        .describe("Capture a screenshot of each page (returns screenshot_url).")
        .optional(),
    include_image_links: z.boolean()
        .describe(
            "Keep image URLs in markdown content (default true); false replaces images with alt text.",
        )
        .optional(),
    max_age: z.number().int().min(0).max(2_592_000)
        .describe(
            "Maximum acceptable cache age in seconds (0 forces live crawl; max 2592000 = 30 days; incompatible with historical_cache).",
        )
        .optional(),
    async: z.boolean()
        .describe("Process URLs asynchronously in the background.")
        .optional(),
    webhook_url: z.url()
        .describe("HTTPS webhook URL for async job completion.")
        .optional(),
});
