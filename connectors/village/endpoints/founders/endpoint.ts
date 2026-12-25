import { z } from "zod";
import { defineEndpoint } from "@shared/core";
import { finderNotes, finderUsage } from "../../schema/finders.ts";
import { zFindFoundersBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Village Find Founders",
        summary:
            "The founders and owners working at a company now; billed per person.",
        description: "Find the founders and owners working at a company now. " +
            "Founders who left are in Village Find Former Employees. Each " +
            "person carries name, headline, LinkedIn URL, location, the " +
            "role that matched with its company, and a profile photo; no " +
            "email or phone: pass a linkedin_url to Village Find Email " +
            "for that. Answers from all of Village's global people data, " +
            "usually in about a second.",
        docsUrl: "https://docs.village.ai/api-reference/people/find-founders",
        categories: ["people-enrichment"],
        notes: [
            ...finderNotes,
        ],
    },
    request: { method: "POST", path: "/v2/people/founders" },
    input: {
        schema: {
            body: z.union([
                zFindFoundersBody.omit({ company_linkedin_url: true }).required(
                    { company_domain: true, limit: true },
                ),
                zFindFoundersBody.omit({ company_domain: true }).required({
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
