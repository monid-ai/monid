import { z } from "zod";

/** `/v1/scrape` options of the `tiktok/transcript` site tool. */
export const zTiktokTranscriptBody = z.object({
    video: z.string().min(1).describe(
        "Video link or id.",
    ),
    language: z.string().min(2).describe(
        "Language code, like en or eng-US. Leave it out for the language spoken in the video.",
    ).optional(),
}).strict();
