import { defineEndpoint } from "@shared/core";
import { zListPlansBody } from "./schema/inputs.ts";

/**
 * `list_plans` — the vendor's MCP tool of the same name, called over the
 * shared `POST /mcp` JSON-RPC envelope (see `../../provider.ts`).
 */
export default defineEndpoint({
    meta: {
        displayName: "List Phone Plans",
        summary: "List available Hardline Phone subscription plans.",
        description: "List every Hardline Phone subscription plan with " +
            "its monthly USD price and plan id. Call this before " +
            "`buy_plan` to see what is available, and before " +
            "`request_topup` to know how much balance you need.",
        docsUrl: "https://hardlinephone.com/mcp-docs",
        categories: ["agentic-phone"],
    },
    endpoint: "/list_plans",
    request: { method: "POST", path: "/mcp" },
    input: {
        schema: { body: zListPlansBody },
        toRequest: ({ data }) => ({
            ...data.input,
            body: {
                jsonrpc: "2.0",
                id: 1,
                method: "tools/call",
                params: {
                    name: "list_plans",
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
