import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zRecordingBody, zRecordingPathParams } from "./schema/inputs.ts";

/**
 * Recording Start / Stop / Status -
 * `POST /v1/session/{session_id}/recording/{action}` for start, stop,
 * pause and resume (status is a separate GET, read it there). Free; the
 * plan's recording minutes cap it. Returns the session's recording state.
 */
export default defineEndpoint({
    meta: {
        displayName: "Recording: Start / Stop / Pause / Resume",
        summary:
            "Control a session's screen recording: start, stop, pause or resume.",
        description: "Control the screen recording of a browser session by " +
            "action in the path: 'start' begins capture (or returns the " +
            "running recording; after a stop it opens a new rec_id; an " +
            "optional {minutes} lowers the cap), 'stop' finalizes it (the " +
            "body adds a stopped summary and a poll_url, download_url and " +
            "mp4_url), 'pause' stops storing frames and 'resume' stores " +
            "again. Each answers 200 with the recording state (state, " +
            "rec_id, paused, cap_minutes, used_s, remaining_s, replay_url). " +
            "Free; the plan's record_minutes cap the " +
            "footage. A recording is a JPEG frame timeline plus a replay " +
            "player, not a video (ask the download for mp4 once stopped).",
        docsUrl: "https://docs.tilion.dev/sessions/live-view",
        categories: ["browser-automation"],
        notes: [
            "download_url and mp4_url come back without a token: add the " +
            "token from replay_url to open them (?token=... on " +
            "download_url, &token=... on mp4_url).",
            "503 recording_unavailable where recording storage is off (not " +
            "on back.tilion.dev); 422 record_minutes_exceeds_plan on start.",
        ],
    },
    request: {
        method: "POST",
        path: "/session/{session_id}/recording/{action}",
    },
    input: {
        schema: { pathParams: zRecordingPathParams, body: zRecordingBody },
    },
    resources: {
        uses: [{
            id: "tilion/browser-session",
            key: "$.pathParams.session_id",
        }],
    },
    usage: { model: { kind: UsageModelKind.FREE } },
});
