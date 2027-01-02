import { z } from "zod";

export const zRepliesPath = z.strictObject({
    id: z.string().regex(/^[0-9]{1,25}$/),
});
