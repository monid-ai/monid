import { z } from "zod";

/** `GET /lists/{list_id}` path parameters. */
export const zListStatusPathParams = z.object({
    list_id: z.string().min(1).describe(
        "The list job id — `list.id` in a scrapely#lists result.",
    ),
});
