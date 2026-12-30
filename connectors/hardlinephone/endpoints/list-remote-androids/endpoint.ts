import { defineEndpoint } from "@shared/core";
import { zListRemoteAndroidsBody } from "./schema/inputs.ts";

/** `list_remote_androids` — the caller's own rented devices. */
export default defineEndpoint({
    meta: {
        displayName: "List Remote Android Devices",
        summary: "List your rented Hardline Phone devices.",
        description: "List the caller's rented Hardline Phone Android " +
            "devices, one line each: `hardware_id` (needed by every other " +
            "remote_* endpoint), online/offline status, phone number, " +
            "screen size, and whether a physical camera is attached.",
        docsUrl: "https://hardlinephone.com/mcp-docs",
        categories: ["agentic-phone"],
    },
    endpoint: "/list_remote_androids",
    request: { method: "POST", path: "/mcp" },
    input: {
        schema: { body: zListRemoteAndroidsBody },
        toRequest: ({ data }) => ({
            ...data.input,
            body: {
                jsonrpc: "2.0",
                id: 1,
                method: "tools/call",
                params: {
                    name: "list_remote_androids",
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
