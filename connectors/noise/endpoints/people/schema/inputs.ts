import { z } from "zod";
import { zRole, zShow } from "../../../schema/common.ts";

/** GET /v1/people query params — the vendor mirror
 *  (https://bringnoise.com/openapi.json, listPeople, 2026-12-18). */
export const zPeopleQueryParams = z.object({
    q: z.string().min(1).describe(
        "Part of a name, e.g. 'diamond'.",
    ).optional(),
    letter: z.string().length(1).describe(
        "Only people whose last name starts with this letter.",
    ).optional(),
    show: zShow.describe(
        "Only people heard on this show (id or slug).",
    ).optional(),
    sort: z.enum(["recent", "shows", "az"]).describe(
        "recent (default: last heard first), shows (most shows first) or " +
            "az (by last name).",
    ).optional(),
    role: zRole.describe("Only hosts or only guests.").optional(),
    limit: z.number().int().min(1).max(200).describe(
        "How many, 1 to 200 (default 48).",
    ).optional(),
    offset: z.number().int().min(0).describe(
        "Skip this many (paging).",
    ).optional(),
}).strict();
