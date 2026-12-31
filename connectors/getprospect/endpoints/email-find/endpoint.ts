import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zEmailFindBody } from "./schema/inputs.ts";

/** POST /email/find: one person's verified work email. */
export default defineEndpoint({
    meta: {
        displayName: "Find Work Email",
        summary:
            "Find a person's verified work email from their name and company.",
        description:
            "A name and a company (website domain or name) in, the person's work email out, verified as deliverable. Only confirmed addresses are returned, never pattern guesses, so on a domain that accepts every address the answer is usually a miss. Returns the address, the domain's own status, its mail host and whether it is a free mail provider. Nothing found is free. A stored address answers at once; a new search runs live and can take over a minute. To check an address you already have, use getprospect#email/verify. With a LinkedIn URL, or to get the job and company too, use getprospect#people/enrich.",
        docsUrl: "https://getprospect.com/api-docs/email-finder",
        categories: ["people-enrichment"],
        notes: [
            "Charged only when an address is found.",
            "domain gives better results than company.",
        ],
    },
    request: { method: "POST", path: "/email/find" },
    input: { schema: { body: zEmailFindBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "emails found",
            description: "verified addresses found (a miss counts zero)",
            consumes: { credit: "email_find", amount: 1 },
        },
        estimate: () => ({ counts: { RESULT: 1 } }),
        evidence: ({ data, utils }) => {
            const value = utils.json.optionalGet(data.output, "$.data.email");
            return {
                counts: {
                    RESULT: typeof value === "string" && value !== "" ? 1 : 0,
                },
            };
        },
    },
});
