import { defineEndpoint } from "@shared/core";
import { zConfirmTopupSentBody } from "./schema/inputs.ts";

/**
 * `confirm_topup_sent` — tells the vendor a top-up payment was sent, so
 * crediting (manual, on their side) gets triggered. Call once per payment;
 * poll `get_balance` afterward rather than retrying this.
 */
export default defineEndpoint({
    meta: {
        displayName: "Confirm Top-up Sent",
        summary: "Tell Hardline Phone you've sent a top-up payment.",
        description: "Tell Hardline Phone a crypto top-up payment has " +
            "been sent, so their team knows to check for it and credit " +
            "the caller's balance. Call this ONCE after actually sending " +
            "the funds requested via `request_topup` — crediting is " +
            'manual, so don\'t call it again to "retry" or poll; poll ' +
            "`get_balance` instead to see when it lands.",
        docsUrl: "https://hardlinephone.com/mcp-docs",
        categories: ["agentic-phone"],
    },
    endpoint: "/confirm_topup_sent",
    request: { method: "POST", path: "/mcp" },
    input: {
        schema: { body: zConfirmTopupSentBody },
        toRequest: ({ data }) => ({
            ...data.input,
            body: {
                jsonrpc: "2.0",
                id: 1,
                method: "tools/call",
                params: {
                    name: "confirm_topup_sent",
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
