import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zMetixContactProbeBody } from "./schema/inputs.ts";

/** POST /v1/contact/probe — whether contact details exist, without returning
 *  them: one credit per 25 people answered. */
export default defineEndpoint({
    meta: {
        displayName: "Check Contact Availability",
        summary:
            "Check which contact details are likely to exist before buying " +
            "them.",
        description:
            "Ask whether a personal email, a work email or a phone number " +
            "is on file for up to 50 people, named by LinkedIn URL or by a " +
            "profile ID from metix#v1/people/query or " +
            "metix#v1/people-search. No value is returned. Each kind comes " +
            "back available, absent, unknown or disabled per person, in " +
            "request order. Use it to rank a list before spending on " +
            "metix#v1/contact/unlock. It is an indication, not a guarantee: " +
            "an unlock can still find a value for a person reported absent. " +
            "Charged per 25 people answered; a person whose every requested " +
            "kind is unknown or disabled is not counted.",
        docsUrl: "https://platform.metix.ai/docs/api/contact",
        categories: ["people-enrichment"],
        notes: [
            "Each person needs a linkedin_url or a profile_id. When both " +
            "are given the URL wins.",
            "absent does not mean the person has no such contact detail. Do " +
            "not drop someone from a list on it alone.",
        ],
    },
    request: { method: "POST", path: "/v1/contact/probe" },
    input: { schema: { body: zMetixContactProbeBody } },
    usage: {
        /** `GET /contract`: ceil(answered_people / 25) off
         *  `summary.answered`. */
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            every: 25,
            label: "people answered",
            consumes: { credit: "default", amount: 1 },
        },
        estimate: ({ data }) => ({
            counts: { "RESULT": data.input.body.people.length },
        }),
        evidence: ({ data, utils }) => ({
            counts: {
                "RESULT": utils.json.optionalNum(
                    data.output,
                    "$.data.summary.answered",
                ) ?? 0,
            },
        }),
        /** THE VENDOR'S OWN CLAIM (design D27): `summary.charged_credits`,
         *  lifted out of the payload. A claim of zero is pruned, and the
         *  fold agrees with it because the evidence counts answered people. */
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
        /** `price_version` is Metix's rate-card bookkeeping. */
        fromResponse: ({ data, utils }) =>
            utils.json.omit(data.output, ["price_version"]),
    },
});
