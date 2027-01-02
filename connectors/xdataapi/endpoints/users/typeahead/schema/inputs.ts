import { z } from "zod";

/** `GET /users/typeahead` query parameters. */
export const zTypeaheadQueryParams = z.object({
    q: z.string().min(1).max(50).describe(
        "Start of a handle or a name, 1 to 50 characters.",
    ),
}).strict();
