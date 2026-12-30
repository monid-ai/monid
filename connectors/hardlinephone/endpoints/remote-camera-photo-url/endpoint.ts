import { defineEndpoint } from "@shared/core";
import { zRemoteCameraPhotoUrlBody } from "./schema/inputs.ts";

/**
 * `remote_camera_photo_url` — same photo as `remote_camera_photo`, but
 * returned as a short-lived hosted URL (same shape as
 * `remote_screenshot_url`: a `resource_link` block plus a markdown-image
 * text block carrying the same URL).
 */
export default defineEndpoint({
    meta: {
        displayName: "Remote Camera Photo URL",
        summary: "Grab a webcam photo as a hosted image URL.",
        description: "Grab a single photo from a rented Hardline Phone " +
            "device's physical camera (webcam) and return it as a " +
            "short-lived (~10 minute) hosted image URL instead of inline " +
            "base64 data.",
        docsUrl: "https://hardlinephone.com/mcp-docs",
        categories: ["agentic-phone"],
    },
    endpoint: "/remote_camera_photo_url",
    request: { method: "POST", path: "/mcp" },
    input: {
        schema: { body: zRemoteCameraPhotoUrlBody },
        toRequest: ({ data }) => ({
            ...data.input,
            body: {
                jsonrpc: "2.0",
                id: 1,
                method: "tools/call",
                params: {
                    name: "remote_camera_photo_url",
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
