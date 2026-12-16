import { z } from "zod";

/** Request body for `POST /tools/find_similar_projects`. */
export const zFindSimilarProjectsBody = z.object({
    repo: z.string().min(1).describe(
        "Seed repository in `owner/name` format (e.g. `karpathy/llm.c`) " +
            "or a full `https://github.com/owner/name` URL.",
    ),
    limit: z.number().int().min(1).max(25).optional().describe(
        "Maximum number of similar projects to return (1-25). Defaults to " +
            "10 server-side when omitted.",
    ),
});
