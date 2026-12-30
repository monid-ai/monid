import { z } from "zod";

/**
 * `POST /v2/ai/typesafe/v1/systemone` request body: the `systemone`
 * schema from the Telnyx OpenAPI spec (read 2026-12-30), optionality only
 * (D25). The count limits (`minProperties` / `maxProperties`) ride
 * `.meta()` because zod's record has no size bound of its own; they
 * compile to the JSON Schema keywords the engine enforces.
 */

export const DECISION_MODELS = [
    "telnyx/decision-flash",
    "telnyx/decision-pro",
] as const;

/** Text, an object or an array; the service reads all three as text. */
const zContent = z.union([
    z.string(),
    z.record(z.string(), z.unknown()),
    z.array(z.unknown()),
]);

const zInstructions = zContent.describe(
    "The question to answer or the rule to apply. Text on either model; " +
        "`telnyx/decision-pro` also takes an object or an array.",
);

const zNoulQuestion = z.strictObject({
    type: z.literal("noul"),
    instructions: zInstructions,
    criteria: z.strictObject({
        true: z.string().optional(),
        false: z.string().optional(),
    }).describe(
        "What yes (`true`) and no (`false`) mean. Default: Yes and No.",
    ).optional(),
}).describe("Yes/no question. Answers `noul`, a score from 0 (no) to 1 (yes).");

const zChoiceQuestion = z.strictObject({
    type: z.literal("choice"),
    instructions: zInstructions,
    criteria: z.record(z.string(), z.string().nullable())
        .meta({ minProperties: 2, maxProperties: 64 })
        .describe(
            "2 to 64 options: option name -> when to pick it, or null for " +
                "the name alone.",
        ),
}).describe(
    "Pick one option. Answers `choice`, `probabilities` per option and " +
        "`confidence`.",
);

const zScoreQuestion = z.strictObject({
    type: z.literal("score"),
    instructions: zInstructions,
    criteria: z.array(z.string()).min(2).max(64).describe(
        "2 to 64 level descriptions, lowest first (indexed from 0).",
    ),
}).describe(
    "Rate on ordered levels. Answers `score` (the probability-weighted " +
        "level index), `legend`, `probabilities` per level and `confidence`.",
);

export const zTelnyxDecisionBody = z.strictObject({
    model: z.enum(DECISION_MODELS).describe(
        "`telnyx/decision-flash` (the default) or `telnyx/decision-pro`, " +
            "for input too long for Flash. The model sets the price.",
    ).optional(),
    state: zContent.describe(
        "The material to judge: text, or a JSON object or array of text. " +
            "Images and audio are not supported.",
    ),
    questions: z.record(
        z.string(),
        z.discriminatedUnion("type", [
            zNoulQuestion,
            zChoiceQuestion,
            zScoreQuestion,
        ]),
    )
        .meta({ minProperties: 1, maxProperties: 64 })
        .describe(
            "1 to 64 named questions; each answer comes back under the " +
                "same name. Every question reads `state` again, so each " +
                "one adds to the cost.",
        ),
});
