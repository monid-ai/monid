import { z } from "zod";
import { zCwd, zEnv, zUser } from "../../../schema/common.ts";

/** `POST /v1/boxes/{id}/programs`, without input to a running program. */
export const zStartProgramBody = z.strictObject({
    command: z.string().min(1).describe(
        "The command, run by a shell. It is kept and shown, so put no keys " +
            "in it: use env.",
    ),
    cwd: zCwd.optional(),
    env: zEnv.optional(),
    user: zUser.optional(),
    timeout_seconds: z.number().int().min(1).max(86400).describe(
        "End the program after this many seconds. Without it: no limit.",
    ).optional(),
});
