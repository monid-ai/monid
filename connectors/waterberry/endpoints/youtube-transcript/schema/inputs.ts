import { z } from "zod";

const zBase = z.strictObject({
    video_id: z.string().min(1).describe(
        "11-character YouTube video ID (e.g. 'dQw4w9WgXcQ'). Supply video_id or url.",
    ).optional(),
    url: z.string().min(1).describe(
        "YouTube watch or youtu.be URL. Supply video_id or url.",
    ).optional(),
});

export const zYouTubeTranscriptBody = z.union([
    zBase.required({ video_id: true }),
    zBase.required({ url: true }),
]);
