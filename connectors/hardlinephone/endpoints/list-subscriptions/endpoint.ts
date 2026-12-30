import { defineEndpoint } from "@shared/core";
import { zListSubscriptionsBody } from "./schema/inputs.ts";

/** `list_subscriptions` — the caller's phone subscriptions, active and cancelled. */
export default defineEndpoint({
    meta: {
        displayName: "List Subscriptions",
        summary: "List your Hardline Phone subscriptions.",
        description: "List all of the caller's Hardline Phone " +
            "subscriptions, active and cancelled, each with its " +
            "subscription id, plan, monthly price, status, and phone " +
            "number.",
        docsUrl: "https://hardlinephone.com/mcp-docs",
        categories: ["agentic-phone"],
    },
    endpoint: "/list_subscriptions",
    request: { method: "POST", path: "/mcp" },
    input: {
        schema: { body: zListSubscriptionsBody },
        toRequest: ({ data }) => ({
            ...data.input,
            body: {
                jsonrpc: "2.0",
                id: 1,
                method: "tools/call",
                params: {
                    name: "list_subscriptions",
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
