import { z } from "zod";
import { zModelName, zWorkspaceSlug } from "../../../schema/common.ts";

/** GET /w/{workspace}/v1/schema/{model} path params. */
export const zDescribeModelPathParams = z.object({
    workspace: zWorkspaceSlug,
    model: zModelName,
}).strict();
