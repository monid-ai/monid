import { z } from "zod";
import { zLinkedinMemberUrl } from "../../../schema/common.ts";

/** `enrichment.mobile-finder.single` inputs — Boomerang's own field names.
 *  Boomerang requires `options.region`; `type` is pinned by `toRequest`. */
export const zPhoneFindBody = z.object({
    input: zLinkedinMemberUrl,
    options: z.object({
        region: z.enum(["include", "exclude"]).describe(
            "'include' or 'exclude' US and UK numbers.",
        ),
    }).strict(),
}).strict();
