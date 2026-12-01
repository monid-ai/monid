import { z } from "zod";

/** POST /run-cloud/sandboxes/{id}/exec body. */
export const zRunCommandBody = z.object({
    cmd: z.array(z.string()).min(1).describe(
        "The program and its arguments, run directly without a shell. For " +
            "pipes, `&&` or redirects, run a shell: " +
            '["bash", "-lc", "npm ci && npm test"].',
    ),
    cwd: z.string().min(1).describe(
        "The working directory, an absolute path. Default /.",
    ).optional(),
    env: z.record(z.string(), z.string()).describe(
        "Extra environment variables for this command only.",
    ).optional(),
    timeout_seconds: z.number().int().min(1).max(86_400).describe(
        "Kill the command after this many seconds.",
    ).optional(),
}).strict();
