import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zMetixContactUnlockBody } from "./schema/inputs.ts";

/**
 * POST /v1/contact/unlock — the contact details themselves, billed per value
 * found and never per call.
 *
 * THIRTY DAYS, PER ACCOUNT: Metix charges an account once per person and
 * kind every 30 days and returns a repeat free, marked `charge_note:
 * already_unlocked`. One operator key serves every caller, so that window is
 * the operator's, not the caller's. The bill follows what Metix charged; the
 * marks themselves are dropped, because `first_unlocked_at` would tell one
 * caller when another looked the same person up.
 */
export default defineEndpoint({
    meta: {
        displayName: "Find Contact Details",
        summary:
            "Find a personal email, work email or phone number for people " +
            "you already identified.",
        description:
            "Get a personal email, a work email or a phone number for up to " +
            "25 people, named by LinkedIn URL or by a profile ID from " +
            "metix#v1/people/query or metix#v1/people-search. Each " +
            "requested kind comes back per person with a status: found " +
            "carries the `value`, its `quality` and when it was last " +
            "confirmed (`observed_at`), and a phone its `phone_type`; " +
            "not_found is a settled miss; pending has not resolved yet; " +
            "disabled is not being served right now. Only found is charged, " +
            "each kind at its own rate, so ask only for the kinds you need. " +
            "metix#v1/contact/probe says cheaply which kinds are likely to " +
            "exist.",
        docsUrl: "https://platform.metix.ai/docs/api/contact",
        categories: ["people-enrichment"],
        notes: [
            "Each person needs a linkedin_url or a profile_id. When both " +
            "are given the URL wins.",
            "`items` follows the request order and echoes each person as " +
            "`input`. Match by position: the returned linkedin_url is the " +
            "normalized form.",
            "For pending, send the same request again, after " +
            "`retry_after_ms` when it is present. A repeat usually answers " +
            "at once, and a value already paid for is not charged again " +
            "within 30 days, so a retry after a timeout is safe.",
            "A person can be refused alone, uncharged, without affecting " +
            "the rest: the item's `status` is invalid_linkedin_url, " +
            "unsupported_linkedin_url (a company or school page) or " +
            "no_linkedin_url.",
        ],
    },
    request: { method: "POST", path: "/v1/contact/unlock" },
    input: { schema: { body: zMetixContactUnlockBody } },
    usage: {
        /** `GET /contract`: a flat rate per kind for each field returned
         *  found and not already unlocked. */
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                personal_email: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "personal emails found",
                    consumes: { credit: "default", amount: 8 },
                },
                work_email: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "work emails found",
                    consumes: { credit: "default", amount: 3 },
                },
                phone: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "phone numbers found",
                    consumes: { credit: "default", amount: 15 },
                },
            },
        },
        /** The vendor's own `preflightMaxCost`: every requested kind found
         *  for every person. The settle is usually lower. */
        estimate: ({ data }) => {
            const { people, fields } = data.input.body;
            return {
                counts: {
                    personal_email: fields.includes("personal_email")
                        ? people.length
                        : 0,
                    work_email: fields.includes("work_email")
                        ? people.length
                        : 0,
                    phone: fields.includes("phone") ? people.length : 0,
                },
            };
        },
        /** The values Metix charged for. Every found field states its own
         *  `charged_credits`, which is 0 inside the 30-day window. */
        evidence: ({ data, utils }) => {
            const items = utils.json.optionalGet(data.output, "$.data.items");
            const counts = { personal_email: 0, work_email: 0, phone: 0 };
            for (const item of Array.isArray(items) ? items : []) {
                for (
                    const kind of [
                        "personal_email",
                        "work_email",
                        "phone",
                    ] as const
                ) {
                    const charged = utils.json.optionalNum(
                        item,
                        `$.fields.${kind}.charged_credits`,
                    );
                    if (charged !== undefined && charged > 0) counts[kind] += 1;
                }
            }
            return { counts };
        },
        /** THE VENDOR'S OWN CLAIM (design D27): `summary.charged_credits`,
         *  lifted out of the payload. A claim of zero is pruned, and the
         *  fold agrees with it because the evidence counts only charged values. */
        consolidate: ({ data, utils }) => {
            const { value, rest } = utils.json.pluck(
                data.output,
                "$.data.summary.charged_credits",
            );
            return {
                credits: {
                    ...(typeof value === "number" ? { default: value } : {}),
                },
                output: rest,
            };
        },
    },
    output: {
        /** Drops the billing marks on each field and in the summary, and the
         *  `msg` that spells the charge out ("Success unlock 3 credits"). */
        fromResponse: ({ data, utils }) =>
            utils.json.merge(
                utils.json.omit(data.output, [
                    "charged_credits",
                    "charge_note",
                    "first_unlocked_at",
                    "rate",
                    "price_version",
                ]),
                { msg: "ok" },
            ),
    },
});
