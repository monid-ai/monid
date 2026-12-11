import { z } from "zod";

/** `GET zillow.realtyapi.io/autocomplete` query params. */
export const zZillowAutocompleteQueryParams = z.object({
    query: z.string().min(1).describe(
        "Partial text: a place, ZIP or street address, e.g. 'Austin, TX'.",
    ),
}).strict();
