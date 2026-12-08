import { z } from "zod";
import { zCommonShape } from "../../../schema/common.ts";

/** `GET /v1/tiktok/transcript` query parameters. */
export const zTiktokTranscriptQueryParams = z.object({
    url: z.string().max(2048).describe(
        "A TikTok video or photo post link (tiktok.com/@user/video/<id>, " +
            "/@user/photo/<id>, m.tiktok.com/v/<id>.html, an embed or player " +
            "link, vm.tiktok.com/<code>, vt.tiktok.com/<code>, " +
            "tiktok.com/t/<code>) or a numeric post ID.",
    ),
    lang: z.string().describe(
        "Preferred language: a BCP-47 tag such as en or pt-BR " +
            "(case-insensitive; _ is read as -). Picks the caption track in " +
            "this language, or TikTok's translation into it. Without one: " +
            "the video's original language, then any track. TikTok's own " +
            "codes (eng-US) work too.",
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
