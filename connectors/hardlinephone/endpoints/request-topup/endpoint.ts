import { defineEndpoint } from "@shared/core";
import { zRequestTopupBody } from "./schema/inputs.ts";

/**
 * `request_topup` — returns the deposit address/amount for one crypto/chain.
 * Does not itself move money; `confirm_topup_sent` is the follow-up once
 * the caller has actually paid. `FREE` at the Monid layer, same as every
 * other endpoint — see `../../provider.ts`.
 */
export default defineEndpoint({
    meta: {
        displayName: "Request Top-up",
        summary: "Get a deposit address to fund your Hardline Phone balance.",
        description: "Get the deposit address and exact amount to top up " +
            "the caller's Hardline Phone balance with one " +
            "cryptocurrency/chain. Call `confirm_topup_sent` after " +
            "actually sending the payment — crediting is done manually by " +
            "the vendor's team, so poll `get_balance` afterward rather " +
            'than calling either of these tools again to "retry."',
        docsUrl: "https://hardlinephone.com/mcp-docs",
        categories: ["agentic-phone"],
    },
    endpoint: "/request_topup",
    request: { method: "POST", path: "/mcp" },
    input: {
        schema: { body: zRequestTopupBody },
        toRequest: ({ data }) => ({
            ...data.input,
            body: {
                jsonrpc: "2.0",
                id: 1,
                method: "tools/call",
                params: {
                    name: "request_topup",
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
