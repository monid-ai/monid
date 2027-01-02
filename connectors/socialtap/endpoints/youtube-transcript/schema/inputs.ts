import { z } from "zod";
import { zCommonShape } from "../../../schema/common.ts";

/** `GET /v1/youtube/transcript` query parameters. */
export const zYoutubeTranscriptQueryParams = z.object({
    url: z.string().max(2048).describe(
        "A YouTube video, short or live link (youtube.com/watch?v=<id>, " +
            "youtu.be/<id>, /shorts/<id>, /live/<id>, /embed/<id>, /v/<id>, " +
            "/e/<id>, an attribution_link; m., music., gaming. or " +
            "youtube-nocookie.com hosts) or an 11-character video ID.",
    ),
    lang: z.string().describe(
        "Preferred language: a BCP-47 tag such as en or pt-BR " +
            "(case-insensitive; _ is read as -). The caption track's " +
            "language: the creator's track in it, else the auto-generated " +
            "one (en matches en-US). One the video lacks returns " +
            "no_transcript listing those it has; nothing is translated. Omit " +
            "for the original audio's language where YouTube marks it, else " +
            "the uploader's default track; never a dub's.",
    ).optional(),
    transcribe_audio: z.enum(["true", "false"]).describe(
        "Speech-to-text for media without captions, at the speech-to-text " +
            "price. Omitted: media up to 3 minutes is transcribed; longer " +
            "media returns no_transcript, free, with details.reason " +
            "transcribe_audio and the price. true: longer media too, up to " +
            "the speech-to-text limit. false: captions only.",
    ).optional(),
    ...zCommonShape,
}).strict();
