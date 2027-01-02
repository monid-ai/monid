import { z } from "zod";

/**
 * `GET /search?engine=instagram_profile` query parameters (the engine selector is
 * set by the endpoint's `toRequest`, never by the caller). Optionality
 * mirrors https://www.searchapi.io/docs/instagram-profile-api (D25).
 */
export const zQuery = z.object({
    username: z.string().min(1).regex(
        /^(?!\s*@\s*$)\s*@?(?!@?\.\.\s*$)[^/:\s]{1,30}\s*$/,
    ).describe(
        "The Instagram username, up to 30 characters; a leading @ is allowed.",
    ),
    zero_retention: z.boolean().optional().describe(
        "Enterprise only. True keeps no copy of the request or its answer on SearchApi's side.",
    ),
}).strict();
