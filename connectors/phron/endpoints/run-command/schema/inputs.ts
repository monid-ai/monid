import { z } from "zod";

export const zRunCommandBody = z.object({
    sandboxId: z.string().min(1).describe("The id of a Sandbox YOU OWN."),
    command: z.string().min(1).max(65536).describe(
        "The command line, as /bin/sh reads it.",
    ),
    workingDirectory: z.string().describe(
        "Folder the command starts in. Omit for the home folder.",
    ).optional(),
    env: z.record(z.string(), z.string()).meta({ maxProperties: 64 })
        .describe(
            "Variables added to the command's environment, at most 64.",
        ).optional(),
    timeoutSeconds: z.number().int().min(1).max(50).describe(
        "The command is killed after this long. 30 when omitted.",
    ).optional(),
}).strict();
