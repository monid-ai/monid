import { z } from "zod";
import { zPlatform } from "../../../schema/common.ts";

/** Leewou `GET /v1/dictionaries/topics` query (operation `listTopics`,
 *  https://api.leewou.com/v1/openapi.json, 2026-12-09). */
export const zTopicsQueryParams = z.strictObject({
    platform: zPlatform,
    query: z.string().min(1).max(80).describe("A word, with or without #."),
    limit: z.number().int().min(1).max(50).describe(
        "Results to return, 1–50. Default: 15.",
    ).optional(),
});
