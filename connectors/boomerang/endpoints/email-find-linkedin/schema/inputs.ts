import { z } from "zod";
import { zLinkedinMemberUrl } from "../../../schema/common.ts";

/** `enrichment.email-finder.single` (LinkedIn URL) inputs — Boomerang's own
 *  field name. `type`, `options.tier` and `options.inputKind` are pinned
 *  by `toRequest`. */
export const zEmailFindLinkedinBody = z.object({
    input: zLinkedinMemberUrl,
}).strict();
