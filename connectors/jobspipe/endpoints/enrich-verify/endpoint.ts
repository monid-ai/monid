import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zJobsPipeVerifyBody } from "./schema/inputs.ts";

/**
 * `POST /v1/enrich/verify` — whether each address accepts mail. 3 credits
 * per new verdict: valid, invalid, catch_all and risky alike. unknown,
 * error, an address not sent (bad_syntax, do_not_contact,
 * insufficient_credits), a verdict the account already holds and a repeat
 * in the list are free. At most 25 addresses, so a call stays synchronous.
 */
export default defineEndpoint({
    meta: {
        displayName: "Verify Email Addresses",
        summary: "Check whether up to 25 email addresses accept mail: valid, " +
            "invalid, catch-all, risky.",
        description:
            "Check whether each address you hold accepts mail. Returns " +
            "each address as checked in the order sent, its status " +
            "(valid, invalid, catch_all for a domain that accepts any " +
            "address, risky for disposable or role addresses, unknown, " +
            "bad_syntax, do_not_contact or error) and the index of an " +
            "earlier repeat. Supports up to 25 addresses a call (send a " +
            "longer list in batches) and a cap on the credits spent. " +
            "Suited for cleaning a list before sending and protecting a " +
            "sender's bounce rate. To find work emails you do not have " +
            "yet, use jobspipe#enrich/email.",
        docsUrl: "https://docs.jobspipe.dev/api-reference/enrich",
        categories: ["people-enrichment"],
        notes: [
            "3 credits per new verdict: valid, invalid, catch_all or " +
            "risky. unknown, error and addresses not sent cost nothing, " +
            "and so do a repeat in the list and an address already " +
            "verified on the same JobsPipe account.",
            "Addresses past max_credits come back insufficient_credits " +
            "and are not checked.",
        ],
    },
    request: { method: "POST", path: "/enrich/verify" },
    input: {
        schema: { body: zJobsPipeVerifyBody },
    },
    output: {
        /** Each item loses its `credits` and `cached` (whether the provider
         *  account verified the address before). `insufficient_credits`
         *  stays: here it is the caller's own `max_credits`. */
        fromResponse: ({ data }) => {
            const body = data.output;
            if (
                body === null || typeof body !== "object" ||
                Array.isArray(body) || !Array.isArray(body.results)
            ) return body;
            return {
                ...body,
                results: body.results.map((item) =>
                    item === null || typeof item !== "object" ||
                        Array.isArray(item)
                        ? item
                        : Object.fromEntries(
                            Object.entries(item).filter(([key]) =>
                                key !== "credits" && key !== "cached"
                            ),
                        )
                ),
            };
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            consumes: { credit: "default", amount: 3 },
            label: "new verdict",
            description:
                "3 credits per new verdict (valid, invalid, catch_all or " +
                "risky); a verdict the account already holds, a repeat, " +
                "unknown and error cost nothing",
        },
        /** Every address a new verdict, at most the verdicts `max_credits`
         *  pays for (3 credits each): JobsPipe answers insufficient_credits
         *  past the cap. */
        estimate: ({ data }) => ({
            counts: {
                RESULT: Math.min(
                    data.input.body.emails.length,
                    Math.floor((data.input.body.max_credits ?? Infinity) / 3),
                ),
            },
        }),
        /** The receipt ÷ 3 credits is the units. Without one, the credits
         *  each item reports (logged as `receipt_missing`); a body that is
         *  not an object bills nothing. */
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
                return { counts: { RESULT: receipt / 3 } };
            }
            logger.warn(
                "JobsPipe answered without a credits receipt: billed by " +
                    "the documented rule (receipt_missing)",
            );
            const results = Array.isArray(body.results) ? body.results : [];
            return {
                counts: {
                    RESULT: results.reduce<number>(
                        (sum, item) =>
                            sum +
                            (item !== null && typeof item === "object" &&
                                    !Array.isArray(item) &&
                                    typeof item.credits === "number"
                                ? item.credits
                                : 0),
                        0,
                    ) / 3,
                },
            };
        },
    },
});
