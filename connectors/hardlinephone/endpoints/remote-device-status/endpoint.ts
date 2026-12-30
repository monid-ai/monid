import { defineEndpoint } from "@shared/core";
import { zRemoteDeviceStatusBody } from "./schema/inputs.ts";

/** `remote_device_status` — live diagnostics for one rented device. */
export default defineEndpoint({
    meta: {
        displayName: "Remote Device Status",
        summary: "Live diagnostics for one Hardline Phone device.",
        description: "Get live diagnostics for a rented Hardline Phone " +
            "device: battery level and charging state, Wi-Fi network and " +
            "signal, mobile carrier / network type / signal bars, uptime, " +
            "and screen/keyguard state. Call this when a screenshot comes " +
            "back all-black, to tell apart screen-off, a secure/lock " +
            "screen, and a mid-transition frame.",
        docsUrl: "https://hardlinephone.com/mcp-docs",
        categories: ["agentic-phone"],
    },
    endpoint: "/remote_device_status",
    request: { method: "POST", path: "/mcp" },
    input: {
        schema: { body: zRemoteDeviceStatusBody },
        toRequest: ({ data }) => ({
            ...data.input,
            body: {
                jsonrpc: "2.0",
                id: 1,
                method: "tools/call",
                params: {
                    name: "remote_device_status",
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
