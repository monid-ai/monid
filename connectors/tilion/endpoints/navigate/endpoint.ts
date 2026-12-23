import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zNavigateBody } from "./schema/inputs.ts";
import { zSessionPathParams } from "../../schema/common.ts";

/**
 * Navigate - `POST /v1/session/{session_id}/navigate`: open a URL in a tab
 * that stays open. The page is checked for walls and challenges and
 * recovery runs INSIDE the session (same exit; a navigate never moves the
 * caller's session) before the answer. Free per call; browser time bills
 * through the resource. Prod 2026-12-07: 10/10 passes, 0.1 to 1.5 s on a
 * plain page; a recovery can run its 55 s (sync) to 180 s budget.
 */
export default defineEndpoint({
    meta: {
        displayName: "Navigate",
        summary:
            "Open a URL in the session's tab; reports the landing (ok, blocked, off target) after in-session recovery.",
        description: "Open a URL in a browser session's tab (the newest, or " +
            "tab_id) so later Act, Elements, Screenshot and the live view " +
            "work on it. The landing is classified: status 'ok' (the page " +
            "you asked for is open), 'redirected_off_target' (a page " +
            "opened but not that one; error says why), 'empty' (404 or " +
            "410 at the origin), 'blocked' (a wall or challenge that " +
            "recovery did not clear; detected names the vendor and " +
            "mechanism), 'error' (the navigation failed) or 'no_results'. " +
            "Returns final_url, title, " +
            "http_status, requested_url and redirected. Follow with Solve " +
            "Challenge on a page that stayed blocked.",
        docsUrl: "https://docs.tilion.dev/sessions/driving",
        categories: ["browser-automation"],
        notes: [
            "A navigate keeps the session's exit: a page that needs a " +
            "stronger exit (ISP, residential) is a job for a new session " +
            "opened with that exit.",
            "A navigation that needs recovery can run up to its budget " +
            "(55 s synchronous) before answering status error, error " +
            "deadline.",
            "409 session_busy: another drive still holds the session after " +
            "a 3 s wait; 409 session_driven_by_client: a Playwright or CDP " +
            "client is attached.",
        ],
    },
    request: { method: "POST", path: "/session/{session_id}/navigate" },
    input: { schema: { pathParams: zSessionPathParams, body: zNavigateBody } },
    // the recovery ladder's sync budget is 55 s; a captured run (2026-12-07)
    // reported budget.total_s 180 after a relaunch, so the ceiling is 190 s
    timeouts: { requestMs: 190_000, runMs: 200_000 },
    resources: {
        uses: [{
            id: "tilion/browser-session",
            key: "$.pathParams.session_id",
        }],
    },
    usage: { model: { kind: UsageModelKind.FREE } },
});
