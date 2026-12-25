import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zEnrichPersonNameBody } from "./schema/inputs.ts";

/**
 * Name-and-company lookup: a preset over `POST /v2/enrich/persons`
 * (design D22) with the name arm only, the company required, so discover
 * ranks it for "find this person at this company". Same billing as
 * `reversecontact#v2/enrich/persons`.
 */
export default defineEndpoint({
    meta: {
        displayName: "Find Person by Name and Company",
        summary: "Find a person from their name and company, and get their " +
            "full professional profile and LinkedIn URL. 2 credits when " +
            "found, free when not.",
        description: "Find one person from their first and last names " +
            "with their company (domain preferred, or company name) and " +
            "return their full professional profile: current title, the " +
            "full work history, education, skills, languages, location " +
            "and their LinkedIn profile URL. Reach for it when a meeting " +
            "invite, an event list or a spreadsheet gives you a name and " +
            "a company, and you need the profile, the title or the " +
            "LinkedIn URL. Chain it with " +
            "`reversecontact#v2/contact/email/work` to reach the person. " +
            "No match answers 404 and costs nothing; 2 credits per " +
            "resolved person. To start from an email, use " +
            "`reversecontact#v2/enrich/persons/by-email`.",
        docsUrl: "https://docs.reversecontact.com/endpoints/enrich-person",
        categories: ["people-enrichment", "linkedin"],
        notes: [
            "Placeholder values (`test`, `N/A`, spreadsheet errors) are " +
            "refused with 422 before any lookup, free.",
            "Resolution can take up to a minute on an uncached person.",
        ],
    },
    /** PUBLIC identity (design D22): shares upstream `/v2/enrich/persons`. */
    endpoint: "/v2/enrich/persons/by-name",
    request: { method: "POST", path: "/v2/enrich/persons" },
    input: { schema: { body: zEnrichPersonNameBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.CREDIT,
            consumes: { credit: "default", amount: 1 },
            label: "resolved person",
            description: "Reverse Contact credits as the receipt reports " +
                "them: 2 per resolved person, 0 on no match",
        },
        estimate: () => ({ counts: { CREDIT: 2 } }),
    },
});
