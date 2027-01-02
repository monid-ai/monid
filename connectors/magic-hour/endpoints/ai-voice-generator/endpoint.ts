// Input schema transcribed from Magic Hour public OpenAPI (2026-10-09).
import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";

export default defineEndpoint({
    meta: {
        displayName: "Magic Hour AI Voice Generator",
        summary: "AI Voice Generator",
        description:
            "Generate speech from text. Each character costs 0.1 credits. The cost is rounded up to the nearest whole number. Monid waits for the project to finish. Download URLs expire; save the result promptly.",
        docsUrl: "https://docs.magichour.ai/api-reference",
        categories: ["speech"],
    },
    endpoint: "/v1/ai-voice-generator",
    request: { method: "POST", path: "/v1/ai-voice-generator" },
    input: {
        schema: {
            body: z
                .object({
                    name: z
                        .string()
                        .describe(
                            "Give your audio a custom name for easy identification.",
                        )
                        .optional(),
                    style: z
                        .object({
                            prompt: z
                                .string()
                                .min(1)
                                .max(10_000)
                                .describe(
                                    "Text used to generate speech. The character limit is 10,000 characters.",
                                ),
                            voice_name: z.string().min(1).describe(
                                "Use the voice ID returned by the Magic Hour List voices endpoint.",
                            ),
                            language: z.string().min(1).optional().describe(
                                "Canonical lowercase language name, or auto for language detection.",
                            ),
                            speed: z.number().min(0.75).max(1.3).optional(),
                        })
                        .strict()
                        .describe("The content used to generate speech."),
                })
                .strict(),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.CREDIT,
            consumes: { credit: "default", amount: 1 },
        },
        estimate: ({ data }) => ({
            counts: {
                CREDIT: Math.ceil(data.input.body.style.prompt.length * 0.1),
            },
        }),
        evidence: ({ data, utils }) => ({
            counts: {
                CREDIT: utils.json.optionalGet(data.output, "$.status") ===
                        "complete"
                    ? (utils.json.optionalNum(
                        data.output,
                        "$.credits_charged",
                    ) ?? 0)
                    : 0,
            },
        }),
    },
});
