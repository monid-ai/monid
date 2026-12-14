import { z } from "zod";
import { zFlag, zHandle } from "../../../schema/inputs.ts";

const zPostOptions = z.strictObject({
    format: z.enum(["json", "markdown", "obsidian"]).optional(),
    context: z.enum(["full", "thread"]).optional(),
    replies: z.enum(["top", "recent", "off"]).optional(),
    userinfo: z.enum(["off", "author", "all"]).optional(),
    full: zFlag.or(z.literal("yes")).optional(),
    nocache: zFlag.or(z.literal("yes")).optional(),
    thread: z.string().regex(/^(off|full|conversation|[2-9]|[1-9][0-9]|100)$/)
        .optional().describe(
            "Use off for one post, 2–100 for a post count, or full or conversation for all available context.",
        ),
});

export const zPostsQueryParams = z.union([
    zPostOptions.extend({
        url: z.string().regex(
            /^https?:\/\/(?:(?:www\.)?x|(?:www\.|mobile\.)?twitter)\.com\/[a-zA-Z0-9_]{1,15}\/status\/[0-9]+(?:\/(?:video|photo)\/[1-9][0-9]*)?\/?(?:[?#].*)?$/,
        ).describe("Public post link, e.g. https://x.com/jack/status/20"),
    }),
    zPostOptions.extend({ handle: zHandle, id: z.string().regex(/^[0-9]+$/) }),
]);
