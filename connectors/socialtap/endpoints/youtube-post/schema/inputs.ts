import { z } from "zod";
import { zCommonShape } from "../../../schema/common.ts";

/** `GET /v1/youtube/post` query parameters. */
export const zYoutubePostQueryParams = z.object({
    url: z.string().max(2048).describe(
        "A YouTube video, short or live link (youtube.com/watch?v=<id>, " +
            "youtu.be/<id>, /shorts/, /live/, /embed/, /v/ or /e/<id>, an " +
            "attribution_link; m., music., gaming. or youtube-nocookie.com " +
            "hosts) or 11-character video ID; or a community post link " +
            "(/post/<id>, or a Posts tab's ?lb=<id>).",
    ),
    lang: z.string().describe(
        "Preferred language: a BCP-47 tag such as en or pt-BR " +
            "(case-insensitive; _ is read as -). The title and description " +
            "in this language, each one the uploader translated; otherwise " +
            "the video's own. One of YouTube's languages (en, es, pt, ja, " +
            "ko, zh-TW, …). language is set to it when the description comes " +
            "back translated, and is null otherwise.",
    ).optional(),
    ...zCommonShape,
}).strict();
