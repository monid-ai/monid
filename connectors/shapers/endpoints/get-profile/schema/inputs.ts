import { z } from "zod";

/** Request body for `POST /tools/get_profile`. */
export const zGetProfileBody = z.object({
    handle: z.string().min(1).describe(
        "Contributor identifier: a GitHub login, ORCID iD, or " +
            "`source:name` id returned by `find_candidates`.",
    ),
});
