import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zPhoneFindBody } from "./schema/inputs.ts";

/** POST /phone/find: one person's mobile number. */
export default defineEndpoint({
    meta: {
        displayName: "Find Mobile Number",
        summary:
            "Find a person's mobile phone number from a LinkedIn URL, an email, or a name and company.",
        description:
            "One person in, their phone number out: the best number, every other number held (known mobiles first), its type, and the matched person. A LinkedIn URL identifies the person most exactly. A person without a known number is a free miss. A search can take over a minute. It returns no email: for that use getprospect#email/find or getprospect#people/enrich, which cost far less.",
        docsUrl: "https://getprospect.com/api-docs/phone-finder",
        categories: ["people-enrichment"],
        notes: [
            "Charged once when a number is found, however many numbers come back.",
        ],
    },
    request: { method: "POST", path: "/phone/find" },
    input: { schema: { body: zPhoneFindBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "numbers found",
            description: "people whose number was found (a miss counts zero)",
            consumes: { credit: "phone", amount: 1 },
        },
        estimate: () => ({ counts: { RESULT: 1 } }),
        evidence: ({ data, utils }) => {
            const value = utils.json.optionalGet(data.output, "$.data.number");
            return {
                counts: {
                    RESULT: typeof value === "string" && value !== "" ? 1 : 0,
                },
            };
        },
    },
    output: {
        /** The provider's rule, and no email address: that is
         *  getprospect#email/find's to sell. A miss is free, so it carries no
         *  profile either. */
        fromResponse: ({ data, utils }) => {
            const { rest } = utils.json.pluck(
                data.output,
                "$.metadata.credits",
            );
            const number = utils.json.optionalGet(rest, "$.data.number");
            const found = typeof number === "string" && number !== "";
            return utils.json.omit(
                found ? rest : utils.json.pluck(rest, "$.data.person").rest,
                ["saved", "revealed", "address"],
            );
        },
    },
});
