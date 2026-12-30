import { z } from "zod";

/** `cancel_subscription` — mirrors the vendor's MCP tool input schema. */
export const zCancelSubscriptionBody = z.object({
    subscription_id: z.number().int().describe(
        "ID from list_subscriptions.",
    ),
});
