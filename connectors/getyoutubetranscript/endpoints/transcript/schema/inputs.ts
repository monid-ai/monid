import { z } from "zod";
import { zVideoRef } from "../../../schema/common.ts";

/**
 * `GET /transcript` query params — mirror of the vendor OpenAPI
 * (https://getyoutubetranscript.com/openapi.json, read 2026-12-08).
 *
 * NOT MIRRORED: `mode` (`native` | `auto` | `generate`). The two AI modes
 * are priced per minute of video and turn asynchronous (202 + job) past
 * ~20 s; this doc is the flat one-credit caption path, so `mode` is left
 * out and `.strict()` refuses it before the wire. The vendor default is
 * `native`.
 */
export const zTranscriptQueryParams = z.object({
    v: zVideoRef,
    language: z.string().min(1).describe(
        "Caption language code to fetch, e.g. en, es, pt-BR. Vendor " +
            "default en. language_code in the output is the track actually " +
            "returned and can differ from the one requested (e.g. en to " +
            "en-GB).",
    ).optional(),
    timestamps: z.boolean().describe(
        "true adds 'segments': one {start, duration, text} per caption " +
            "line, times in seconds. Default false (plain text only). Same " +
            "cost either way; roughly doubles the response size.",
    ).optional(),
    translate: z.string().regex(/^[a-zA-Z]{2,3}(-[a-zA-Z0-9]{2,8})?$/)
        .describe(
            "Language code to machine-translate the transcript into, e.g. " +
                "es, de, zh-CN. Each caption line is translated in place, so " +
                "timestamps stay aligned; the output adds translated_to and " +
                "language_code stays the source track. Same cost.",
        ).optional(),
}).strict();
