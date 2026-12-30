import { defineEndpoint } from "@shared/core";
import { zWithdrawBody } from "./schema/inputs.ts";

/**
 * `withdraw` — requests a withdrawal from the caller's own Hardline Phone
 * balance; staff follow up by email to arrange the actual crypto payout.
 * Immediately debits the caller's balance (vendor-side), not Monid credits.
 */
export default defineEndpoint({
    meta: {
        displayName: "Withdraw",
        summary: "Request a withdrawal from your Hardline Phone balance.",
        description: "Request a withdrawal of funds from the caller's " +
            "Hardline Phone balance. The vendor's team follows up by " +
            "email to arrange the crypto payment — this call itself only " +
            "registers the request and immediately debits the requested " +
            "amount from the caller's balance.",
        docsUrl: "https://hardlinephone.com/mcp-docs",
        categories: ["agentic-phone"],
    },
    endpoint: "/withdraw",
    request: { method: "POST", path: "/mcp" },
    input: {
        schema: { body: zWithdrawBody },
        toRequest: ({ data }) => ({
            ...data.input,
            body: {
                jsonrpc: "2.0",
                id: 1,
                method: "tools/call",
                params: { name: "withdraw", arguments: data.input.body ?? {} },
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
