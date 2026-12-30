import { defineEndpoint } from "@shared/core";
import { zRemoteScreenshotBody } from "./schema/inputs.ts";

/**
 * `remote_screenshot` — a screenshot as inline base64 PNG data, the twin of
 * `remote_screenshot_url`. Like `remote_camera_photo`, the MCP response's
 * content block is `{type: "image", data: <base64>, mimeType: "image/png"}`
 * rather than `{type: "text"}`, so `output.fromResponse` looks for an
 * `image` block instead.
 */
export default defineEndpoint({
    meta: {
        displayName: "Remote Screenshot",
        summary: "Screenshot a Hardline Phone device as inline PNG data.",
        description: "Take a screenshot of a rented Hardline Phone " +
            "device's current screen and return it as inline base64 PNG " +
            "data. If you just sent a tap/swipe/key/text/wake, wait " +
            "~500-800ms first — an immediate screenshot often lands " +
            "mid-transition-animation. An all-black image is ambiguous " +
            "(screen off, a secure/lock screen, or a mid-transition " +
            "frame) — call `remote_device_status` to tell which. Use " +
            "`remote_screenshot_url` instead when the image needs to be " +
            "visible in a chat UI.",
        docsUrl: "https://hardlinephone.com/mcp-docs",
        categories: ["agentic-phone"],
    },
    endpoint: "/remote_screenshot",
    request: { method: "POST", path: "/mcp" },
    input: {
        schema: { body: zRemoteScreenshotBody },
        toRequest: ({ data }) => ({
            ...data.input,
            body: {
                jsonrpc: "2.0",
                id: 1,
                method: "tools/call",
                params: {
                    name: "remote_screenshot",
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
                return {
                    ok: false,
                    message: "Unknown error",
                    imageBase64: "",
                    mimeType: "",
                };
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
                    imageBase64: "",
                    mimeType: "",
                };
            }
            const blocks = Array.isArray(result.content) ? result.content : [];
            let imageBase64 = "";
            let mimeType = "";
            let message = "";
            for (const block of blocks) {
                if (
                    block === null || typeof block !== "object" ||
                    Array.isArray(block)
                ) continue;
                if (block.type === "image") {
                    if (typeof block.data === "string") {
                        imageBase64 = block.data;
                    }
                    if (typeof block.mimeType === "string") {
                        mimeType = block.mimeType;
                    }
                }
                if (block.type === "text" && typeof block.text === "string") {
                    message = block.text;
                }
            }
            return {
                ok: result.isError !== true,
                imageBase64,
                mimeType,
                message,
            };
        },
    },
});
