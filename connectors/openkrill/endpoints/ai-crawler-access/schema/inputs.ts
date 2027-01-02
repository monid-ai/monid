import { z } from "zod";

export const zBody = z.object({
    url: z.string().min(3).max(2048).describe(
        "A public web address, such as https://example.com/pricing. A bare " +
            "domain means https.",
    ),
}).strict();
