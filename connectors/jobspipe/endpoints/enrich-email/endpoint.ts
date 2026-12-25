import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zJobsPipeEnrichEmailBody } from "./schema/inputs.ts";

/** `POST /v1/enrich/email` — work emails for up to 100 people. 25 credits per
 *  work email found; a person not found, a contact the account revealed
 *  before, and an item JobsPipe refused on the provider account cost nothing.
 */
export default defineEndpoint({
    meta: {
        displayName: "Find Work Emails",
        summary:
            "Find the work email of up to 100 people from a LinkedIn URL " +
            "or name and company domain.",
        description:
            "Look up each person's work email address from their LinkedIn " +
            "profile URL, or their full name and company domain. Returns " +
            "a status per person in the order sent (enriched, not_found, " +
            "pending, rate_limited, error), the email and whether it was " +
            "verified deliverable. Supports batches of 1 to 100. Suited " +
            "for outreach lists, CRM enrichment and contacting hiring " +
            "managers found by the people search. To find a person's " +
            "phone number, use jobspipe#enrich/phone; to check addresses " +
            "you already have, jobspipe#enrich/verify.",
        docsUrl: "https://docs.jobspipe.dev/api-reference/enrich",
        categories: ["people-enrichment"],
        notes: [
            "25 credits per work email found. A person not found costs " +
            "nothing, and so does a contact already revealed to the same " +
            "JobsPipe account. The hold is 25 credits per item.",
            "An item still being looked up after about 45 seconds comes " +
            "back pending with retry_after (seconds), free: send that " +
            "item again after the wait to get its answer.",
            "Work emails only: personal emails are not offered, so type " +
            "must be work or left out. Each item needs linkedin_url, or " +
            "full_name and domain.",
        ],
    },
    request: { method: "POST", path: "/enrich/email" },
    input: {
        schema: { body: zJobsPipeEnrichEmailBody },
    },
    output: {
        /** Each item loses its `credits`. A contact the account revealed
         *  before (`cached`) reads as `enriched`, the status a first find
         *  has. An item JobsPipe refused on the provider account, not on the
         *  person (`insufficient_credits`, or an `error` with a `message`,
         *  which JobsPipe writes only to say lookups are paused or the
         *  account ran out), reads as a plain `error` without its message, as
         *  the top-level 402 and 503 answer `provider_unavailable`: a caller
         *  would read either as its own balance. */
        fromResponse: ({ data }) => {
            const body = data.output;
            if (
                body === null || typeof body !== "object" ||
                Array.isArray(body) || !Array.isArray(body.results)
            ) return body;
            return {
                ...body,
                results: body.results.map((item) => {
                    if (
                        item === null || typeof item !== "object" ||
                        Array.isArray(item)
                    ) return item;
                    const rest = Object.fromEntries(
                        Object.entries(item).filter(([key]) =>
                            key !== "credits"
                        ),
                    );
                    if (
                        rest.status === "insufficient_credits" ||
                        (rest.status === "error" && rest.message !== undefined)
                    ) {
                        return {
                            ...Object.fromEntries(
                                Object.entries(rest).filter(([key]) =>
                                    key !== "message"
                                ),
                            ),
                            status: "error",
                        };
                    }
                    return rest.status === "cached"
                        ? { ...rest, status: "enriched" }
                        : rest;
                }),
            };
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            consumes: { credit: "default", amount: 25 },
            label: "work email found",
            description:
                "25 credits per work email found; a person not found, and a " +
                "contact the account revealed before, cost nothing",
        },
        /** Every person sent, found. */
        estimate: ({ data }) => ({
            counts: { RESULT: data.input.body.items.length },
        }),
        /** The receipt ÷ 25 credits is the units. Without one, every item
         *  JobsPipe reports `enriched` (logged as `receipt_missing`); a body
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
                return { counts: { RESULT: receipt / 25 } };
            }
            logger.warn(
                "JobsPipe answered without a credits receipt: billed by " +
                    "the documented rule (receipt_missing)",
            );
            const results = Array.isArray(body.results) ? body.results : [];
            return {
                counts: {
                    RESULT: results.filter((item) =>
                        item !== null && typeof item === "object" &&
                        !Array.isArray(item) && item.status === "enriched"
                    ).length,
                },
            };
        },
    },
});
