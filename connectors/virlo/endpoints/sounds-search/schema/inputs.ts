import { z } from "zod";
import {
    zLimit,
    zPage,
    zPlatform,
    zSearchText,
} from "../../../schema/common.ts";

/** GET /v1/sounds/search query, mirrored from the vendor OpenAPI. */
export const zSoundsSearchQuery = z.object({
    q: zSearchText.describe(
        "Text to find in sound titles (case-insensitive substring, not " +
            "fuzzy). Needs at least one word of 3 or more letters or digits.",
    ),
    platform: zPlatform.optional().describe("Only sounds from this platform."),
    limit: zLimit.optional().describe(
        "Sounds per page, 1-100 (vendor default 20).",
    ),
    page: zPage.optional().describe(
        "Page number, 1-indexed (vendor default 1).",
    ),
}).strict();
