import { z } from "zod";

// The Actor declares a dataset view, but its published dataset.fields is empty.
// Describe the fields shared by search results and notices without requiring them.
export const zSherlockOutput = z.array(z.looseObject({
    username: z.string().nullish(),
    siteName: z.string().nullish(),
    profileUrl: z.string().nullish(),
    status: z.string().optional(),
    noticeCode: z.string().optional(),
    message: z.string().optional(),
    scannedAt: z.string().optional(),
}));
