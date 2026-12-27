import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zJobsPipeAnswersBody } from "./schema/inputs.ts";

/** `POST /v1/apply/answers` — drafts for a job application's open
 *  questions. 2 credits per question the model answers with a draft or a
 *  choice; JobsPipe reports the charge only in the `X-Credits-Charged`
 *  header, which `lifecycle.start` keeps in state. */
export default defineEndpoint({
    meta: {
        displayName: "Draft Application Answers",
        summary: "Draft answers to a job application's open questions from a " +
            "profile and CV.",
        description:
            "Draft answers to a job's application questions from the " +
            "candidate profile and CV text; pay, birth date, gender, " +
            "ethnicity, health and similar questions are never sent to a " +
            "model and always left to the person. Returns per question a " +
            "draft with a confidence, the CV lines it rests on and why, " +
            "or a human status. Supports the job's title, company and " +
            "description as context. Suited for application assistants " +
            "filling forms on a candidate's behalf for review. To check " +
            "which questions the profile answers, free, use " +
            "jobspipe#apply/coverage.",
        docsUrl: "https://docs.jobspipe.dev/api-reference/apply",
        categories: ["jobs"],
        notes: [
            "2 credits per question the model answers with a draft or a " +
            "choice. Questions settled by rule from the profile, or left " +
            "to the person, cost nothing. The hold is 2 credits per " +
            "question sent.",
        ],
    },
    request: { method: "POST", path: "/apply/answers" },
    input: {
        schema: { body: zJobsPipeAnswersBody },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            consumes: { credit: "default", amount: 2 },
            label: "question answered by draft or choice",
            description:
                "2 credits per question the model answers with a draft or a " +
                "choice; questions settled by rule and questions left to " +
                "the person cost nothing",
        },
        /** Every question sent, answered by the model. */
        estimate: ({ data }) => ({
            counts: { RESULT: data.input.body.questions.length },
        }),
        /** The receipt ÷ 2 credits is the units. Without one, every answer
         *  with status `draft` or `choice` (logged as `receipt_missing`),
         *  and none when `model` is null: no question needed the model, so
         *  every answer was settled by rule. A response with a model can mix
         *  in answers settled by rule, and no answer field tells them apart,
         *  so those count too. A body that is not an object bills nothing. */
        evidence: ({ data, utils, logger }) => {
            const body = data.output;
            if (
                body === null || typeof body !== "object" ||
                Array.isArray(body)
            ) {
                logger.warn(
                    "JobsPipe answered a 2xx whose body is not an object: " +
                        "billed nothing (receipt_missing)",
                );
                return { counts: { RESULT: 0 } };
            }
            const receipt = [
                utils.json.optionalGet(body, "$.metadata.credits_charged"),
                utils.json.optionalGet(body, "$.credits_charged"),
                utils.json.optionalGet(
                    data.lifecycle?.state ?? null,
                    "$.data.creditsCharged",
                ),
            ].find((v) =>
                typeof v === "number" && Number.isInteger(v) && v >= 0
            );
            if (typeof receipt === "number") {
                return { counts: { RESULT: receipt / 2 } };
            }
            logger.warn(
                "JobsPipe answered without a credits receipt: billed by " +
                    "the documented rule (receipt_missing)",
            );
            const answers = body.model !== null && Array.isArray(body.answers)
                ? body.answers
                : [];
            return {
                counts: {
                    RESULT: answers.filter((answer) =>
                        answer !== null && typeof answer === "object" &&
                        !Array.isArray(answer) &&
                        (answer.status === "draft" ||
                            answer.status === "choice")
                    ).length,
                },
            };
        },
    },
});
