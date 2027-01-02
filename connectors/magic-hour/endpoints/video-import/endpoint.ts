import { defineEndpoint, UsageModelKind } from "@shared/core";
import { z } from "zod";

export default defineEndpoint({
    meta: {
        displayName: "Magic Hour Import uploaded video",
        summary: "Import uploaded video",
        description:
            "Create a video project from an uploaded video and poster image. Both paths come from the Magic Hour upload-URLs API. Importing does not generate media or consume credits.",
        docsUrl: "https://docs.magichour.ai/api-reference/overview",
        categories: ["video-generation"],
    },
    endpoint: "/v1/video-import",
    request: { method: "POST", path: "/v1/video-import" },
    input: {
        schema: {
            body: z.object({
                name: z.string().optional(),
                end_seconds: z.number().min(0.1),
                assets: z.object({
                    video_file_path: z.string().min(1),
                    image_file_path: z.string().min(1),
                }).strict(),
            }).strict(),
        },
    },
    usage: {
        model: { kind: UsageModelKind.FREE },
        consolidate: ({ data }) => ({ credits: {}, output: data.output }),
    },
});
