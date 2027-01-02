import { z } from "zod";
import { defineEndpoint } from "@shared/core";
import { finderNotes, finderUsage } from "../../schema/finders.ts";
import { zFindAlumniBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Village Find Alumni",
        summary:
            "A school's graduates and where they work now; billed per person.",
        description:
            "Find a school's graduates and where they work now, by major, " +
            "graduation year, job title or current company. For people " +
            "still studying, use Village Find Students. Each person " +
            "carries name, headline, LinkedIn URL, location, the role " +
            "that matched with its company, and a profile photo; no email " +
            "or phone: pass a linkedin_url to Village Find Email for " +
            "that. Answers from all of Village's global people data, " +
            "usually in about a second.",
        docsUrl: "https://docs.village.ai/api-reference/people/find-alumni",
        categories: ["people-enrichment"],
        notes: [
            ...finderNotes,
            "graduation_year_min must not be after graduation_year_max; " +
            "Village answers 400.",
            "company_domain and company_linkedin_url keep only alumni who " +
            "work at that company now; send at most one of them.",
        ],
    },
    request: { method: "POST", path: "/v2/people/alumni" },
    input: {
        schema: {
            body: z.union([
                zFindAlumniBody.omit({ school_linkedin_url: true }).required({
                    school: true,
                    limit: true,
                }),
                zFindAlumniBody.omit({ school: true }).required({
                    school_linkedin_url: true,
                    limit: true,
                }),
            ]).describe(
                "Send school or school_linkedin_url (exactly one), plus limit.",
            ),
        },
    },
    usage: finderUsage,
});
