import { z } from "zod";

/** `buy_plan` — mirrors the vendor's MCP tool input schema. */
export const zBuyPlanBody = z.object({
    plan: z.enum(["remote-android", "remote-android-camera"]).describe(
        "Plan id - get options from list_plans.",
    ),
});
