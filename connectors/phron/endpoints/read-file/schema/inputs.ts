import { z } from "zod";

export const zReadFileBody = z.object({
    sandboxId: z.string().min(1).describe("The id of a Sandbox YOU OWN."),
    path: z.string().min(1),
    offset: z.number().int().min(0).describe("Byte to start at.").optional(),
    maxBytes: z.number().int().min(1).max(1048576).optional(),
}).strict();
