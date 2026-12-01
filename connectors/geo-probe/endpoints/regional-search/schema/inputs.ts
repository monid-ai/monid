import { z } from "zod";

export const zRegionalSearchBody = z.strictObject({
    prompt: z.string().min(1).regex(/\S/).describe(
        "A nonblank question or search task.",
    ),
    region: z.enum(["KR", "JP", "US"]).describe(
        "South Korea (KR), Japan (JP), or the United States (US).",
    ),
});
