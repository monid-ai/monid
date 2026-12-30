import { defineEndpoint } from "@shared/core";
import { zRemoteCameraPhotoBody } from "./schema/inputs.ts";

/**
 * `remote_camera_photo` — a single photo from the device's physical camera
 * as inline base64 JPEG. The MCP response's content block is `{type:
 * "image", data: <base64>, mimeType: "image/jpeg"}` rather than the
 * `{type: "text"}` block every other endpoint reads, so
 * `output.fromResponse` looks for an `image` block instead.
 */
export default defineEndpoint({
    meta: {
        displayName: "Remote Camera Photo",
        summary: "Grab a photo from a Hardline Phone device's webcam.",
        description: "Grab a single photo from a rented Hardline Phone " +
            "device's physical camera (webcam), as inline base64 JPEG " +
            "data.",
        docsUrl: "https://hardlinephone.com/mcp-docs",
        categories: ["agentic-phone"],
    },
    endpoint: "/remote_camera_photo",
    request: { method: "POST", path: "/mcp" },
    input: {
        schema: { body: zRemoteCameraPhotoBody },
        toRequest: ({ data }) => ({
            ...data.input,
            body: {
                jsonrpc: "2.0",
                id: 1,
                method: "tools/call",
                params: {
                    name: "remote_camera_photo",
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
