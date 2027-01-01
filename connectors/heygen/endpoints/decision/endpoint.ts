import { z } from "zod";
import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zDecisionBody } from "./schema/inputs.ts";

/** POST /v3/models/decisions — Classify and Score Content */
export default defineEndpoint({
    meta: {
        displayName: "Classify and Score Content",
        summary: "Answer typed questions on text, images, video, audio; " +
            "each question re-reads the input.",
        description: "Ask typed questions about text, JSON and media and " +
            "get answers code can branch on, in one synchronous call to " +
            "HeyGen Decision 1. Choose the model: Turbo (the default, " +
            "$0.09 per 1M input tokens) or the tier HeyGen labels Quality " +
            "($0.14); both take up to 100 images, 10 videos and 10 audio " +
            "clips per request, with a 256k-token context per read. " +
            "Returns, per question, the probability that a yes/no " +
            "statement is true (noul), the chosen option with a " +
            "probability per option (choice), or a weighted score with a " +
            "level legend (score). Choice and score answers also carry a " +
            "confidence; a noul answer has none, its value is the " +
            "probability itself. The output reports usage.input_tokens. " +
            "Supports up to 400 questions, text or JSON state, and direct " +
            "image, video and audio links. Suited for triage and routing, " +
            "moderation, brand and product checks against reference " +
            "images, and confidence-gated review.",
        docsUrl: "https://developers.heygen.com/docs/models/heygen-decision",
        categories: ["decision-models"],
        notes: [
            "Billed per input token (usage.input_tokens in the output); " +
            "output tokens are free.",
            "Every question reads the state and all media again, so the " +
            "cost grows with the number of questions. A 30 s video is " +
            "about 21,700 tokens per read, an image about 1,100, audio " +
            "about 13 per second. Turbo reads each question once; " +
            "heygen-decision-1 reads a choice or score question about " +
            "text up to three times.",
            "The amount reserved up front assumes three reads of every " +
            "choice and score question and the longest media HeyGen " +
            "accepts, so it is well above what a typical run is billed.",
            "A question with a single option or a single level is a fixed " +
            "answer: no model read, no charge.",
            "A request may have at most 4,096 options in total: every " +
            "choice option and score level counts, and a noul question " +
            "counts 2.",
            "Media must be direct public HTTPS links (no redirect, an " +
            "image/*, video/* or audio/* Content-Type). A link HeyGen " +
            "cannot download, or a larger or longer file, answers 400 at " +
            "no charge; some hosts refuse its downloader.",
            "There is no idempotency key for this call: a request sent " +
            "twice is answered, and charged, twice.",
        ],
    },
    endpoint: "/v1/decision/heygen-decision-1",
    request: { method: "POST", path: "/v3/models/decisions" },
    input: {
        schema: {
            // `model` is the rate selector: HeyGen's own default is sent,
            // so HeyGen never picks a model the estimate did not price.
            body: zDecisionBody.extend({
                model: zDecisionBody.shape.model.unwrap()
                    .default("heygen-decision-1-turbo"),
            }),
            queryParams: z.strictObject({}),
        },
    },
    usage: {
        /** $0.09 and $0.14 per 1,000,000 input tokens, written per token
         *  so the fold is exact. These are the list rates in force from
         *  2026-12-01; no HeyGen receipt has confirmed either. */
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                "turbo_token": {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.TOKEN,
                    consumes: { credit: "default", amount: 0.00000009 },
                    label: "Turbo input tokens",
                    description:
                        "input tokens on heygen-decision-1-turbo ($0.09 / 1M)",
                },
                "quality_token": {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.TOKEN,
                    consumes: { credit: "default", amount: 0.00000014 },
                    label: "Quality input tokens",
                    description:
                        "input tokens on heygen-decision-1 ($0.14 / 1M)",
                },
            },
        },
        /**
         * The token ceiling of the request. Per question: the most reads
         * HeyGen bills for it (a noul 1; a choice or score 3, or 0 when it
         * has a single option or level and is answered without a read)
         * times one read's ceiling, itself capped at the 262,144-token
         * context. One read is HeyGen's prompt template (256), the state,
         * the question and its name in UTF-8 bytes (a byte bounds a
         * token), and an allowance for each media item at the longest
         * HeyGen accepts: 1,700 per image, 45,000 per video, 25,000 per
         * audio clip. Nothing is downloaded to measure it.
         */
        estimate: ({ data }) => {
            const body = data.input.body;
            const utf8 = (text: string) => {
                let bytes = 0;
                for (let i = 0; i < text.length; i++) {
                    const unit = text.charCodeAt(i);
                    // a surrogate pair is two units and four bytes
                    bytes += unit < 0x80
                        ? 1
                        : unit < 0x800 || (unit >= 0xd800 && unit <= 0xdfff)
                        ? 2
                        : 3;
                }
                return bytes;
            };
            const media = 1700 * Object.keys(body.assets?.images ?? {}).length +
                45000 * Object.keys(body.assets?.videos ?? {}).length +
                25000 * Object.keys(body.assets?.audios ?? {}).length;
            const state = utf8(JSON.stringify(body.state));
            let tokens = 0;
            for (const [name, question] of Object.entries(body.questions)) {
                const fixed = question.type === "choice"
                    ? Object.keys(question.criteria).length === 1
                    : question.type === "score" &&
                        question.criteria.length === 1;
                if (fixed) continue;
                tokens += (question.type === "noul" ? 1 : 3) * Math.min(
                    262144,
                    256 + state + utf8(JSON.stringify(name)) +
                        utf8(JSON.stringify(question)) + media,
                );
            }
            return {
                counts: body.model === "heygen-decision-1"
                    ? { "quality_token": tokens }
                    : { "turbo_token": tokens },
            };
        },
        /** HeyGen's own count. A 200 with no readable count bills zero,
         *  loudly: the receipt's shape has changed. */
        evidence: ({ data, utils, logger }) => {
            const reported = utils.json.optionalGet(
                data.output,
                "$.data.usage.input_tokens",
            );
            if (typeof reported !== "number") {
                logger.warn(
                    "heygen decision answered without usage.input_tokens, " +
                        "billing zero",
                    {},
                );
            }
            const tokens = typeof reported === "number" && reported > 0
                ? Math.ceil(reported)
                : 0;
            return {
                counts: data.input.body.model === "heygen-decision-1"
                    ? { "quality_token": tokens }
                    : { "turbo_token": tokens },
            };
        },
    },
});
