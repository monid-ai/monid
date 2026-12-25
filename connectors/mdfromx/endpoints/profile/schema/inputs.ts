import { zDate, zFlag, zPageQuery } from "../../../schema/inputs.ts";

export const zProfileQuery = zPageQuery.extend({
    include_posts: zFlag.optional(),
    with_replies: zFlag.optional(),
    with_reposts: zFlag.optional(),
    until: zDate.optional(),
});
