import { defineEndpoint } from "@shared/core";
import { zRemoteScreenshotUrlBody } from "./schema/inputs.ts";

/**
 * `remote_screenshot_url` — a screenshot as a short-lived (~10 min) hosted
 * image URL rather than inline base64 data, so it renders directly in a
 * chat UI. The vendor's MCP tool answers with two content blocks — a
 * `resource_link` (uri/name/description/mimeType) and a markdown-image
 * text block carrying the same URL — `output.fromResponse` below pulls the
 * `resource_link`'s `uri` out as `imageUrl` and keeps the text as
 * `message` so a caller gets a plain `{ok, imageUrl, message}` either way.
 */
export default defineEndpoint({
    meta: {
        displayName: "Remote Screenshot URL",
        summary: "Screenshot a Hardline Phone device as a hosted image URL.",
        description: "Take a screenshot of a rented Hardline Phone " +
            "device's current screen and return it as a short-lived " +
            "(~10 minute) hosted image URL. If you just sent a " +
            "tap/swipe/key/text/wake, wait ~500-800ms first — an " +
            "immediate screenshot often lands mid-transition-animation. " +
            "An all-black image is ambiguous (screen off, a secure/lock " +
            "screen, or a mid-transition frame) — call " +
            "`remote_device_status` to tell which.",
        docsUrl: "https://hardlinephone.com/mcp-docs",
        categories: ["agentic-phone"],
    },
    endpoint: "/remote_screenshot_url",
    request: { method: "POST", path: "/mcp" },
    input: {
        schema: { body: zRemoteScreenshotUrlBody },
        toRequest: ({ data }) => ({
            ...data.input,
            body: {
                jsonrpc: "2.0",
                id: 1,
                method: "tools/call",
                params: {
                    name: "remote_screenshot_url",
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
                return { ok: false, message: "Unknown error", imageUrl: "" };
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
                    imageUrl: "",
                };
            }
            const blocks = Array.isArray(result.content) ? result.content : [];
            let imageUrl = "";
            let message = "";
            for (const block of blocks) {
                if (
                    block === null || typeof block !== "object" ||
                    Array.isArray(block)
                ) continue;
                if (
                    block.type === "resource_link" &&
                    typeof block.uri === "string"
                ) {
                    imageUrl = block.uri;
                }
                if (block.type === "text" && typeof block.text === "string") {
                    message = block.text;
                }
            }
            return { ok: result.isError !== true, imageUrl, message };
        },
    },
});
