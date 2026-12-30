import { defineEndpoint } from "@shared/core";
import { zRemoteSwipeBody } from "./schema/inputs.ts";

/** `remote_swipe` — swipe/drag, also doubles as long-press and drag. */
export default defineEndpoint({
    meta: {
        displayName: "Remote Swipe",
        summary: "Swipe or drag on a Hardline Phone device's screen.",
        description: "Swipe/drag on a rented Hardline Phone device's " +
            "screen from (x1,y1) to (x2,y2) in pixel coordinates, e.g. to " +
            "scroll or open the notification drawer. To UNLOCK the lock " +
            "screen: a fast swipe does NOT work — call `remote_wake` " +
            "first, then swipe from the very bottom edge (x=center, y " +
            "near screen_height) up to about 60% of screen height, with " +
            "`duration_ms` >= 1500 (a slow press-and-drag, not a flick). " +
            "Also doubles as a long-press (large `duration_ms`, x1≈x2 and " +
            "y1≈y2, little/no movement) or a drag (`duration_ms` with " +
            "real movement, e.g. to reorder a list by its drag handle) — " +
            "there is no separate long-press endpoint.",
        docsUrl: "https://hardlinephone.com/mcp-docs",
        categories: ["agentic-phone"],
    },
    endpoint: "/remote_swipe",
    request: { method: "POST", path: "/mcp" },
    input: {
        schema: { body: zRemoteSwipeBody },
        toRequest: ({ data }) => ({
            ...data.input,
            body: {
                jsonrpc: "2.0",
                id: 1,
                method: "tools/call",
                params: {
                    name: "remote_swipe",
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
