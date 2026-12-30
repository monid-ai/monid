import { defineEndpoint } from "@shared/core";
import { zGetBalanceBody } from "./schema/inputs.ts";

/** `get_balance` — the caller's own hardlinephone account balance. */
export default defineEndpoint({
    meta: {
        displayName: "Get Balance",
        summary: "Get your Hardline Phone account balance in USD.",
        description: "Get the current Hardline Phone account balance for " +
            "the authenticated caller, in USD. Call `request_topup` to add " +
            "funds and `buy_plan` to spend them on a device subscription.",
        docsUrl: "https://hardlinephone.com/mcp-docs",
        categories: ["agentic-phone"],
    },
    endpoint: "/get_balance",
    request: { method: "POST", path: "/mcp" },
    input: {
        schema: { body: zGetBalanceBody },
        toRequest: ({ data }) => ({
            ...data.input,
            body: {
                jsonrpc: "2.0",
                id: 1,
                method: "tools/call",
                params: {
                    name: "get_balance",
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
