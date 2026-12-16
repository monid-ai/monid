import { z } from "zod";

/**
 * `GET /search?engine=instagram_profile` query parameters (the engine selector is
 * set by the endpoint's `toRequest`, never by the caller). Optionality
 * mirrors https://www.searchapi.io/docs/instagram-profile-api (D25).
 */
export const zQuery = z.object({
    username: z.string().describe(
        "The Instagram username, without @.",
    ),
    zero_retention: z.string().optional().describe(
        "True turns off logging and storage of the request and its answer on SearchApi's side.",
    ),
}).strict();
