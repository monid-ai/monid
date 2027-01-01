import { defineEndpoint, UsageModelKind } from "@shared/core";
import { z } from "zod";

export default defineEndpoint({
    meta: {
        displayName: "Magic Hour Create credit-pack checkout link",
        summary: "Create credit-pack checkout link",
        description:
            "Create a Stripe Checkout link for the account that owns the supplied Magic Hour API key. The account holder completes the purchase in a browser. pack_count takes priority over credit_shortfall.",
        docsUrl: "https://docs.magichour.ai/api-reference/overview",
        categories: ["image-generation"],
    },
    endpoint: "/v1/account/checkout",
    request: { method: "POST", path: "/v1/account/checkout" },
    input: {
        schema: {
            body: z.object({
                type: z.literal("credit_pack"),
                pack_count: z.number().int().min(1).max(10_000).optional(),
                credit_shortfall: z.number().min(1).optional(),
            }).strict(),
        },
    },
    usage: {
        model: { kind: UsageModelKind.FREE },
        consolidate: ({ data }) => ({ credits: {}, output: data.output }),
    },
});
