import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zJobsPipeFormQuery } from "./schema/inputs.ts";

/** `GET /v1/apply/form` — the application form behind a posting. 1 credit
 *  when the form is read; JobsPipe reports the charge only in the
 *  `X-Credits-Charged` header, which `lifecycle.start` keeps in state. */
export default defineEndpoint({
    meta: {
        displayName: "Read Application Form",
        summary: "Read a job posting's application form: every question, its " +
            "kind and options.",
        description:
            "Fetch the application form behind a posting. Returns each " +
            "field's question, kind (text, choice, file), options, " +
            "whether it is required and the section it sits in, plus the " +
            "job title and company. Supports Greenhouse, Lever, Ashby and " +
            "other supported systems. Suited for preparing an application " +
            "before checking coverage or drafting answers. To see which " +
            "questions a profile answers, free, use " +
            "jobspipe#apply/coverage.",
        docsUrl: "https://docs.jobspipe.dev/api-reference/apply",
        categories: ["jobs"],
        notes: [
            "1 credit when the form is read. A posting on an unsupported " +
            "system costs nothing.",
        ],
    },
    request: { method: "GET", path: "/apply/form" },
    input: {
        schema: { queryParams: zJobsPipeFormQuery },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            consumes: { credit: "default", amount: 1 },
            label: "form read",
            description:
                "1 credit when the form is read; a posting on an unsupported " +
                "system costs nothing",
        },
        /** One form. */
        estimate: () => ({ counts: { RESULT: 1 } }),
        /** The receipt is the units (1 credit each). Without one, 1 when
         *  `fields` holds a question (logged as `receipt_missing`); a body
         *  that is not an object bills nothing. */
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
                return { counts: { RESULT: receipt } };
            }
            logger.warn(
                "JobsPipe answered without a credits receipt: billed by " +
                    "the documented rule (receipt_missing)",
            );
            return {
                counts: {
                    RESULT: Array.isArray(body.fields) && body.fields.length > 0
                        ? 1
                        : 0,
                },
            };
        },
    },
});
