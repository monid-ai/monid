import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zPeopleEnrichBody } from "./schema/inputs.ts";

/** POST /people/enrich: one person's profile and work email.
 *
 * `enrich_phone` is not offered: a number is priced apart and has its own
 * endpoint, `/phone/find`. A strict body refuses the field. */
export default defineEndpoint({
    meta: {
        displayName: "Enrich Person",
        summary:
            "Get a person's profile and verified work email from a LinkedIn URL, an email, or a name and company.",
        description:
            "One identifier in, one person out: name, location, LinkedIn URL, current job with title, seniority and department, the employer with industry, size and website, and a verified work email when one is found. Identify the person by LinkedIn URL, LinkedIn id, email address (reverse lookup), or first and last name with the company. An email never looked for before is searched live, which can take over a minute. A person found without an email is still one charged match. For the email alone, use getprospect#email/find; for a mobile number, getprospect#phone/find; to find people you cannot name yet, getprospect#people/search.",
        docsUrl: "https://getprospect.com/api-docs/people-enrich",
        categories: ["people-enrichment"],
        notes: [
            "Charged once per matched person, with or without an email.",
            "When email.status is searching the email search is still running: that answer is free, ask again after email.retry_after seconds.",
        ],
    },
    request: { method: "POST", path: "/people/enrich" },
    input: { schema: { body: zPeopleEnrichBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "people matched",
            description:
                "people matched (a miss, or an answer whose email search is still running, counts zero)",
            consumes: { credit: "person", amount: 1 },
        },
        estimate: () => ({ counts: { RESULT: 1 } }),
        evidence: ({ data, utils }) => {
            const id = utils.json.optionalGet(data.output, "$.data.id");
            const email = utils.json.optionalGet(
                data.output,
                "$.data.email.status",
            );
            const billed = typeof id === "string" && id !== "" &&
                email !== "searching";
            return { counts: { RESULT: billed ? 1 : 0 } };
        },
    },
    output: {
        /** The provider's rule, and no `mobile_phone`: the number is
         *  getprospect#phone/find's to sell, and its status says that
         *  another caller bought it. An answer whose email search
         *  still runs is free, so it carries the id and the email status
         *  only. */
        fromResponse: ({ data, utils }) => {
            const { rest } = utils.json.pluck(
                data.output,
                "$.metadata.credits",
            );
            const email = utils.json.optionalGet(rest, "$.data.email.status");
            const { value: person, rest: around } = utils.json.pluck(
                rest,
                "$.data",
            );
            const shown = email === "searching" && person !== undefined
                ? utils.json.merge(around, {
                    data: utils.json.pick(person, ["$.id", "$.email"]),
                })
                : rest;
            return utils.json.omit(
                shown,
                ["saved", "revealed", "mobile_phone"],
            );
        },
    },
});
