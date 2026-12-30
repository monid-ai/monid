import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zFilesFetchBody } from "./schema/inputs.ts";
import { zSessionPathParams } from "../../schema/common.ts";

/**
 * Files: Fetch through page - `POST /v1/session/{session_id}/files/fetch`:
 * download a file through the session's browser (its cookies and TLS) and
 * return its bytes as base64. Free per call; the bytes bill as egress at
 * the session's exit tier. 32 MiB cap.
 */
export default defineEndpoint({
    meta: {
        displayName: "Files: Fetch through page",
        summary:
            "Download a file through the session's browser (its cookies and TLS) and return its bytes.",
        description: "Download a file through the session's own Chrome: the " +
            "request is made by the page itself, with the session's cookies " +
            "and TLS identity, so files behind a login work. Returns " +
            "filename (from the final URL's last segment), content_type, " +
            "size, final_url and content_base64 (the file). Up to 32 MiB " +
            "(lower it with max_bytes). The bytes bill as egress at the " +
            "session's exit tier.",
        docsUrl: "https://docs.tilion.dev/sessions/driving",
        categories: ["browser-automation"],
        notes: [
            "413 too_large over max_bytes or the 32 MiB cap; the origin's " +
            "own 4xx is passed through (e.g. http_404); 409 " +
            "unsupported_subresource_challenge when a challenge stands in " +
            "front of the file.",
        ],
    },
    request: { method: "POST", path: "/session/{session_id}/files/fetch" },
    input: {
        schema: { pathParams: zSessionPathParams, body: zFilesFetchBody },
    },
    timeouts: { requestMs: 60_000, runMs: 65_000 },
    resources: {
        uses: [{
            id: "tilion/browser-session",
            key: "$.pathParams.session_id",
        }],
    },
    usage: { model: { kind: UsageModelKind.FREE } },
});
