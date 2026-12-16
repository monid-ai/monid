import { z } from "zod";

/** `GET /maps/reviews` query parameters (mirror of the vendor OpenAPI, read 2026-12-08). */
export const zMapsReviewsQueryParams = z.object({
    business_id: z.string().regex(
        new RegExp(
            "^(0x[a-fA-F0-9]{2,}:0x[a-fA-F0-9]{2,}|ChIJ[A-Za-z0-9_-]+={0,2})$",
        ),
    ).describe(
        "Google Maps business identifier in google_id (0x...:0x...) or place_id (ChIJ...) format.",
    ),
    page: z.string().max(4096).describe(
        "Continuation token returned as nextPage by a previous response. Reusable for 30 minutes with the same business ID. Invalid or expired tokens return a non-billable 410 response.",
    ).optional(),
    pages: z.number().int().min(1).max(50).describe(
        "Number of pages to fetch in a single request (1-50). Each successfully fetched page counts as one API credit. Multi-page requests are preferred for deeper pagination and include termination diagnostics.",
    ).optional(),
    search: z.string().max(100).describe("Filter reviews by keyword.")
        .optional(),
    sort: z.enum(["1", "2", "3", "4"]).describe(
        "Sorting order: 1 for Most Relevant, 2 for Newest, 3 for Highest Rating, 4 for Lowest Rating.",
    ).optional(),
    limit: z.number().int().min(1).max(20).describe(
        "Maximum number of reviews to return per page.",
    ).optional(),
    hl: z.string().regex(new RegExp("^[a-zA-Z]{2}(-[a-zA-Z]{2})?$")).describe(
        "Language code for results. Default: en",
    ).optional(),
    gl: z.string().regex(new RegExp("^[a-zA-Z]{2}$")).describe(
        "Country/region code for geo-filtering. Default: us",
    ).optional(),
}).strict();
