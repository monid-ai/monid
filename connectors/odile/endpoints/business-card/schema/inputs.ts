import { z } from "zod";

/** GET /b/{biz}/agent-card.json path params. */
export const zOdileBusinessCardPathParams = z.object({
    biz: z.string().min(1).describe(
        "The business id: the path segment after /b/ in the 'agent_card' " +
            "URL that odile#resolve returns. Example: odile-labs.",
    ),
}).strict();
