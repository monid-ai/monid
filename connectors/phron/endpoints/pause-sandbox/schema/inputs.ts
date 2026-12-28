import { z } from "zod";

export const zPauseSandboxBody = z.object({
    sandboxId: z.string().min(1).describe("The id of a Sandbox YOU OWN."),
}).strict();
