import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zGetCdpEndpointPathParams } from "./schema/inputs.ts";

/**
 * Get CDP Endpoint - `GET /v1/session/{session_id}/connect`: fresh raw-CDP
 * and Playwright URLs for a live session. The token in the URL is the
 * caller's credential to THEIR browser (bound to the session and the
 * account), which is why it is returned rather than stripped.
 */
export default defineEndpoint({
    meta: {
        displayName: "Get CDP Endpoint",
        summary:
            "Mint fresh CDP and Playwright connect URLs for a session (1800 s token).",
        description: "Mint a fresh raw Chrome DevTools Protocol connect_url " +
            "and a native playwright_url for a live session, each carrying " +
            "a token valid for expires_in seconds (1800). Use the CDP URL " +
            "with chromium.connect_over_cdp, Puppeteer or any CDP client, " +
            "and the Playwright URL with chromium.connect; call again when " +
            "the URLs from Open Browser expired or another process needs to " +
            "attach. Attaching a client gives it the whole browser (every " +
            "tab, every cookie) and makes REST drive calls on the session " +
            "answer 409 session_driven_by_client until it disconnects; " +
            "reads and status still work. CDP traffic is metered as egress " +
            "at the session's exit tier.",
        docsUrl: "https://docs.tilion.dev/sessions/playwright-cdp",
        categories: ["browser-automation"],
        notes: [
            "Right after Open Browser a session still booting answers 409 " +
            "'session browser not ready'; retry after a moment.",
            "Treat the URLs as credentials: whoever holds the token drives " +
            "the browser.",
        ],
    },
    request: { method: "GET", path: "/session/{session_id}/connect" },
    input: { schema: { pathParams: zGetCdpEndpointPathParams } },
    resources: {
        uses: [{
            id: "tilion/browser-session",
            key: "$.pathParams.session_id",
        }],
    },
    usage: { model: { kind: UsageModelKind.FREE } },
});
