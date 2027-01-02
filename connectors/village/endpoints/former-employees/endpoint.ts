import { z } from "zod";
import { defineEndpoint } from "@shared/core";
import { finderNotes, finderUsage } from "../../schema/finders.ts";
import { zFindFormerEmployeesBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Village Find Former Employees",
        summary:
            "People who left a company, with where they work now; billed per person.",
        description:
            "Find people who used to work at a company and have left, " +
            "with where they work now. For current staff, use Village " +
            "Find Employees. Each person carries name, headline, LinkedIn " +
            "URL, location, the role that matched with its company, and a " +
            "profile photo; no email or phone: pass a linkedin_url to " +
            "Village Find Email for that. Answers from all of Village's " +
            "global people data, usually in about a second.",
        docsUrl:
            "https://docs.village.ai/api-reference/people/find-former-employees",
        categories: ["people-enrichment"],
        notes: [
            ...finderNotes,
            "title, department and seniority describe the role they held " +
            "at that company.",
        ],
    },
    request: { method: "POST", path: "/v2/people/former-employees" },
    input: {
        schema: {
            body: z.union([
                zFindFormerEmployeesBody.omit({ company_linkedin_url: true })
                    .required({ company_domain: true, limit: true }),
                zFindFormerEmployeesBody.omit({ company_domain: true })
                    .required({ company_linkedin_url: true, limit: true }),
            ]).describe(
                "Send company_domain or company_linkedin_url (exactly one), plus limit.",
            ),
        },
    },
    usage: finderUsage,
});
