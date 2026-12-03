import { z } from "zod";
import { zLinkedinCompanyUrl } from "../../../schema/common.ts";

/** `enrichment.profiles.single` (company) inputs — Boomerang's own field
 *  name. `type`, `options.entity` and `options.profilesUrlKind` select
 *  the job and are pinned by `toRequest`. */
export const zLinkedinCompanyBody = z.object({
    input: zLinkedinCompanyUrl,
}).strict();
