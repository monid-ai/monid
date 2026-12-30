import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zTelnyxDecisionBody } from "./schema/inputs.ts";

/**
 * Telnyx Decision Models, `POST /v2/ai/typesafe/v1/systemone`: typed
 * questions about a text, answered in one blocking call. The body has no
 * `data` envelope, so the provider's `fromResponse` passes it through.
 *
 * MODEL-DEPENDENT RATE AS A COMPOSITE (design D5, D19): one PER_UNIT line
 * per model row of the pricing API. The settle reads the model and the
 * token count from the response, so the line is the model that ran.
 */
export default defineEndpoint({
    meta: {
        displayName: "Telnyx Decision Models",
        summary: "Answer typed questions about a text: yes/no, pick one, " +
            "or a score. Billed per input token.",
        description: "Ask 1 to 64 typed questions about a text or JSON and " +
            "get answers code can branch on, in one synchronous call. " +
            "`noul` answers yes/no with a score from 0 to 1, `choice` " +
            "picks one of your options with a probability for each, and " +
            "`score` rates the text on ordered levels you describe. " +
            "`choice` and `score` also return a `confidence`. Use " +
            "`telnyx/decision-flash` ($0.035 per 1M input tokens) for " +
            "short input and `telnyx/decision-pro` ($0.20) for long input. " +
            "Output tokens are free. Suited for routing, triage, " +
            "moderation and rubric grading. Reads text only, and writes no " +
            "text of its own.",
        docsUrl: "https://developers.telnyx.com/docs/inference/decision-models",
        categories: ["decision-models"],
        notes: [
            "Every question reads `state` again, so the token count is " +
            "about the length of `state` times the number of questions; " +
            "Pro adds one more read of `state` per request. " +
            "`usage.input_tokens` in the output is the billed count.",
            "On Flash, `state` plus one question fits about 16,000 tokens; " +
            "on Pro, about 256,000. Longer input answers 422 and bills " +
            "nothing.",
            "On Flash, `instructions` must be text: an object or an array " +
            "answers 422 and bills nothing.",
            "Scores and probabilities are relative preferences between " +
            "your options, not calibrated odds of being right. Test a " +
            "threshold on your own examples.",
        ],
    },
    request: { method: "POST", path: "/ai/typesafe/v1/systemone" },
    input: {
        schema: {
            // `model` sets the price, so it is always sent. A request
            // without it, or with a name the service does not know, was
            // answered by Pro (checked live 2026-12-30).
            body: zTelnyxDecisionBody.extend({
                model: zTelnyxDecisionBody.shape.model.unwrap()
                    .default("telnyx/decision-flash"),
            }),
        },
    },
    usage: {
        /** The `decision-flash` and `decision-pro` rows of
         *  https://api.telnyx.com/v2/pricing/products/inference (read
         *  2026-12-30): $0.000035 and $0.0002 per 1K input tokens, the
         *  same for cached input, output $0. The rows start at 100,000
         *  tokens after a free allowance per Telnyx account, which one
         *  call cannot see, so every token is counted at the paid rate. */
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                flash_token: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.TOKEN,
                    consumes: { credit: "default", amount: 0.000000035 },
                    label: "Flash input tokens",
                    description:
                        "input tokens on telnyx/decision-flash ($0.035 / 1M)",
                },
                pro_token: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.TOKEN,
                    consumes: { credit: "default", amount: 0.0000002 },
                    label: "Pro input tokens",
                    description:
                        "input tokens on telnyx/decision-pro ($0.20 / 1M)",
                },
            },
        },
        /**
         * A ceiling on the tokens, one read of `state` per question. A
         * token is at least one UTF-8 byte, so bytes bound the text's
         * tokens. Flash reads JSON pretty-printed, and the line breaks
         * and indents are tokens too, so each `,`, `:` and bracket
         * counts 5. A question counts twice because Flash reads its
         * instructions twice, and each option adds 16 for its label. 128
         * is the prompt around it all. Pro reads `state` once more
         * before the questions. One read never passes the model's
         * context (16,384 on Flash, 262,144 on Pro). Checked live
         * 2026-12-30 on 109 requests (prose, digits, punctuation, CJK,
         * emoji, nested JSON, 64 options, 64 questions): the billed
         * count never passed this one.
         */
        estimate: ({ data }) => {
            const { model, state, questions } = data.input.body;
            const size = (value: unknown) => {
                let bytes = 0;
                for (const ch of JSON.stringify(value)) {
                    const cp = ch.codePointAt(0) ?? 0;
                    bytes += ",:[]{}".includes(ch)
                        ? 5
                        : cp <= 0x7f
                        ? 1
                        : cp <= 0x7ff
                        ? 2
                        : cp <= 0xffff
                        ? 3
                        : 4;
                }
                return bytes;
            };
            const pro = model === "telnyx/decision-pro";
            const context = pro ? 262144 : 16384;
            const read = 128 + size(state);
            let tokens = pro ? Math.min(context, read) : 0;
            for (const question of Object.values(questions)) {
                const options = question.type === "noul"
                    ? 2
                    : Object.keys(question.criteria).length;
                tokens += Math.min(
                    context,
                    read + 2 * size(question) + 16 * options,
                );
            }
            return {
                counts: pro ? { pro_token: tokens } : { flash_token: tokens },
            };
        },
        /** Strict: a 200 without answers, a token count or a model with a
         *  rate fails loud instead of settling at zero or at a guess. */
        evidence: ({ data, utils }) => {
            utils.json.get(data.output, "$.answers");
            const tokens = utils.json.num(
                data.output,
                "$.usage.input_tokens",
            );
            const model = utils.json.str(data.output, "$.model");
            if (model === "telnyx/decision-pro") {
                return { counts: { pro_token: tokens } };
            }
            if (model === "telnyx/decision-flash") {
                return { counts: { flash_token: tokens } };
            }
            throw new Error("no rate for decision model " + model);
        },
    },
});
