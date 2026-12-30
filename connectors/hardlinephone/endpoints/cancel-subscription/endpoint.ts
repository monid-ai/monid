import { defineEndpoint } from "@shared/core";
import { zCancelSubscriptionBody } from "./schema/inputs.ts";

/** `cancel_subscription` — cancels an active subscription by id. */
export default defineEndpoint({
    meta: {
        displayName: "Cancel Subscription",
        summary: "Cancel a Hardline Phone subscription by id.",
        description: "Cancel an active Hardline Phone subscription by " +
            "its `subscription_id` (from `list_subscriptions`). This " +
            "stops billing for that device going forward — it does not " +
            "refund the current period.",
        docsUrl: "https://hardlinephone.com/mcp-docs",
        categories: ["agentic-phone"],
    },
    endpoint: "/cancel_subscription",
    request: { method: "POST", path: "/mcp" },
    input: {
        schema: { body: zCancelSubscriptionBody },
        toRequest: ({ data }) => ({
            ...data.input,
            body: {
                jsonrpc: "2.0",
                id: 1,
                method: "tools/call",
                params: {
                    name: "cancel_subscription",
                    arguments: data.input.body ?? {},
                },
            },
        }),
    },
    output: {
        fromResponse: ({ data }) => {
            const body = data.output;
            if (
                body === null || typeof body !== "object" ||
                Array.isArray(body)
            ) {
                return { ok: false, message: "Unknown error" };
            }
            const result = body.result;
            if (
                result === null || typeof result !== "object" ||
                Array.isArray(result)
            ) {
                return {
                    ok: false,
                    message: typeof body.error === "string"
                        ? body.error
                        : body.error !== null &&
                                typeof body.error === "object" &&
                                !Array.isArray(body.error) &&
                                "message" in body.error &&
                                typeof body.error.message === "string"
                        ? body.error.message
                        : "Unknown error",
                };
            }
            const blocks = Array.isArray(result.content) ? result.content : [];
            const first = blocks[0];
            const text = first !== null && typeof first === "object" &&
                    !Array.isArray(first) && first.type === "text" &&
                    typeof first.text === "string"
                ? first.text
                : "";
            return { ok: result.isError !== true, message: text };
        },
    },
});
