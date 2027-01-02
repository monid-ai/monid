import { z } from "zod";
import { zPageUrl } from "../../../schema/common.ts";

/** POST /emails body — the vendor mirror (api.agenty.ai/openapi.json,
 *  2026-12-16). The vendor's single-`url` spelling is the one-element
 *  case of `urls` and is left out. */
export const zEmailsBody = z.object({
    urls: z.array(zPageUrl).min(1).max(10).describe(
        "The pages to scan for email addresses, 1 to 10.",
    ),
}).strict();
