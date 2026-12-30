import { defineEndpoint } from "@shared/core";
import { zBuyPlanBody } from "./schema/inputs.ts";

/**
 * `buy_plan` — purchases a device subscription, deducted immediately from
 * the caller's own Hardline Phone balance (funded via `request_topup` /
 * `confirm_topup_sent`, not Monid credits — see `../../provider.ts`'s doc
 * comment). This is the one endpoint in the connector that moves real
 * money, just not Monid's money: it is still `FREE` at the Monid usage
 * layer, and the description below says so explicitly so a caller doesn't
 * assume the opposite.
 */
export default defineEndpoint({
    meta: {
        displayName: "Buy Plan",
        summary: "Purchase a Hardline Phone subscription.",
        description: "Purchase a Hardline Phone device subscription. " +
            "Call `list_plans` first to see plan ids and prices. This " +
            "deducts the price immediately from the caller's own Hardline " +
            "Phone balance — fund it first with `request_topup` + " +
            "`confirm_topup_sent` if needed — and fails with an " +
            "insufficient-balance error otherwise. Spends the caller's " +
            "own pre-funded balance, not Monid credits.",
        docsUrl: "https://hardlinephone.com/mcp-docs",
        categories: ["agentic-phone"],
    },
    endpoint: "/buy_plan",
    request: { method: "POST", path: "/mcp" },
    input: {
        schema: { body: zBuyPlanBody },
        toRequest: ({ data }) => ({
            ...data.input,
            body: {
                jsonrpc: "2.0",
                id: 1,
                method: "tools/call",
                params: { name: "buy_plan", arguments: data.input.body ?? {} },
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
