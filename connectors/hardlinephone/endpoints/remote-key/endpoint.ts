import { defineEndpoint } from "@shared/core";
import { zRemoteKeyBody } from "./schema/inputs.ts";

/** `remote_key` — presses a navigation/hardware key. */
export default defineEndpoint({
    meta: {
        displayName: "Remote Key Press",
        summary: "Press a nav/hardware key on a Hardline Phone device.",
        description: "Press a navigation/hardware key (`back`, `home`, " +
            "`app_switcher`, `enter`, `delete`, `volume_up`, " +
            "`volume_down`) on a rented Hardline Phone device. Set " +
            "`repeat_times` (1-100, default 1) to press it repeatedly.",
        docsUrl: "https://hardlinephone.com/mcp-docs",
        categories: ["agentic-phone"],
    },
    endpoint: "/remote_key",
    request: { method: "POST", path: "/mcp" },
    input: {
        schema: { body: zRemoteKeyBody },
        toRequest: ({ data }) => ({
            ...data.input,
            body: {
                jsonrpc: "2.0",
                id: 1,
                method: "tools/call",
                params: {
                    name: "remote_key",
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
