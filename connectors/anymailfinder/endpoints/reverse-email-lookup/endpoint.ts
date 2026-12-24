import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zReverseEmailLookupBody } from "./schema/inputs.ts";

/** POST /reverse-email-lookup - the person behind an email address. */
export default defineEndpoint({
    meta: {
        displayName: "Reverse Email Lookup",
        summary: "Find the person behind an email address: name, job " +
            "title, company and LinkedIn URL.",
        description: "Look up who owns an email address, in real time " +
            "across several data sources. Returns person_status (found or " +
            "not_found) and the person's full name, current job title, " +
            "company name and LinkedIn URL; any of these can be null even " +
            "when the person is found. Supports one address per call. " +
            "Suited for enriching inbound leads and sign-ups, qualifying a " +
            "sender and attaching a LinkedIn profile to a contact.",
        docsUrl:
            "https://anymailfinder.com/email-finder-api/docs/reverse-email-lookup",
        categories: ["people-enrichment"],
        notes: [
            "2 credits, charged when the person is found, even if name, " +
            "title or company come back null. A miss and a lookup of the " +
            "same email through Monid within 30 days are free.",
        ],
    },
    request: { method: "POST", path: "/reverse-email-lookup" },
    input: { schema: { body: zReverseEmailLookupBody } },
    usage: {
        /** 2 credits per person found; a miss is a free 200. */
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "people found",
            description: "people found behind the address (a miss or a " +
                "30-day repeat counts zero)",
            consumes: { credit: "default", amount: 2 },
        },
        estimate: () => ({ counts: { RESULT: 1 } }),
        /** Found = `person_status` is `found`, unless the receipt is an
         *  explicit 0 (a 30-day repeat). A missing receipt still counts:
         *  it is unknown, not free. The bill when the provider's
         *  `consolidate` does not claim the receipt; the cross-check
         *  (`usage.mismatch`) when it does. */
        evidence: ({ data, utils }) => {
            const status = utils.json.optionalGet(
                data.output,
                "$.person_status",
            );
            const charged = utils.json.optionalGet(
                data.output,
                "$.credits_charged",
            );
            return {
                counts: {
                    RESULT: status === "found" && charged !== 0 ? 1 : 0,
                },
            };
        },
    },
});
