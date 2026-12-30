import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zEnrichPersonBody } from "../../schema/person.ts";

/**
 * `POST /people/enrich` with `find: "email_and_phone"` — find one person's
 * work email and phone number in one call.
 *
 * The third use of outbound.dev's enrichment route, beside
 * `outbound-dev#people/enrich/email` and `outbound-dev#people/enrich/phone`.
 * The caller never sends `find`: `toRequest` states it.
 *
 * ONE REQUEST under a run-stable `Idempotency-Key`, like the other two, and
 * BILLED PER VALUE FOUND, BY WHO FOUND IT: `found.email` and `found.phone`
 * hold the values the call is charged for, each with its `foundBy`, at the
 * prices the single lookups pin. Finding one of the two charges for that
 * one; finding neither charges nothing.
 */
export default defineEndpoint({
    meta: {
        displayName: "Find Email and Phone",
        summary:
            "Find a person's work email and phone number in one call, from their LinkedIn URL, or their name and company.",
        description: "Find a person's work email and phone number " +
            "together. Send a LinkedIn profile URL (`linkedinUrl`), or a " +
            "name (`fullName`, or `firstName` and `lastName`) with the " +
            "company's domain or name (`companyDomain` or `companyName`). " +
            "You pay only for what is found: $0.02 for an email, $0.05 for " +
            'a phone number. `providers: "waterfall"` adds further ' +
            "providers, at $0.05 per email and $0.10 per number they find. " +
            "The answer carries `emails` and `phones` (each with its " +
            "`status`), `primaryEmail`, `primaryPhone` and `found` (what " +
            "this call found, with who found it: what it is charged for). " +
            "When you need only one of the two, use " +
            "`outbound-dev#people/enrich/email` or " +
            "`outbound-dev#people/enrich/phone`; for up to 100 people at " +
            "once, `outbound-dev#people/enrich/batch`.",
        docsUrl:
            "https://docs.outbound.dev/api-reference/enrichment/enrich-a-person",
        categories: ["people-enrichment"],
        notes: [
            "Charged per value found: when only one of the two is found, " +
            "only that one is charged.",
            "A waterfall search can take over a minute: allow two.",
            "A person who cannot be identified from what was sent answers " +
            "422 `person_not_identifiable`, and one already being enriched " +
            "409 `enrichment_in_progress`; both charge nothing.",
        ],
    },
    endpoint: "/people/enrich/contact",
    request: { method: "POST", path: "/people/enrich" },
    input: {
        schema: { body: zEnrichPersonBody },
        toRequest: ({ data, utils }) => ({
            ...data.input,
            body: utils.json.merge(data.input.body ?? {}, {
                find: "email_and_phone",
            }),
        }),
    },
    /** ONE REQUEST, under a run-stable `Idempotency-Key` (design D34):
     *  outbound.dev answers a repeat of it with the first answer instead of
     *  running, and charging, the call again. The start keeps what
     *  outbound.dev says the call was charged (`X-Charged-Usd`) for
     *  `usage.consolidate` (cloro's relay). */
    lifecycle: {
        state: z.strictObject({
            chargedUsd: z.number().nonnegative().describe(
                "What outbound.dev charged for the call, in dollars: its " +
                    "`X-Charged-Usd` response header.",
            ).optional(),
        }),
        start: async ({ data, utils }) => {
            const res = await utils.request({
                headers: {
                    ...data.request.headers,
                    "Idempotency-Key": data.run.runId + ":call",
                },
            });
            if (
                res.status === 409 &&
                utils.json.optionalGet(res.body, "$.error.code") ===
                    "idempotency_in_progress"
            ) {
                // An earlier attempt of this same call is still being
                // answered and may yet charge. Fail this attempt, so a
                // retry under the same key meets that answer instead of the
                // run settling at zero beside it.
                throw new Error(
                    "outbound.dev is still answering this run's earlier call",
                );
            }
            // An exact six-decimal dollar amount on every answer to a key.
            // Missing or malformed, nothing is kept and the fold settles.
            const stated = res.headers["x-charged-usd"];
            const chargedUsd =
                stated !== undefined && /^\d+(\.\d+)?$/.test(stated.trim())
                    ? Number(stated)
                    : undefined;
            return {
                kind: "COMPLETED",
                httpStatus: res.status,
                output: res.body,
                ...(chargedUsd !== undefined
                    ? { state: { data: { chargedUsd } } }
                    : {}),
            };
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                email_found_package: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    consumes: { credit: "default", amount: 0.02 },
                    label: "email found by the package",
                    description: "a work email outbound.dev's own data found",
                },
                email_found_waterfall: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    consumes: { credit: "default", amount: 0.05 },
                    label: "email found by the waterfall",
                    description: "a work email a further provider found",
                },
                phone_found_package: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    consumes: { credit: "default", amount: 0.05 },
                    label: "phone found by the package",
                    description: "a phone number outbound.dev's own data found",
                },
                phone_found_waterfall: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    consumes: { credit: "default", amount: 0.1 },
                    label: "phone found by the waterfall",
                    description: "a phone number a further provider found",
                },
            },
        },
        /** Both found, each at the dearest line the request can reach: the
         *  waterfall's when it was asked for, else the package's. */
        estimate: ({ data }) => ({
            counts: data.input.body.providers === "waterfall"
                ? {
                    email_found_package: 0,
                    email_found_waterfall: 1,
                    phone_found_package: 0,
                    phone_found_waterfall: 1,
                }
                : {
                    email_found_package: 1,
                    email_found_waterfall: 0,
                    phone_found_package: 1,
                    phone_found_waterfall: 0,
                },
        }),
        evidence: ({ data, utils }) => {
            const email = utils.json.optionalGet(
                data.output,
                "$.found.email.foundBy",
            );
            const phone = utils.json.optionalGet(
                data.output,
                "$.found.phone.foundBy",
            );
            return {
                counts: {
                    email_found_package: email === "package" ? 1 : 0,
                    email_found_waterfall: email === "waterfall" ? 1 : 0,
                    phone_found_package: phone === "package" ? 1 : 0,
                    phone_found_waterfall: phone === "waterfall" ? 1 : 0,
                },
            };
        },
        /** THE VENDOR'S OWN CLAIM (design D27): the charge outbound.dev
         *  stated for the call. A zero is pruned, so the fold over `found`
         *  settles: a miss folds to nothing, and a replayed answer, which
         *  outbound.dev marks as charging nothing more, to the pinned
         *  price of what the first answer found. */
        consolidate: ({ data, utils }) => {
            const chargedUsd = utils.json.optionalGet(
                data.lifecycle?.state ?? null,
                "$.data.chargedUsd",
            );
            return {
                credits: {
                    ...(typeof chargedUsd === "number"
                        ? { default: chargedUsd }
                        : {}),
                },
            };
        },
    },
    output: {
        fromResponse: ({ data, utils }) =>
            utils.json.omit(data.output, ["personId"]),
    },
});
