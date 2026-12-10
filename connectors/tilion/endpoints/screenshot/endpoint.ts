import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zScreenshotBody } from "./schema/inputs.ts";
import { zSessionPathParams } from "../../schema/common.ts";

/**
 * Screenshot - `POST /v1/session/{session_id}/screenshot`: the driven tab
 * as a base64 image. FREE on Tilion's standard pricing (owner decision
 * 2026-12-07); the image bytes are metered by Tilion as egress.
 */
export default defineEndpoint({
    meta: {
        displayName: "Screenshot",
        summary:
            "Capture the current page as a base64 JPEG or PNG (viewport, full page, or one element).",
        description: "Capture the session's current tab as an image so an " +
            "agent can see what an action rendered without a person on the " +
            "live view: the viewport by default, the whole scrollable page " +
            "with full_page, or one element with selector. Returns " +
            "image_base64, data_url (the same with a data: prefix, ready " +
            "for an <img> or a vision model), format, full_page and " +
            "size_b64 (characters of base64; the file is about three " +
            "quarters of that in bytes). JPEG at quality 70 is the default " +
            "and far smaller than PNG. Send {} for the defaults.",
        docsUrl: "https://docs.tilion.dev/sessions/driving",
        categories: ["browser-automation"],
        notes: [
            "A full-page capture of a long page can be large (a 1 MB " +
            "payload is about 1.3 MB of base64); clip with selector or " +
            "keep the viewport when you only need to check one region.",
            "While a Playwright or CDP client is attached only a viewport " +
            "capture is served; full_page and selector answer 409 " +
            "session_driven_by_client.",
        ],
    },
    request: { method: "POST", path: "/session/{session_id}/screenshot" },
    input: {
        schema: { pathParams: zSessionPathParams, body: zScreenshotBody },
    },
    resources: {
        uses: [{
            id: "tilion/browser-session",
            key: "$.pathParams.session_id",
        }],
    },
    usage: { model: { kind: UsageModelKind.FREE } },
});
