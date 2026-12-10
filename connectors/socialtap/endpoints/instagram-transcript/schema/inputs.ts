import { z } from "zod";
import { zCommonShape } from "../../../schema/common.ts";

/** `GET /v1/instagram/transcript` query parameters. */
export const zInstagramTranscriptQueryParams = z.object({
    url: z.string().max(2048).describe(
        "An Instagram reel or video post link (instagram.com/reel/<code>/, " +
            "/reels/<code>/, /p/<code>/, /tv/<code>/, /<username>/p/<code>/, " +
            "/share/…, m.instagram.com, instagr.am) or its shortcode. In a " +
            "carousel, ?img_index=N picks the item, else the first video.",
    ),
    transcribe_audio: z.enum(["true", "false"]).describe(
        "Speech-to-text for media without captions, at the speech-to-text " +
            "price. Omitted: media up to 3 minutes is transcribed; longer " +
            "media returns no_transcript, free, with details.reason " +
            "transcribe_audio and the price. true: longer media too, up to " +
            "the speech-to-text limit. false: captions only. Instagram shows " +
            "no captions logged out, so false returns no_transcript.",
    ).optional(),
    ...zCommonShape,
}).strict();
