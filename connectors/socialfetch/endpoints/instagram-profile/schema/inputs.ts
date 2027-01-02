import { z } from "zod";

export { zInstagramProfilePathParams } from "../../../schema/common.ts";

/** `GET /v2/instagram/profiles/{profile}` query parameters. */
export const zInstagramProfileQueryParams = z.object({
    include: z.array(z.enum(["recentMedia", "about"])).describe(
        "Optional extras: recentMedia (the latest grid posts and Reels) and " +
            "about (About this account details), +1 credit each. Sent to " +
            "the vendor as one comma separated value.",
    ).optional(),
}).strict();
