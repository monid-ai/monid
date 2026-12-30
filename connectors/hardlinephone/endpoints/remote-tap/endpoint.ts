import { defineEndpoint } from "@shared/core";
import { zRemoteTapBody } from "./schema/inputs.ts";

/** `remote_tap` — taps the screen at exact pixel coordinates. */
export default defineEndpoint({
    meta: {
        displayName: "Remote Tap",
        summary: "Tap a Hardline Phone device's screen at x,y.",
        description: "Tap a rented Hardline Phone device's screen at " +
            "pixel coordinates `x,y`. Screenshot pixel coordinates match " +
            "tap coordinates exactly (no scaling) — use `remote_screenshot_url` " +
            "to find where to tap, and `list_remote_androids` for the " +
            "device's screen size if needed.",
        docsUrl: "https://hardlinephone.com/mcp-docs",
        categories: ["agentic-phone"],
    },
    endpoint: "/remote_tap",
    request: { method: "POST", path: "/mcp" },
    input: {
        schema: { body: zRemoteTapBody },
        toRequest: ({ data }) => ({
            ...data.input,
            body: {
                jsonrpc: "2.0",
                id: 1,
                method: "tools/call",
                params: {
                    name: "remote_tap",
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
