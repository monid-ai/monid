import { z } from "zod";

export const zResumeSandboxBody = z.object({
    sandboxId: z.string().min(1).describe("The id of a Sandbox YOU OWN."),
}).strict();
