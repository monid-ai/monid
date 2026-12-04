import { z } from "zod";

/** POST /platform/agent/workspaces body (postware.ai/docs/gateways). */
export const zCreateWorkspaceBody = z.object({
    name: z.string().min(1).max(200).describe(
        "A name for the buyer's workspace, e.g. the buyer's company.",
    ),
}).strict();
