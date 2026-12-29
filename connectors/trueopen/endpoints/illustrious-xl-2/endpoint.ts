import { defineEndpoint, UsageModelKind } from "@shared/core";
import { illustrationBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Illustrious-XL 2.0 (TrueOpen)",
        summary:
            "Generate one anime-style illustration or storyboard frame from text.",
        description:
            "Create a character portrait, concept sketch or storyboard frame from a prompt. Use 576 × 1024 for vertical artwork or 1024 × 576 for landscape. Returns one inline base64 image in data[0].b64_json. Decode and save it in the calling application. No hosted URL, image editing or video generation.",
        docsUrl: "https://platform.trueopen.ai/guides",
        categories: ["image-generation"],
    },
    endpoint: "/v1/images/illustrious-xl-2",
    request: { method: "POST", path: "/v1/images/generations" },
    input: {
        schema: {
            body: illustrationBody.extend({
                width: illustrationBody.shape.width.unwrap().default(1024),
                height: illustrationBody.shape.height.unwrap().default(1024),
                steps: illustrationBody.shape.steps.unwrap().default(20),
            }),
        },
        toRequest: ({ data, utils }) => ({
            ...data.input,
            body: utils.json.merge(data.input.body ?? {}, {
                model: "onomaai/illustrious-xl-2.0",
                n: 1,
                response_format: "b64_json",
            }),
        }),
    },
    lifecycle: {
        start: async ({ utils }) => {
            const res = await utils.request();
            if (res.status >= 200 && res.status < 300) {
                const images = utils.json.optionalGet(res.body, "$.data");
                const encoded = utils.json.optionalGet(
                    res.body,
                    "$.data[0].b64_json",
                );
                if (
                    !Array.isArray(images) || images.length !== 1 ||
                    typeof encoded !== "string" ||
                    encoded.length % 4 !== 0 ||
                    !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)
                ) {
                    return {
                        kind: "COMPLETED",
                        httpStatus: 502,
                        providerHttpStatus: res.status,
                        output: {
                            error: {
                                message: "Expected one inline TrueOpen image.",
                            },
                        },
                    };
                }
            }
            return {
                kind: "COMPLETED",
                httpStatus: res.status,
                output: res.body,
            };
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "images",
            consumes: { credit: "default", amount: 0.0025 },
        },
    },
});
