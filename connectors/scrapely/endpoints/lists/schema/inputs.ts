import { z } from "zod";
import { zHandle } from "../../../schema/common.ts";

/** `POST /lists` request body — the OpenAPI `DataListCreateRequest`,
 *  optionality only. */
export const zListCreateBody = z.object({
    handle: zHandle,
    type: z.enum(["followers", "following", "verified_followers"]).describe(
        "'followers' (vendor default), 'following' (accounts the handle " +
            "follows), or 'verified_followers' (only its blue-check " +
            "followers). Same price for all three.",
    ).optional(),
    max_users: z.number().int().min(1).max(5_000_000).describe(
        "Stop after this many users, 1-5,000,000. Every user scraped is " +
            "billed and the list is trimmed to exactly this cap, so state " +
            "the cap you want.",
    ).optional(),
});
