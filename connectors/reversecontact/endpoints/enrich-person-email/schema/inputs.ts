import { z } from "zod";

/** The email arm of `POST /v2/enrich/persons`: one address, nothing else. */
export const zEnrichPersonEmailBody = z.object({
    email: z.email().describe(
        "The person's email address, ideally a work email, which " +
            "resolves best.",
    ),
}).strict();
