import { z } from "zod";

/** `GET /lists/{list_id}/users` path parameters. */
export const zListUsersPathParams = z.object({
    list_id: z.string().min(1).describe(
        "The list job id — `list.id` in a scrapely#lists result.",
    ),
});

/** `GET /lists/{list_id}/users` query parameters — the OpenAPI operation,
 *  optionality only. */
export const zListUsersQueryParams = z.object({
    after_id: z.number().int().min(0).describe(
        "Return users after this row id: `next_after_id` from the previous " +
            "page, or `last_id` to pick up users added since while the job " +
            "is still running. Omit for the first page.",
    ).optional(),
    limit: z.number().int().min(1).max(1000).describe(
        "Users per page, 1-1000 (vendor default 500).",
    ).optional(),
});
