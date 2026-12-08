import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zDownloadBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Vid Kraken YouTube Download",
        summary:
            "Download a YouTube video, audio track or trimmed clip; returns a direct file URL, billed $0.002 per MB delivered.",
        description: "Download one YouTube video and get a direct CDN link " +
            "to the file (downloadUrl), with title, duration, fileSize and " +
            "the format actually delivered (actualFormat). Video as MP4 at " +
            "1080p, 720p, 480p or 360p; audio as the original stream " +
            "(audio, fastest), AAC (audio-aac) or 320 kbps MP3 (audio-mp3). " +
            "startTime/endTime trim a clip so only that part is delivered " +
            "and billed; language picks a dubbed audio track. Billed per MB " +
            "of the delivered file (20 MB minimum); failures are free. Will " +
            "not download private, members-only, age-restricted, DRM or " +
            "still-live videos — those fail with an errorCode at no cost. " +
            "YouTube only.",
        docsUrl: "https://vidkraken.com/docs",
        notes: [
            "endTime must be greater than startTime and within the video's " +
            "duration; a bad range is rejected upstream with 400 (free).",
            "A FAILED download returns errorCode (AGE_RESTRICTED, " +
            "PRIVATE_VIDEO, MEMBERS_ONLY, GEO_RESTRICTED, " +
            "LIVE_STREAM_IN_PROGRESS, FORMAT_UNAVAILABLE, ...). Except " +
            "NETWORK_ERROR, these are final for the video — do not retry.",
        ],
    },
    request: { method: "POST", path: "/download" },
    input: {
        schema: {
            body: zDownloadBody.extend({
                format: zDownloadBody.shape.format.unwrap().default("audio"),
            }),
        },
    },
    usage: {
        /** $2/GB = $0.002 per MB delivered. The count is MB (the vendor's
         *  `billedBandwidthMb`); CREDIT is the closest unit the closed
         *  `Unit` vocabulary has — there is no MEGABYTE — and the label
         *  says what it counts. */
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.CREDIT,
            label: "MB delivered",
            description: "megabytes of the delivered file, rounded up, " +
                "20 MB minimum per download",
            consumes: { credit: "default", amount: 0.002 },
        },
        /** The hold: the file size is unknown until the job finishes, so
         *  hold Vid Kraken's 30-day average size for the requested format
         *  (MB). A clip is held at the full-video average — settle trues it
         *  down. audio-aac is the same stream size as audio; audio-mp3 at
         *  320 kbps is about twice the ~150 kbps original stream. */
        estimate: ({ data }) => {
            const mb = {
                "1080": 310,
                "720": 100,
                "480": 90,
                "360": 50,
                "audio": 30,
                "audio-aac": 30,
                "audio-mp3": 60,
            }[data.input.body.format];
            return { counts: { CREDIT: mb } };
        },
        /** The settle: `billedBandwidthMb` on the COMPLETED job — whole
         *  MB, 20 MB minimum already applied. `null` (size unknown) bills
         *  zero, said in the log. */
        evidence: ({ data, utils, logger }) => {
            const mb = utils.json.optionalGet(
                data.output,
                "$.billedBandwidthMb",
            );
            if (typeof mb !== "number" || !(mb > 0)) {
                logger.warn(
                    "vidkraken job settled without billedBandwidthMb — zero-billing",
                );
                return { counts: {} };
            }
            return { counts: { CREDIT: Math.ceil(mb) } };
        },
    },
});
