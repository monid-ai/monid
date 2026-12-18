import { z } from "zod";
import { zDate, zFlag, zPageQuery } from "../../../schema/inputs.ts";

export const zSearchQuery = zPageQuery.extend({
    q: z.string().min(1),
    feed: z.enum(["latest", "top", "photos", "videos", "users", "media"])
        .optional(),
    since: zDate.optional(),
    until: zDate.optional(),
    require_live: zFlag.optional(),
});
