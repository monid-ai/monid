import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import {
    bindModel,
    imageSource,
    line,
    mediaReceipt,
    mediaUrl,
    prompt,
} from "./common.ts";

export function image(
    model: "qwen-image-3.0" | "qwen-image-3.0-pro" | "qwen-image-2.1-turbo",
    name: string,
    standard: number,
    large?: number,
) {
    const turbo = model === "qwen-image-2.1-turbo";
    const references = turbo ? 10 : 3;
    const body = z.strictObject({
        prompt,
        image: z.union([
            imageSource,
            z.array(imageSource).min(1).max(references),
        ])
            .optional(),
        size: z.string().regex(/^(auto|[0-9]{2,5}[x*][0-9]{2,5})$/).default(
            "1024x1024",
        ),
        response_format: z.enum(["url", "b64_json"]).optional(),
        enable_thinking: z.boolean().optional(),
        prompt_extend_mode: z.enum(["direct", "agent"]).optional(),
        n: z.int().min(1).max(6).default(1),
        watermark: z.boolean().optional(),
        seed: z.int().min(0).max(2147483647).optional(),
        prompt_extend: z.boolean().optional(),
        ...(turbo ? {} : { negative_prompt: z.string().optional() }),
    });
    const result = (amount: number, label: string) =>
        line(Unit.RESULT, amount, label);
    return defineEndpoint({
        meta: {
            displayName: name,
            summary: "Generate or edit up to six images using " + name + ".",
            description: "Generate images from a prompt or supply up to " +
                references +
                " HTTPS reference images in image for editing. Returns one expiring URL per image. Auto size reserves the larger tier.",
            categories: ["image-generation"],
            docsUrl: "https://qufas.ai/docs/bailian",
        },
        endpoint: "/v1/image/" + model,
        request: { method: "POST", path: "/v1/images/generations" },
        input: { schema: { body }, toRequest: bindModel(model, false) },
        output: {
            schema: z.looseObject({
                ...mediaReceipt,
                data: z.array(
                    z.union([
                        z.looseObject({ url: mediaUrl }),
                        z.looseObject({ b64_json: z.string().min(1) }),
                    ]),
                ).min(1),
            }),
        },
        usage: {
            model: turbo ? result(standard, "Generated images") : {
                kind: UsageModelKind.COMPOSITE,
                components: {
                    output: result(standard, "1K output images"),
                    ...(large === undefined ? {} : {
                        input: result(0.00225, "Reference images"),
                        large: result(large, "2K output images"),
                    }),
                },
            },
            estimate: ({ data }) => {
                const { image, n, size } = data.input.body;
                const counts: Record<string, number> = {};
                if (
                    data.usage.model.kind === "COMPOSITE" &&
                    "large" in data.usage.model.components
                ) {
                    counts.input = Array.isArray(image)
                        ? image.length
                        : image
                        ? 1
                        : 0;
                    // Qwen Image 3.0 tiers use pixel area. Unknown output sizes
                    // reserve the higher tier, then settle on the delivered type.
                    const [w, h] = size.split(/[x*]/).map(Number);
                    const area = w * h;
                    const small = area >= 512 ** 2 && area <= 2250000 &&
                        w <= 8 * h && h <= 8 * w;
                    counts[small ? "output" : "large"] = n;
                } else counts.RESULT = n;
                return { counts };
            },
            evidence: ({ data, utils }) => {
                const counts: Record<string, number> = {};
                const count = utils.json.len(data.output, "$.data");
                const format = data.input.body.response_format ?? "url";
                const images = utils.json.get(data.output, "$.data");
                if (
                    !Array.isArray(images) ||
                    images.some((item) =>
                        typeof utils.json.optionalGet(item, "$." + format) !==
                            "string"
                    )
                ) {
                    throw new Error(
                        "Qufas did not deliver the requested image format",
                    );
                }
                if (count < 1 || count > 6) {
                    throw new Error("Invalid Qufas image count");
                }
                if (
                    data.usage.model.kind === "COMPOSITE" &&
                    "large" in data.usage.model.components
                ) {
                    counts.input = utils.json.num(
                        data.output,
                        "$.usage.input_image_count",
                    );
                    const tier = utils.json.get(
                        data.output,
                        "$.usage.output_image_type",
                    );
                    if (
                        (tier !== "qima_output_1k" &&
                            tier !== "qima_output_2k") ||
                        utils.json.num(
                                data.output,
                                "$.usage.output_image_count",
                            ) !== count ||
                        !Number.isSafeInteger(counts.input) || counts.input < 0
                    ) throw new Error("Invalid image receipt");
                    counts[tier === "qima_output_1k" ? "output" : "large"] =
                        count;
                } else {
                    if (
                        utils.json.num(data.output, "$.usage.image_count") !==
                            count
                    ) throw new Error("Invalid Turbo receipt");
                    counts.RESULT = count;
                }
                return { counts };
            },
        },
    });
}
