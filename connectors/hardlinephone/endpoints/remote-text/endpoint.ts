import { defineEndpoint } from "@shared/core";
import { zRemoteTextBody } from "./schema/inputs.ts";

/** `remote_text` — types into the currently focused field. */
export default defineEndpoint({
    meta: {
        displayName: "Remote Text Entry",
        summary: "Type text into a Hardline Phone device's focused field.",
        description: "Type text into the currently focused field on a " +
            "rented Hardline Phone device. Supports spaces, punctuation " +
            "and symbols, but only printable ASCII: emoji, accented and " +
            "non-English letters are dropped, and newlines are dropped " +
            "(use `remote_key` with `enter` instead). Max 1000 characters " +
            "per call.",
        docsUrl: "https://hardlinephone.com/mcp-docs",
        categories: ["agentic-phone"],
    },
    endpoint: "/remote_text",
    request: { method: "POST", path: "/mcp" },
    input: {
        schema: { body: zRemoteTextBody },
        toRequest: ({ data }) => ({
            ...data.input,
            body: {
                jsonrpc: "2.0",
                id: 1,
                method: "tools/call",
                params: {
                    name: "remote_text",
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
