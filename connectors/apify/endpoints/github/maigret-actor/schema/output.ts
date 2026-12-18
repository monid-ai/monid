import { z } from "zod";

// Rows share a loose shape: site matches, "No results" rows and notices.
// Nothing is required so a notice or error row still validates.
export const zMaigretOutput = z.array(z.looseObject({
    username: z.string().nullish(),
    siteName: z.string().nullish(),
    profileUrl: z.string().nullish(),
    status: z.string().optional(),
    rowType: z.string().optional(),
    noticeCode: z.string().optional(),
    reasonCode: z.string().optional(),
    searchFeeCharged: z.boolean().optional(),
    message: z.string().optional(),
    scrapedAt: z.string().optional(),
}));
