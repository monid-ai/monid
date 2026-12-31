import { z } from "zod";
import { zModelName, zWorkspaceSlug } from "../../../schema/common.ts";

/** POST /w/{workspace}/v1/{model}/query path params. */
export const zQueryRecordsPathParams = z.object({
    workspace: zWorkspaceSlug,
    model: zModelName,
}).strict();

/** POST /w/{workspace}/v1/{model}/query body: the API's Query object
 *  (postware.ai/docs/api). Optionality only. */
export const zQueryRecordsBody = z.object({
    where: z.record(z.string(), z.any()).describe(
        "Condition object: field paths mapped to values or to " +
            "{operator: value}; and, or and not combine conditions. " +
            "Operators: eq, ne, lt, lte, gt, gte, in, nin, contains, " +
            "starts_with, ends_with, is_null, exists, any, all, none, " +
            'between. Example: {"emails.value": "jane@example.com"}.',
    ).optional(),
    search: z.string().describe(
        "Full-text search with prefix matching, combined with where.",
    ).optional(),
    order: z.array(z.string()).describe(
        "Field paths to sort by; a leading - sorts descending. Default " +
            '["-updated_at"].',
    ).optional(),
    limit: z.number().int().min(1).max(500).describe(
        "Page size, 1 to 500. Default 50.",
    ).optional(),
    cursor: z.string().describe(
        "The next_cursor of the previous page.",
    ).optional(),
    fields: z.array(z.string()).describe(
        "Top-level fields to return.",
    ).optional(),
    include: z.array(z.string()).describe(
        "Reference fields to expand, one level deep.",
    ).optional(),
    include_deleted: z.boolean().describe(
        "Also return deleted records. Default false.",
    ).optional(),
}).strict();
