import { z } from "zod";

/** The id of a box, as `create-box` returns it. */
export const zBoxPathParams = z.strictObject({
    box_id: z.string().regex(/^[a-f0-9]{6,64}$/).describe(
        "The box's id, from Create Box.",
    ),
});

/** Environment variables for one command or program. */
export const zEnv = z.record(z.string(), z.string()).describe(
    "Environment variables for this command only. KookaBox does not keep them.",
);

export const zUser = z.enum(["sandbox", "root"]).describe(
    "Who runs it. Without it: sandbox.",
);

export const zCwd = z.string().min(1).describe(
    "Absolute path of the folder to run in. Without it: /workspace.",
);
