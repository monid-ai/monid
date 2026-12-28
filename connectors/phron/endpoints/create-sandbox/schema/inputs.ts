import { z } from "zod";

export const zCreateSandboxBody = z.object({
    templateId: z.string().min(1).describe(
        "A template id from /list-templates.",
    ),
    name: z.string().min(1).max(63).describe('"sandbox" when omitted.')
        .optional(),
    location: z.enum(["fsn1", "hel1"]).describe(
        "fsn1 is Germany, hel1 is Finland. Germany when omitted.",
    ).optional(),
    vcpus: z.number().int().min(1).max(16).describe(
        "1, 2, 4, 8 or 16. Send with memoryGib, or neither for the " +
            "template's size.",
    ).optional(),
    memoryGib: z.number().int().min(2).max(64).describe(
        "2, 3 or 4 GiB for each vCPU.",
    ).optional(),
    lifetimeSeconds: z.number().int().min(60).max(2419200).describe(
        "The Sandbox is deleted this long after it is created, paused " +
            "or not. At most 28 days; 3600 when omitted.",
    ).optional(),
    idleTimeoutSeconds: z.number().int().min(60).max(86400).describe(
        "Pause after this long without activity.",
    ).optional(),
}).strict();
