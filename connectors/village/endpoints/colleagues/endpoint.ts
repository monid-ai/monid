import { defineEndpoint } from "@shared/core";
import { finderNotes, finderUsage } from "../../schema/finders.ts";
import { zFindColleaguesBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Village Find Colleagues",
        summary:
            "A person's current colleagues from their LinkedIn URL; billed per person.",
        description:
            "Find a person's current colleagues from their LinkedIn URL, " +
            "with how long both have been at the company. To check two " +
            "specific people, use Village Check Overlap. Each person " +
            "carries name, headline, LinkedIn URL, location, the role " +
            "that matched with its company, and a profile photo; no email " +
            "or phone: pass a linkedin_url to Village Find Email for " +
            "that. Answers from all of Village's global people data, " +
            "usually in about a second.",
        docsUrl: "https://docs.village.ai/api-reference/people/find-colleagues",
        categories: ["people-enrichment"],
        notes: [
            ...finderNotes,
        ],
    },
    request: { method: "POST", path: "/v2/people/colleagues" },
    input: {
        schema: {
            body: zFindColleaguesBody.required({ limit: true }),
        },
    },
    usage: finderUsage,
});
