import { z } from "zod";
import { zCreatorRef, zPlatform } from "../../../schema/common.ts";

/** Leewou `POST /v1/creators/contacts` body (OpenAPI `CreatorRequest`,
 *  https://api.leewou.com/v1/openapi.json, 2026-12-09). */
export const zContactsBody = z.strictObject({
    platform: zPlatform,
    username: zCreatorRef.describe(
        "Handle (leomessi or @leomessi) or profile link (https://www.instagram.com/leomessi). YouTube also takes a channel id (UC…). A link to one of the creator's posts, reels or videos (or a TikTok share link) works too: it stands for the creator who posted it.",
    ),
});
