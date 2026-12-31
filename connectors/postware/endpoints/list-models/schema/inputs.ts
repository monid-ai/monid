import { z } from "zod";
import { zWorkspaceSlug } from "../../../schema/common.ts";

/** GET /w/{workspace}/v1/schema path params. */
export const zListModelsPathParams = z.object({
    workspace: zWorkspaceSlug,
}).strict();
