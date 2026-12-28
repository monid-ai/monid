import { z } from "zod";

export const zWriteFilesBody = z.object({
    sandboxId: z.string().min(1).describe("The id of a Sandbox YOU OWN."),
    directory: z.string().describe(
        "Folder relative paths start at. Omit for the home folder.",
    ).optional(),
    files: z.array(
        z.object({
            path: z.string().min(1),
            text: z.string().describe("Text content.").optional(),
            data: z.string().describe("Binary content, base64.").optional(),
        }).strict(),
    ).min(1).max(2000),
}).strict();
