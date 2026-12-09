import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zSessionRequestBody } from "./schema/inputs.ts";
import { zSessionPathParams } from "../../schema/common.ts";

/**
 * Session Request (browser-curl) - `POST /v1/session/{session_id}/request`:
 * send an HTTP request through the session's own Chrome, carrying its
 * cookies, TLS and HTTP/2 fingerprint and exit IP. Free per call; the
 * response bytes bill as egress at the session's exit tier.
 */
export default defineEndpoint({
    meta: {
        displayName: "Session Request",
        summary:
            "Send an HTTP request through the session's own Chrome, with its cookies, TLS fingerprint and exit IP.",
        description: "Replay a site's own API from inside the session's " +
            "browser: the request carries the browser's cookies, its TLS " +
            "and HTTP/2 fingerprint and the session's exit IP, so it is " +
            "indistinguishable from a request the page itself would make. " +
            "Navigate to the site first, then call its JSON or GraphQL " +
            "endpoint with the cookies that page holds. Returns the " +
            "response status, headers, body (UTF-8 for textual content, " +
            "else base64 with bodyEncoding base64, 10 MiB cap), finalUrl, " +
            "fromCache and timingMs. Use an isolated context id to hold a " +
            "separate signed-in account.",
        docsUrl: "https://docs.tilion.dev/sessions/http-request",
        categories: ["browser-automation"],
        notes: [
            "Enterprise-gated: the route answers 403 " +
            "browser_request_not_enabled unless the key is allowed for it. " +
            "The Monid key needs that grant before this endpoint works.",
            "Response bytes bill as egress at the session's exit tier; " +
            "there is no per-request fee.",
            "A same-origin request blocked by the page's Content-Security- " +
            "Policy answers 502 fetch_failed; open the session with " +
            "bypassCSP to run outside it.",
        ],
    },
    request: { method: "POST", path: "/session/{session_id}/request" },
    input: {
        schema: { pathParams: zSessionPathParams, body: zSessionRequestBody },
    },
    timeouts: { requestMs: 65_000, runMs: 70_000 },
    resources: {
        uses: [{
            id: "tilion/browser-session",
            key: "$.pathParams.session_id",
        }],
    },
    usage: { model: { kind: UsageModelKind.FREE } },
});
