import { z } from "zod";

export const zHandle = z.string().regex(/^[A-Za-z0-9_]{1,15}$/).describe(
    "X handle without @.",
);
export const zProfilePath = z.strictObject({ handle: zHandle });
export const zFlag = z.enum(["true", "false", "1", "0"]);
export const zDate = z.string().min(1).describe(
    "ISO date or datetime, or Unix time in seconds or milliseconds.",
);

export const zReadQuery = z.strictObject({
    limit: z.int().min(1).max(100).optional(),
    format: z.enum(["json", "markdown"]).optional(),
    nocache: zFlag.optional(),
});

export const zPageQuery = zReadQuery.extend({
    cursor: z.string().optional().describe(
        "Pass nextCursor from the previous response unchanged.",
    ),
    page: z.int().min(1).max(10).optional(),
    full: zFlag.optional().describe("Include expanded metadata."),
});
