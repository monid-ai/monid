import { z } from "zod";

/**
 * `POST /api/v2/download` body — the faithful vendor mirror (D25), from
 * https://vidkraken.com/openapi.yaml (`SubmitDownloadRequest`), read
 * 2026-12-08. `webhookUrl` deliberately absent: the run polls, and a
 * caller-side webhook would leak the job outside the run.
 */
export const zDownloadBody = z.object({
    url: z
        .string()
        .min(1)
        .describe(
            "YouTube video URL: youtube.com/watch?v=ID, youtu.be/ID or " +
                "youtube.com/live/ID (an ended stream).",
        ),
    format: z
        .enum(["1080", "720", "480", "360", "audio", "audio-aac", "audio-mp3"])
        .describe(
            "Target format. 1080/720/480/360 = MP4 at that vertical " +
                "resolution (the closest available lower quality is " +
                "delivered when the video lacks it, reported as " +
                "actualFormat). audio = the best original audio stream " +
                "(M4A or WebM, not re-encoded); audio-aac = AAC M4A; " +
                "audio-mp3 = MP3 at 320 kbps. Default audio.",
        )
        .optional(),
    startTime: z
        .number()
        .int()
        .min(0)
        .describe(
            "Clip start in seconds (inclusive), within [0, duration). Omit " +
                "to start at the beginning.",
        )
        .optional(),
    endTime: z
        .number()
        .int()
        .min(1)
        .describe(
            "Clip end in seconds (exclusive), within (0, duration] and " +
                "greater than startTime. Omit to go to the end.",
        )
        .optional(),
    language: z
        .string()
        .regex(/^[a-zA-Z]{2,3}(-[a-zA-Z0-9]{2,8})*$/)
        .describe(
            "Preferred audio track as a BCP-47 tag (en, en-US, th) — " +
                "selects a dubbed track where the video has one. Falls back " +
                "to a track whose tag starts with this value, then to the " +
                "original audio. Omit for the original audio.",
        )
        .optional(),
}).strict();
