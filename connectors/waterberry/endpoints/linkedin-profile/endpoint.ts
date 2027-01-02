import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zLinkedInProfileBody } from "./schema/inputs.ts";

/** POST /v1/linkedin/profile — Extract a complete public LinkedIn person profile */
export default defineEndpoint({
    meta: {
        displayName: "Waterberry LinkedIn Profile",
        summary:
            "Extract a full public LinkedIn person profile from a URL or bare handle for 1 credit (miss = 0).",
        description:
            "Extracts structured public LinkedIn person profile data from " +
            "any /in/ URL or bare handle: full name, headline, about, " +
            "location, avatar and cover image, followers, connections, " +
            "work experience, education, certifications, languages, " +
            "projects, publications, articles, recent posts, and similar " +
            "profiles. Strictly URL/handle lookup — does not search by " +
            "email or name alone. Unmatched profiles return found: false " +
            "and bill 0 credits.",
        docsUrl: "https://waterberry.prowisebr.com/docs#linkedin-profile",
        categories: ["linkedin", "people-enrichment"],
        notes: [
            "1 credit per matched profile ($0.00224 on Monid). Unmatched " +
            "profiles (found: false) settle at 0 credits.",
            "Pass either url or handle; bare handles like 'satyanadella' " +
            "are canonicalized automatically.",
        ],
    },
    request: { method: "POST", path: "/linkedin/profile" },
    input: { schema: { body: zLinkedInProfileBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.CREDIT,
            consumes: { credit: "default", amount: 1 },
            label: "matched profile",
            description: "1 credit per matched LinkedIn profile; miss = 0",
        },
        estimate: () => ({ counts: { CREDIT: 1 } }),
    },
});
