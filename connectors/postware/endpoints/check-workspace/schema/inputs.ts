import { z } from "zod";
import { zWorkspaceSlug } from "../../../schema/common.ts";

/** GET /platform/agent/workspaces/{slug} path params. */
export const zCheckWorkspacePathParams = z.object({
    slug: zWorkspaceSlug,
}).strict();
