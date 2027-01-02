import { z } from "zod";
import { defineEndpoint } from "@shared/core";
import { finderNotes, finderUsage } from "../../schema/finders.ts";
import { zFindStudentsBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Village Find Students",
        summary:
            "Current students by school, major, degree and graduation year; billed per person.",
        description:
            "Find current college and university students by school, " +
            "major, degree or graduation year. For graduates, use Village " +
            "Find Alumni. Each person carries name, headline, LinkedIn " +
            "URL, location, the role that matched with its company, and a " +
            "profile photo; no email or phone: pass a linkedin_url to " +
            "Village Find Email for that. Answers from all of Village's " +
            "global people data, usually in about a second.",
        docsUrl: "https://docs.village.ai/api-reference/people/find-students",
        categories: ["people-enrichment"],
        notes: [
            ...finderNotes,
            "graduation_year_min must not be after graduation_year_max; " +
            "Village answers 400.",
        ],
    },
    request: { method: "POST", path: "/v2/people/students" },
    input: {
        schema: {
            body: z.union([
                zFindStudentsBody.omit({ school_linkedin_url: true }).required({
                    school: true,
                    limit: true,
                }),
                zFindStudentsBody.omit({ school: true }).required({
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
