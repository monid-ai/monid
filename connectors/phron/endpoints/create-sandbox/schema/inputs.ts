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
    cpu: z.enum(["SANDBOX_CPU_STANDARD", "SANDBOX_CPU_PERFORMANCE"])
        .describe(
            "SANDBOX_CPU_PERFORMANCE with the computer template (or your " +
                "own Devbox template) makes a Performance Devbox, Germany " +
                "only. Standard when omitted.",
        ).optional(),
    vcpus: z.number().int().min(1).max(24).describe(
        "Standard Sandbox: 1, 2, 4, 8, 16 or 24. Standard Devbox: 1, 2, 4 " +
            "or 8. Performance Devbox: 1, 2, 4, 8, 16 or 24. Send with " +
            "memoryGib, or neither for the template's size.",
    ).optional(),
    memoryGib: z.number().int().min(2).max(96).describe(
        "2, 3 or 4 GiB for each vCPU; a Performance Devbox also 6 up to " +
            "16 vCPUs.",
    ).optional(),
    lifetimeSeconds: z.number().int().min(60).max(2419200).describe(
        "The Sandbox is deleted this long after it is created, paused " +
            "or not. At most 28 days; 3600 when omitted.",
    ).optional(),
    idleTimeoutSeconds: z.number().int().min(60).max(86400).describe(
        "Pause after this long without activity.",
    ).optional(),
}).strict();
