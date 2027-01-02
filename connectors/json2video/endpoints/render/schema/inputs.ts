import { z } from "zod";
import { zJson } from "@shared/core";

/**
 * `POST /v2/movies` (json2video.com/docs/v2/reference/api-endpoints/
 * movies-create and /reference/json-syntax/movie, read 2026-12-23): the
 * movie JSON. Top-level properties are mirrored one by one; scenes and
 * elements are open objects, because the element catalogue (text, image,
 * video, audio, voice, subtitles, html, component, audiogram) is large and
 * JSON2Video validates it on submit (a bad element is a 400, not charged).
 *
 * NOT MIRRORED:
 *   - `template`: a template id belongs to the account, which every Monid
 *     caller shares.
 *   - `exports`: delivery destinations (webhook, FTP, SFTP, email, S3),
 *     including ones saved in the account. The run polls and returns the
 *     MP4 link.
 */

const zElement = z.object({
    type: z.string().min(1).describe(
        "text, image, video, audio, voice, subtitles, html, component or " +
            "audiogram.",
    ),
}).catchall(zJson).describe(
    "One element. Its properties are in json2video.com/docs/v2/reference/" +
        "json-syntax/element.",
);

export const zScene = z.object({
    duration: z.number()
        .describe(
            "Scene length in seconds; -1 (the default) sizes it to its " +
                "elements.",
        )
        .optional(),
    elements: z.array(zElement).optional(),
    "background-color": z.string().optional(),
    transition: z.record(z.string(), zJson).optional(),
    iterate: z.string().optional(),
}).catchall(zJson).describe(
    "One scene: its elements play in it. Other scene properties are in " +
        "json2video.com/docs/v2/reference/json-syntax/scene.",
);

export const zRenderBody = z.strictObject({
    comment: z.string().max(1000).optional(),
    resolution: z.enum([
        "sd",
        "hd",
        "full-hd",
        "squared",
        "instagram-story",
        "instagram-feed",
        "twitter-landscape",
        "twitter-portrait",
        "custom",
    ])
        .describe(
            "A preset size (full-hd is 1920x1080, instagram-story " +
                "1080x1920), or custom (the default) with width and " +
                "height, which default to 640x360.",
        )
        .optional(),
    width: z.number().int().min(50).max(3840)
        .describe("Width in pixels, with resolution custom.")
        .optional(),
    height: z.number().int().min(50).max(3840)
        .describe("Height in pixels, with resolution custom.")
        .optional(),
    quality: z.enum(["low", "medium", "high"]).optional(),
    fps: z.number().int().min(1).max(60)
        .describe("Accepted, but every movie renders at 25 fps today.")
        .optional(),
    cache: z.boolean().optional(),
    "audio-track": z.boolean()
        .describe("Also return the soundtrack as an MP3 (audio_url).")
        .optional(),
    thumbnail: z.number()
        .describe(
            "Timecode in seconds of the thumbnail frame; negative counts " +
                "from the end. Default 2.",
        )
        .optional(),
    preload: z.array(z.record(z.string(), zJson))
        .describe(
            "Assets fetched or generated before the render, referenced as " +
                "{{id_url}}.",
        )
        .optional(),
    variables: z.record(z.string(), zJson)
        .describe("Values for {{name}} placeholders in the movie.")
        .optional(),
    "client-data": z.record(z.string(), zJson)
        .describe("Returned as it is with the finished movie.")
        .optional(),
    id: z.string().max(100).optional(),
    elements: z.array(zElement)
        .describe(
            "Movie-level elements, over every scene (music, a logo, " +
                "subtitles).",
        )
        .optional(),
    scenes: z.array(zScene)
        .describe(
            "The scenes, in order. Without scenes, the movie-level " +
                "elements render as one scene.",
        )
        .optional(),
});
