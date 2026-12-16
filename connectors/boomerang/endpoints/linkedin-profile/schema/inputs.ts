import { z } from "zod";
import { zLinkedinMemberUrl } from "../../../schema/common.ts";

/** `enrichment.profiles.single` (person) inputs — Boomerang's own field
 *  name. `type` and `options.entity` select the job and are pinned by
 *  `toRequest`, so they are not caller input. */
export const zLinkedinProfileBody = z.object({
    input: zLinkedinMemberUrl,
}).strict();
