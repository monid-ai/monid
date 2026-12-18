import { tool } from "../../schema/tool.ts";
import { z } from "zod";
export default tool(
    "list_profiles",
    "List profiles in the authenticated project.",
    false,
    z.strictObject({
        search: z.string().optional(),
        limit: z.number().int().gt(0).max(200).optional(),
        page: z.number().int().gt(0).optional(),
    }),
);
