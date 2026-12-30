import { defineEndpoint } from "@shared/core";
import { zRemoteWakeBody } from "./schema/inputs.ts";

/** `remote_wake` — wakes the screen without toggling it off if already on. */
export default defineEndpoint({
    meta: {
        displayName: "Remote Wake",
        summary: "Wake a Hardline Phone device's screen.",
        description: "Wake a rented Hardline Phone device's screen, using " +
            "the dedicated wake key rather than the power toggle — safe to " +
            "call even if the screen is already on, since it never turns " +
            "the screen off. Call this once before interacting with the " +
            "device, or whenever a screenshot comes back all black. This " +
            "only wakes the screen; it does not unlock the lock screen " +
            "(see `remote_swipe`'s description for the unlock gesture).",
        docsUrl: "https://hardlinephone.com/mcp-docs",
        categories: ["agentic-phone"],
    },
    endpoint: "/remote_wake",
    request: { method: "POST", path: "/mcp" },
    input: {
        schema: { body: zRemoteWakeBody },
        toRequest: ({ data }) => ({
            ...data.input,
            body: {
                jsonrpc: "2.0",
                id: 1,
                method: "tools/call",
                params: {
                    name: "remote_wake",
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
