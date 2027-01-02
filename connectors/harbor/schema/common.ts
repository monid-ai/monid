import { z } from "zod";

/** Listing kind on the Harbor marketplace (public OpenAPI enum). */
export const zHarborListingType = z.enum(["digital", "service", "physical"])
    .describe("Listing type: digital product, service, or physical good.");

/** Shared pagination knobs on `/public/listings` and `/public/sellers`. */
export const zHarborPublicPagination = {
    limit: z.number().int().min(1).max(50).describe(
        "Page size (1–50, vendor default 20).",
    ).optional(),
    offset: z.number().int().min(0).describe(
        "Rows to skip (default 0).",
    ).optional(),
};
