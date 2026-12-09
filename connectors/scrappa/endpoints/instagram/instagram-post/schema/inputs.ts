import { z } from "zod";

/** `GET /instagram/post` query parameters (mirror of the vendor OpenAPI, read 2026-12-09). */
export const zInstagramPostQueryParams = z.object({
    url: z.string().regex(
        new RegExp(
            "^https?:\\/\\/(www\\.)?instagram\\.com\\/(?:[^\\/]+\\/)?(?:p|reel|tv)\\/[A-Za-z0-9_-]+\\/?(?:\\?.*)?$",
        ),
    ).describe(
        "One of url or shortcode is required. Instagram post URL. Recommended format: https://www.instagram.com/username/p/ABC123/ (URLs without username may have limited success)",
    ).optional(),
    shortcode: z.string().regex(new RegExp("^[A-Za-z0-9_-]+$")).describe(
        "One of url or shortcode is required. Instagram post shortcode (e.g., DUBtwxGEqz2). Use when you do not have a full URL.",
    ).optional(),
}).strict();
