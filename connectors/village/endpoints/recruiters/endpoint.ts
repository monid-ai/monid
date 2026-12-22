import { z } from "zod";
import { defineEndpoint } from "@shared/core";
import { finderNotes, finderUsage } from "../../schema/finders.ts";
import { zFindRecruitersBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Village Find Recruiters",
        summary: "A company's recruiters and talent team; billed per person.",
        description:
            "Find a company's recruiters and talent acquisition staff. " +
            "For the manager of the role itself, use Village Find Hiring " +
            "Managers. Each person carries name, headline, LinkedIn URL, " +
            "location, the role that matched with its company, and a " +
            "profile photo; no email or phone: pass a linkedin_url to " +
            "Village Find Email for that. Answers from all of Village's " +
            "global people data, usually in about a second.",
        docsUrl: "https://docs.village.ai/api-reference/people/find-recruiters",
        categories: ["people-enrichment"],
        notes: [
            ...finderNotes,
        ],
    },
    request: { method: "POST", path: "/v2/people/recruiters" },
    input: {
        schema: {
            body: z.union([
                zFindRecruitersBody.omit({ company_linkedin_url: true })
                    .required({ company_domain: true, limit: true }),
                zFindRecruitersBody.omit({ company_domain: true }).required({
                    company_linkedin_url: true,
                    limit: true,
                }),
            ]).describe(
                "Send company_domain or company_linkedin_url (exactly one), plus limit.",
            ),
        },
    },
    usage: finderUsage,
});
