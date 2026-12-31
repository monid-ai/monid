import { z } from "zod";
import { zAssetUrl } from "../../../schema/common.ts";

/**
 * `POST /v3/models/decisions`. The route is not in HeyGen's OpenAPI; the
 * mirror follows the field table and limits of
 * https://developers.heygen.com/docs/models/heygen-decision (read
 * 2026-12-01).
 *
 * The count limits (`minProperties` / `maxProperties`) ride `.meta()`
 * because zod's record has no size bound of its own; they compile to the
 * JSON Schema keywords the engine enforces.
 */

export const DECISION_MODELS = [
    "heygen-decision-1-turbo",
    "heygen-decision-1",
] as const;

/** A value HeyGen serializes as text: a string, an object or an array. */
const zRich = z.union([
    z.string(),
    z.record(z.string(), z.unknown()),
    z.array(z.unknown()),
]);

/** A score level: the same, never empty. */
const zRichNonEmpty = z.union([
    z.string().min(1),
    z.record(z.string(), z.unknown()).meta({ minProperties: 1 }),
    z.array(z.unknown()).min(1),
]);

const zInstructions = zRich.nullable().describe(
    "The question to answer or the rule to apply: text, an object or an " +
        "array. Omitted or blank: the question name is used, underscores " +
        "read as spaces.",
);

const zNoulQuestion = z.strictObject({
    type: z.literal("noul"),
    instructions: zInstructions.optional(),
    criteria: z.strictObject({
        true: zRich.nullable().optional(),
        false: zRich.nullable().optional(),
    })
        .describe(
            "Optional meaning of true and of false (text, object, array " +
                "or null).",
        )
        .optional(),
}).describe(
    "Yes/no question or statement. Answers `noul`, the probability of true.",
);

const zChoiceQuestion = z.strictObject({
    type: z.literal("choice"),
    instructions: zInstructions.optional(),
    criteria: z.record(z.string().min(1), zRich.nullable())
        .meta({ minProperties: 1, maxProperties: 255 })
        .describe(
            "1-255 options: option name -> when to pick it (text, object, " +
                "array, or null for the name alone). One option is a fixed " +
                "answer, free.",
        ),
}).describe(
    "Pick one option. Answers `choice`, a probability per option and " +
        "`confidence`.",
);

const zScoreQuestion = z.strictObject({
    type: z.literal("score"),
    instructions: zInstructions.optional(),
    criteria: z.array(zRichNonEmpty).min(1).max(10).describe(
        "1-10 ordered level descriptions, lowest first (indexed from 0). " +
            "One level is a fixed answer, free.",
    ),
}).describe(
    "Rate on ordered levels. Answers `score` (the probability-weighted " +
        "level index), a probability per level, a `legend` and `confidence`.",
);

const zMediaName = z.string().min(1).max(1024);

export const zDecisionBody = z.strictObject({
    state: zRich.describe(
        "The material to judge: text, or a JSON object or array " +
            "(serialized as text). Name its parts, e.g. " +
            '{"message": "...", "policy": "..."}. URLs here are read as ' +
            "text; media goes in assets.",
    ),
    model: z.enum(DECISION_MODELS)
        .describe(
            'Model: "heygen-decision-1-turbo" (the default; the lower ' +
                'rate) or "heygen-decision-1" (the tier HeyGen labels ' +
                "Quality). Same limits and output shape for both.",
        )
        .optional(),
    assets: z.strictObject({
        images: z.record(zMediaName, zAssetUrl)
            .meta({ maxProperties: 100 })
            .describe(
                "Up to 100 images, keyed by names of 1-1,024 characters: " +
                    '{ "type": "url", "url": "https://..." }, a public ' +
                    "HTTPS link serving the file itself (no redirect, an " +
                    "image/* Content-Type, at most 32 MiB).",
            )
            .optional(),
        videos: z.record(zMediaName, zAssetUrl.meta({ maxDurationSeconds: 60 }))
            .meta({ maxProperties: 10 })
            .describe(
                "Up to 10 videos, keyed by names of 1-1,024 characters: " +
                    '{ "type": "url", "url": "https://..." }, a public ' +
                    "HTTPS link serving the file itself (no redirect, a " +
                    "video/* Content-Type, at most 50 MiB and 60 s).",
            )
            .optional(),
        audios: z.record(
            zMediaName,
            zAssetUrl.meta({ maxDurationSeconds: 1800 }),
        )
            .meta({ maxProperties: 10 })
            .describe(
                "Up to 10 audio clips, keyed by names of 1-1,024 " +
                    'characters: { "type": "url", "url": "https://..." }, ' +
                    "a public HTTPS link serving the file itself (no " +
                    "redirect, an audio/* Content-Type, at most 32 MiB " +
                    "and 30 minutes).",
            )
            .optional(),
    })
        .nullable()
        .describe(
            "Optional media shared by every question. The names are not " +
                "shown to the model; say in state what each item is, in " +
                "order.",
        )
        .optional(),
    questions: z.record(
        z.string().max(256).regex(
            /^(?!\s)[^:\r\n]*[^\s:\r\n]$/,
            "question names must be non-empty, without a colon or " +
                "newline, and without leading or trailing whitespace",
        ),
        z.discriminatedUnion("type", [
            zNoulQuestion,
            zChoiceQuestion,
            zScoreQuestion,
        ]),
    )
        .meta({ minProperties: 1, maxProperties: 400 })
        .describe(
            "1-400 questions keyed by names of 1-256 characters; each " +
                "answer comes back under the same name. Every question " +
                "reads the state and media again, so each one adds to the " +
                "cost.",
        ),
});
