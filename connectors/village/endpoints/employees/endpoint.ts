import { z } from "zod";
import { defineEndpoint } from "@shared/core";
import { finderNotes, finderUsage } from "../../schema/finders.ts";
import { zFindEmployeesBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Village Find Employees",
        summary:
            "A company's current employees by domain or LinkedIn URL; billed per person.",
        description:
            "List the people who work at a company now, filtered by job " +
            "title, department, seniority, location, connections or how " +
            "recently they were hired. For senior contacts only, use " +
            "Village Find Decision Makers; for people who left, Village " +
            "Find Former Employees. Each person carries name, headline, " +
            "LinkedIn URL, location, the role that matched with its " +
            "company, and a profile photo; no email or phone: pass a " +
            "linkedin_url to Village Find Email for that. Answers from " +
            "all of Village's global people data, usually in about a " +
            "second.",
        docsUrl: "https://docs.village.ai/api-reference/people/find-employees",
        categories: ["people-enrichment"],
        notes: [
            ...finderNotes,
        ],
    },
    request: { method: "POST", path: "/v2/people/employees" },
    input: {
        schema: {
            body: z.union([
                zFindEmployeesBody.omit({ company_linkedin_url: true })
                    .required({ company_domain: true, limit: true }),
                zFindEmployeesBody.omit({ company_domain: true }).required({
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
