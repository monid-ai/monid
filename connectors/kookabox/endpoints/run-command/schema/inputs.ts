import { z } from "zod";
import { zCwd, zEnv, zUser } from "../../../schema/common.ts";

/** `POST /v1/boxes/{id}/exec`, without its streaming answer. */
export const zRunCommandBody = z.strictObject({
    command: z.string().min(1).describe("The command, run by a shell."),
    cwd: zCwd.optional(),
    env: zEnv.optional(),
    user: zUser.optional(),
    timeout_seconds: z.number().int().min(1).max(900).describe(
        "Stop the command after this many seconds. Without it: 60.",
    ).optional(),
});
