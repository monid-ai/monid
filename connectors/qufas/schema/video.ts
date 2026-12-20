import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import {
    audioSource,
    bindModel,
    imageSource,
    line,
    mediaReceipt,
    mediaUrl,
    prompt,
    sourceUrl,
} from "./common.ts";

type Video =
    | "wan3.0-video"
    | "wan3.0-video-prime"
    | "happywan"
    | "happywan-prime";
const standard = [0.0225, 0.045, 0.09] as const;
const prices = {
    "wan3.0-video": standard,
    "wan3.0-video-prime": [0.0306, 0.063, 0.126],
    happywan: [0.0425, 0.085, 0.17],
    "happywan-prime": [0.0646, 0.133, 0.266, 0.4845, 0.5605],
} as const;

function rates(model: Video) {
    const result: Record<string, ReturnType<typeof line>> = {};
    const tiers = ["480p", "720p", "1080p", "4k", "4k_hdr"];
    prices[model].forEach((out, i) => {
        const input = model === "happywan-prime"
            ? [0.03876, 0.0798, 0.1596, 0.2945, 0.2945][i]
            : out;
        const tier = tiers[i];
        for (const dir of ["input", "output"]) {
            result[dir + "_" + tier] = line(
                Unit.SECOND,
                dir === "input" ? input : out,
                tier + " " + dir + " seconds",
            );
            if (model === "wan3.0-video-prime") {
                result["standard_" + dir + "_" + tier] = line(
                    Unit.SECOND,
                    standard[i],
                    "Standard " + tier + " " + dir + " seconds",
                );
            }
        }
    });
    return result;
}

export function video(model: Video, name: string) {
    const happy = model.startsWith("happywan"),
        four = model === "happywan-prime";
    const max = happy ? 45 : 30;
    const body = z.strictObject({
        prompt,
        resolution: z.enum([
            "480P",
            "720P",
            "1080P",
            "480p",
            "720p",
            "1080p",
            ...(four ? ["4K", "4k"] as const : []),
        ]).default("720P"),
        ratio: z.enum([
            "adaptive",
            "21:9",
            "16:9",
            "4:3",
            "3:4",
            "1:1",
            "9:16",
            ...(four ? ["UHD", "DCI"] : []),
        ])
            .optional(),
        duration: z.union([z.literal(-1), z.int().min(2).max(max)]).default(5),
        media: z.array(z.union([
            z.strictObject({
                type: z.enum(["first_frame", "last_frame", "reference_image"]),
                url: imageSource,
            }),
            z.strictObject({
                type: z.literal("reference_audio"),
                url: audioSource,
            }),
            z.strictObject({
                type: z.enum([
                    "reference_video",
                    ...(happy ? [] : ["file", "link"]),
                ]),
                url: sourceUrl,
            }),
        ])).max(happy ? 70 : 21).optional(),
        audio: z.boolean().optional(),
        watermark: z.boolean().optional(),
        ...(happy
            ? {
                reference_task_type: z.enum([
                    "auto",
                    "reference",
                    "edit",
                    "extend",
                ]).default("auto"),
                return_last_frame: z.boolean().optional(),
                output_format: z.enum(["mp4", "mov"]).optional(),
            }
            : {
                seed: z.int().min(-1).max(2147483647).optional(),
                prompt_extend: z.boolean().optional(),
            }),
        ...(four
            ? { dynamic_range: z.enum(["sdr", "hdr"]).optional() }
            : happy
            ? { dynamic_range: z.literal("sdr").optional() }
            : {}),
    });
    return defineEndpoint({
        meta: {
            displayName: name,
            summary: "Generate up to " + max + " seconds of video with " +
                name + ".",
            description:
                "Animate a prompt, frames or public reference media. Monid polls the same Qufas job and returns video_url, the served model and usage. Set duration to -1 for automatic length." +
                (four ? " Select 4K for HDR." : ""),
            categories: ["video-generation"],
            docsUrl: "https://qufas.ai/docs/bailian",
            notes: [
                "Keep first and last frames separate from other references. Automatic duration reserves the maximum. Submitted jobs may still incur charges if abandoned.",
                ...(happy
                    ? ["Editing requires a reference video, adaptive ratio and duration -1. Extension accepts only video references and adaptive ratio."]
                    : ["Input and output video share a 30-second limit."]),
            ],
        },
        endpoint: "/v1/video/" + model,
        request: { method: "POST", path: "/v1/videos" },
        input: { schema: { body }, toRequest: bindModel(model, false) },
        output: {
            schema: z.looseObject({
                ...mediaReceipt,
                video_url: mediaUrl,
                served_model: z.string().min(1),
            }),
        },
        usage: {
            model: { kind: UsageModelKind.COMPOSITE, components: rates(model) },
            estimate: ({ data }) => {
                const b: typeof data.input.body & {
                    dynamic_range?: "sdr" | "hdr";
                } = data.input.body;
                // Only HappyWan accepts this field and the schema materializes its default.
                const happy = "reference_task_type" in b;
                const hdr = b.dynamic_range === "hdr" &&
                    b.resolution.toUpperCase() === "4K";
                const tier = b.resolution.toLowerCase() + (hdr ? "_hdr" : "");
                const max = happy ? 45 : 30;
                const output = b.duration === -1 ? max : b.duration;
                const input = b.media?.some((m) => m.type === "reference_video")
                    ? (happy ? 45 : Math.min(15, max - output))
                    : 0;
                return {
                    counts: {
                        ["input_" + tier]: input,
                        ["output_" + tier]: output,
                    },
                };
            },
            evidence: ({ data, utils }) => {
                const input = utils.json.num(
                    data.output,
                    "$.usage.input_video_duration",
                );
                const output = utils.json.num(
                    data.output,
                    "$.usage.output_video_duration",
                );
                const sr = utils.json.num(data.output, "$.usage.SR");
                const hdr = utils.json.optionalGet(
                    data.output,
                    "$.usage.dynamic_range",
                ) === "hdr";
                if (
                    sr === 2160 &&
                    utils.json.optionalGet(
                            data.output,
                            "$.usage.dynamic_range",
                        ) !== "sdr" &&
                    !hdr
                ) throw new Error("Missing 4K dynamic range");
                if (sr !== 2160 && hdr) {
                    throw new Error("Unexpected HDR receipt");
                }
                const tier = sr === 2160 ? (hdr ? "4k_hdr" : "4k") : sr + "p";
                const served = utils.json.get(data.output, "$.served_model");
                const requested = utils.json.get(data.output, "$.model");
                const fallback = served === "wan3.0-video" &&
                    requested === "wan3.0-video-prime";
                if (
                    input < 0 || output <= 0 ||
                    (!fallback && requested !== served)
                ) throw new Error("Invalid Qufas video usage");
                const prefix = fallback ? "standard_" : "";
                return {
                    counts: {
                        [prefix + "input_" + tier]: input,
                        [prefix + "output_" + tier]: output,
                    },
                };
            },
        },
    });
}
