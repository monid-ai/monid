import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zEnrichPersonEmailBody } from "./schema/inputs.ts";

/**
 * Reverse email lookup: a preset over `POST /v2/enrich/persons` (design
 * D22) with the email arm only, so discover ranks it for "who is behind
 * this email". Same billing as `reversecontact#v2/enrich/persons`: the
 * provider evidence reads the receipt.
 */
export default defineEndpoint({
    meta: {
        displayName: "Reverse Email Lookup",
        summary: "Who is behind this email? One address in, the person's " +
            "full professional profile out. 2 credits when found, free " +
            "when not.",
        description: "Reverse email lookup: resolve the person behind one " +
            "email address and return their full professional profile: " +
            "name, current title and employer, the full work history, " +
            "education, skills, languages, location and their LinkedIn " +
            "profile URL. Reach for it to qualify a sign-up or an inbound " +
            "lead, to enrich a CRM contact that only has an email, or to " +
            "know who wrote to you. Work emails resolve best. " +
            "`data.person` holds the profile. No match answers 404 and " +
            "costs nothing; 2 credits per resolved person. To start from " +
            "a name and a company instead, use " +
            "`reversecontact#v2/enrich/persons/by-name`.",
        docsUrl: "https://docs.reversecontact.com/endpoints/enrich-person",
        categories: ["people-enrichment", "linkedin"],
        notes: [
            "Placeholder values and disposable email domains are refused " +
            "with 422 before any lookup, free.",
            "Resolution can take up to a minute on an uncached person.",
        ],
    },
    /** PUBLIC identity (design D22): shares upstream `/v2/enrich/persons`. */
    endpoint: "/v2/enrich/persons/by-email",
    request: { method: "POST", path: "/v2/enrich/persons" },
    input: { schema: { body: zEnrichPersonEmailBody } },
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
