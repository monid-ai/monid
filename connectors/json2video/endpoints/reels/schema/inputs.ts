import { z } from "zod";

/**
 * `POST /v2/reels`, photo reels (json2video.com/docs/v2/reference/
 * api-endpoints/reels-create, read 2026-12-23).
 *
 * NOT MIRRORED:
 *   - `type: "motion"`: paid per reel at 1,200 credits, one at a time per
 *     account and ten a day, so on one shared account it would serve one
 *     caller at a time. It comes later as its own endpoint.
 *   - `until`, `dry_run`: the run always goes to the finished video.
 *   - `webhook`, `client_request_id`, `client_data`: the run polls, and the
 *     start sets `client_request_id` itself (the run id).
 *   - `brand`, `save_as_template`: they read or write the account's own
 *     Brand profile and templates, which every caller shares.
 */

const zColor = z.string().min(1).max(64);

export const zSubtitleSettings = z.strictObject({
    "font-family": z.string().min(1).max(100).optional(),
    "font-weight": z.number().int().min(100).max(900).optional(),
    "font-size": z.number().int().min(36).max(160).optional(),
    "all-caps": z.boolean().optional(),
    "max-words-per-line": z.number().int().min(1).max(8).optional(),
    "word-color": zColor.optional(),
    "line-color": zColor.optional(),
    "box-color": zColor.optional(),
    "outline-color": zColor.optional(),
    "outline-width": z.number().min(0).max(20).optional(),
    "shadow-color": zColor.optional(),
    "shadow-offset": z.number().min(0).max(20).optional(),
    "shadow-blur": z.number().min(0).max(60).optional(),
    position: z.enum([
        "top-center",
        "mid-top-center",
        "center-center",
        "mid-bottom-center",
        "bottom-center",
    ]).optional(),
}).describe(
    "How the subtitles look: font, size, colours (#RRGGBB, #RRGGBBAA or " +
        "rgba()), outline, shadow and position. Send only what you change.",
);

export const zReelsBody = z.strictObject({
    type: z.literal("photo")
        .describe(
            "photo: scenes with pictures that move (stock photos, " +
                "illustrations in one style, or your own photos).",
        )
        .optional(),
    idea: z.string().min(1).max(4000)
        .describe(
            "A topic or a brief, up to 4,000 characters; the script is " +
                "written for you. Send exactly one of idea or script.",
        )
        .optional(),
    script: z.union([
        z.string().min(1).max(4000),
        z.array(z.string().min(1)).min(1).max(40),
    ])
        .describe(
            "Your narration, said word for word. A string is split into " +
                "scenes at sentence ends and line breaks; an array is one " +
                "scene per item (up to 40). Up to 4,000 characters.",
        )
        .optional(),
    visual_direction: z.string().min(1).max(4000)
        .describe(
            "How the video looks: colours, characters, camera, pace, what " +
                "a given scene shows. Never narrated.",
        )
        .optional(),
    photos: z.array(z.string().regex(/^https:\/\/\S+$/)).max(20)
        .describe(
            "Your own pictures (public https URLs; JPEG, PNG or WebP), in " +
                "order, one per scene first. Up to 20.",
        )
        .optional(),
    language: z.string().min(2).max(10)
        .describe(
            "ISO code of the voice and subtitles; with idea, the script is " +
                "written in it. Defaults to the language of the idea or " +
                "script.",
        )
        .optional(),
    format: z.enum(["vertical", "horizontal", "square", "9:16", "16:9", "1:1"])
        .describe(
            "vertical (1080x1920, the default), horizontal (1920x1080) or " +
                "square (1080x1080).",
        )
        .optional(),
    length: z.number().int().min(15).max(90)
        .describe(
            "Target length in seconds when the script is written for you " +
                "(15-90, default 30). Ignored with script.",
        )
        .optional(),
    voice: z.string().min(1).max(100)
        .describe(
            "A voice id or name from json2video.com/ai-voices (ElevenLabs " +
                "or Azure). Default Mark.",
        )
        .optional(),
    pictures: z.enum(["auto", "stock", "illustrations", "photos"])
        .describe(
            "auto (picked by topic), stock (Pexels photos), illustrations " +
                "(one drawn style) or photos (only yours).",
        )
        .optional(),
    style: z.enum([
        "auto",
        "watercolour",
        "3d-cartoon",
        "ink-sketch",
        "flat-colour",
        "realistic",
    ])
        .describe("The illustrations' style for the whole video.")
        .optional(),
    music: z.string().min(1).max(2048)
        .describe(
            "auto (picked by mood), none, a track name from " +
                "GET /v2/reels/options, or the https URL of an audio file.",
        )
        .optional(),
    subtitles: z.enum([
        "classic",
        "classic-progressive",
        "classic-one-word",
        "boxed-line",
        "boxed-word",
        "none",
    ])
        .describe("How the words show as they are said. Default classic.")
        .optional(),
    subtitle_settings: zSubtitleSettings.optional(),
    hook: z.string().min(1).max(150)
        .describe(
            "The opening title, big on screen for 2 seconds, or none. " +
                "Defaults to the first line.",
        )
        .optional(),
    hook_color: zColor.describe("The opening title's letters.").optional(),
    hook_background: zColor.describe("The opening title's box.").optional(),
    emojis: z.enum(["none", "some", "all"])
        .describe("Animated emojis over the scenes. Default none.")
        .optional(),
});
