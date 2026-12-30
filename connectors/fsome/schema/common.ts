import { z } from "zod";

/** Shared pieces of the search bodies (https://fsome.com/api-docs, 2026-12-30). */
export const zNames = (text: string) =>
    z.array(z.string().min(1).max(200)).min(1).max(20).describe(text)
        .optional();

export const zRange = (text: string) =>
    z.object({
        min: z.number().min(0).optional(),
        max: z.number().min(0).optional(),
    }).strict().describe(text).optional();

export const zLevels = z.array(
    z.enum(["board", "c_level", "vp", "director", "manager", "staff"]),
).describe("Seniority levels, any of them.").optional();

export const zPeriod = (text: string) =>
    z.enum(["past30", "past90", "past1y", "past2y", "past5y"]).describe(text)
        .optional();

export const zPaging = {
    limit: z.number().int().min(1).max(100).describe(
        "Records per page, 1 to 100. Each record draws one credit.",
    ).default(25),
    cursor: z.string().min(1).describe(
        "next_cursor of the page before.",
    ).optional(),
};
