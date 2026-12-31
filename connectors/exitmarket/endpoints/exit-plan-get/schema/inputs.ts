import { z } from "zod";

export const zExitPlanGetPath = z.object({
    id: z.string().uuid().describe(
        "Exit Plan id returned by Create Exit Plan.",
    ),
}).strict();
