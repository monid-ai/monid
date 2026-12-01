import { z } from "zod";
import { zSandboxEnv, zSandboxPath } from "../../../schema/common.ts";

/** POST /run-cloud/sandboxes/{id}/exec body. */
export const zRunCommandBody = z.object({
    cmd: z.array(z.string()).min(1).describe(
        "The program and its arguments, run directly without a shell. For " +
            "pipes, `&&` or redirects, run a shell: " +
            '["bash", "-lc", "npm ci && npm test"].',
    ),
    cwd: zSandboxPath.describe(
        "The working directory, an absolute path. Default /.",
    ).optional(),
    env: zSandboxEnv.describe(
        "Extra environment variables for this command only. Names that " +
            "start with SBX_ are reserved.",
    ).optional(),
    timeout_seconds: z.number().int().min(1).max(86_400).describe(
        "Kill the command after this many seconds.",
    ).optional(),
}).strict();
