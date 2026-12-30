import { defineEndpoint } from "@shared/core";
import { zRemoteStayAwakeBody } from "./schema/inputs.ts";

/**
 * `remote_stay_awake` — reads or changes the device's "stay awake while
 * charging" setting. Call with only `hardware_id` to READ the current
 * setting; also pass `enabled` to CHANGE it. Either way the vendor answers
 * with one text block stating whether it is now ON or OFF.
 */
export default defineEndpoint({
    meta: {
        displayName: "Remote Stay Awake",
        summary: "Read or set a Hardline Phone device's stay-awake setting.",
        description: "Read or change a rented Hardline Phone device's " +
            '"stay awake while charging" setting — effectively "keep ' +
            'screen on" (these phones are permanently plugged in, so ' +
            "enabling this keeps the screen on indefinitely). Turning " +
            "this ON at the start of a session avoids needing " +
            "`remote_wake` before every action; turn it back OFF at the " +
            "end. Call with only `hardware_id` to READ the current " +
            "setting; also pass `enabled` (true/false) to CHANGE it. " +
            "Either way the result states whether it is now ON or OFF.",
        docsUrl: "https://hardlinephone.com/mcp-docs",
        categories: ["agentic-phone"],
    },
    endpoint: "/remote_stay_awake",
    request: { method: "POST", path: "/mcp" },
    input: {
        schema: { body: zRemoteStayAwakeBody },
        toRequest: ({ data }) => ({
            ...data.input,
            body: {
                jsonrpc: "2.0",
                id: 1,
                method: "tools/call",
                params: {
                    name: "remote_stay_awake",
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
