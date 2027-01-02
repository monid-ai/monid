import { defineEndpoint } from "@shared/core";
import { finderNotes, finderUsage } from "../../schema/finders.ts";
import { zFindPeopleBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Village Find People",
        summary:
            "Find people with exact structured filters, no AI; billed per person.",
        description:
            "Find people by structured filters applied exactly: company, " +
            "job title, seniority, department, location, school, " +
            "industry, company size and more. For a question in a " +
            "sentence, use Village People Search. Each person carries " +
            "name, headline, LinkedIn URL, location, the role that " +
            "matched with its company, and a profile photo; no email or " +
            "phone: pass a linkedin_url to Village Find Email for that. " +
            "Answers from all of Village's global people data, usually in " +
            "about a second.",
        docsUrl: "https://docs.village.ai/api-reference/people/find-people",
        categories: ["people-enrichment"],
        notes: [
            ...finderNotes,
        ],
    },
    request: { method: "POST", path: "/v2/people/find" },
    input: {
        schema: {
            body: zFindPeopleBody.required({ limit: true }),
        },
    },
    usage: finderUsage,
});
