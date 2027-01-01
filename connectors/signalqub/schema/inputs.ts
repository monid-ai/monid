import { z } from "zod";
export const handle = z.string().min(1).regex(/^@?[^\s/?#]+$/).describe(
    "Public account handle, without the profile URL.",
);
export const cacheAge = z.enum(["1d", "3d", "7d", "14d", "30d"]).optional()
    .describe("Maximum age of cached data to accept.");
export const cursor = z.string().min(1).optional().describe(
    "Opaque pagination token from the preceding page.",
);
