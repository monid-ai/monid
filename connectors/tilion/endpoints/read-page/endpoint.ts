import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zReadPageBody } from "./schema/inputs.ts";

/**
 * Read Page - `POST /v1/extract` with a session_id: load a page in the
 * session's browser and return its main content as clean markdown (plus
 * optional text, html, links and metadata).
 *
 * FREE: Tilion's standard pricing has no per-read charge (owner decision
 * 2026-12-07); only browser minutes and egress bill, through the resource.
 */
export default defineEndpoint({
    meta: {
        displayName: "Read Page",
        summary:
            "Load a page in the session and return its main content as clean markdown (text, html, links, metadata optional).",
        description: "Load a URL in the session's browser, with the " +
            "session's cookies and logins, and return the page's main " +
            "content as clean markdown. Ask for text, " +
            "html, links or metadata through formats. The response carries " +
            "final_url, title, markdown (and markdown_len, tokens_estimate), " +
            "status ('ok', or a typed outcome: source_empty, challenged, " +
            "hard_blocked, requires_login, rate_limited) with blocked_reason, " +
            "self_healed (reached only after a residential unlock), " +
            "premium_required and truncated. Use it when the content is " +
            "going into a model context; use Navigate when you want to keep " +
            "driving the page.",
        docsUrl: "https://docs.tilion.dev/reading/extract",
        categories: ["browser-automation"],
        notes: [
            "Free: no per-read charge; only the session's browser time " +
            "and egress bill. A blocked, empty or login-walled read is " +
            "reported in status, never charged.",
            "A blocked page may be retried through a stronger exit " +
            "(self_healed true); the bytes of that retry bill as premium " +
            "egress ($5.00 per GB).",
            "The read drives the session: it waits up to 3 s for a running " +
            "drive and then answers 409 session_busy; 409 " +
            "session_driven_by_client while a client is attached.",
        ],
    },
    request: { method: "POST", path: "/extract" },
    input: { schema: { body: zReadPageBody } },
    // wait_ms can be 60 s; the read itself follows
    timeouts: { requestMs: 90_000, runMs: 100_000 },
    resources: {
        uses: [{
            id: "tilion/browser-session",
            key: "$.body.session_id",
        }],
    },
    usage: { model: { kind: UsageModelKind.FREE } },
});
