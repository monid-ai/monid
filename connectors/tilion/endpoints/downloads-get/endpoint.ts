import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zDownloadsGetPathParams } from "./schema/inputs.ts";

/**
 * Downloads: Get - `GET /v1/session/{session_id}/downloads/{name}`: stream
 * one finished file (up to 1 GB). Free per call; the bytes bill as egress
 * at the session's exit tier (datacenter rate whichever exit the session
 * uses).
 *
 * TRANSPORT NOTE: this route streams the raw file. Monid's engine
 * sniff-decodes a response as JSON when it parses and as a faithful raw
 * string otherwise, so a binary download arrives as an opaque string -
 * usable for text files, lossy for binary. A byte-exact binary download
 * is a host-transport concern (a later phase); documented here so the
 * limitation is visible.
 */
export default defineEndpoint({
    meta: {
        displayName: "Downloads: Get",
        summary:
            "Stream one finished file from the session browser's download folder.",
        description: "Download one finished file from the session's browser " +
            "by name (from Downloads: List), up to 1 GB. A still-writing " +
            ".crdownload file answers 409 in_progress. The bytes bill as " +
            "egress at the session's exit tier. Textual files come back as " +
            "text; binary files arrive base64-ish through the JSON " +
            "transport (see the transport note on this endpoint).",
        docsUrl: "https://docs.tilion.dev/sessions/files",
        categories: ["browser-automation"],
        notes: [
            "Reading the file bills its bytes as egress.",
            "409 in_progress for a .crdownload; 404 not_found; 400 bad_path " +
            "for a path escaping the folder.",
            "Binary files are not byte-exact through the JSON transport; " +
            "use a Playwright or CDP client for an exact binary download.",
        ],
    },
    request: { method: "GET", path: "/session/{session_id}/downloads/{name}" },
    input: { schema: { pathParams: zDownloadsGetPathParams } },
    resources: {
        uses: [{
            id: "tilion/browser-session",
            key: "$.pathParams.session_id",
        }],
    },
    usage: { model: { kind: UsageModelKind.FREE } },
});
