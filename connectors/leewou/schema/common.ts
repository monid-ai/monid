import { z } from "zod";

/** The three platforms Leewou indexes. */
export const zPlatform = z.enum(["instagram", "tiktok", "youtube"]).describe(
    "Social platform.",
);

/** The creator field every single-creator request names. */
export const zCreatorRef = z.string().min(1).max(300);
