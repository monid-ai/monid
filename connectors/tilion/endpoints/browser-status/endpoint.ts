import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zBrowserStatusPathParams } from "./schema/inputs.ts";

/**
 * Browser Status - `GET /v1/session/{session_id}/status`: the lifecycle
 * record of a session, live or ended, without touching its idle clock. A
 * live session answers its current record; an ended one answers 200 with
 * its terminal record for an hour (state, reason, closed_at, egress),
 * which is what makes this the route a monitor polls.
 */
export default defineEndpoint({
    meta: {
        displayName: "Browser Status",
        summary:
            "Read a session's live or terminal record without extending its idle clock.",
        description: "Read where a browser session stands: state ('ready' " +
            "while drivable; 'closed' or 'expired' with reason, origin and " +
            "closed_at once it ended), region, exit and exit_tier, device, " +
            "created_at, last_active, idle_timeout, ttl and expires_at, the " +
            "exit egress so far, plus verification when a page check is running " +
            "in the background ('verifying' with retry_after_s, or " +
            "'finished' with outcome cleared, still_blocked or interrupted). " +
            "Free, and it does not reset the idle clock, so poll it from a " +
            "monitor. A session that ended by idle or ttl keeps its record " +
            "readable for up to one hour; after Close Browser the id " +
            "answers 404.",
        docsUrl: "https://docs.tilion.dev/sessions/sessions",
        categories: ["browser-automation"],
        notes: [
            "connect_url, connect_expires_in and playwright_url are always " +
            "null here; mint them with Get CDP Endpoint.",
        ],
    },
    request: { method: "GET", path: "/session/{session_id}/status" },
    input: { schema: { pathParams: zBrowserStatusPathParams } },
    resources: {
        uses: [{
            id: "tilion/browser-session",
            key: "$.pathParams.session_id",
        }],
    },
    usage: { model: { kind: UsageModelKind.FREE } },
});
