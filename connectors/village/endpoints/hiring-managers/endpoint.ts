import { z } from "zod";
import { defineEndpoint } from "@shared/core";
import { finderNotes, finderUsage } from "../../schema/finders.ts";
import { zFindHiringManagersBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Village Find Hiring Managers",
        summary:
            "The managers who run a department at a company; billed per person.",
        description:
            "Find the managers who run a department at a company, the " +
            "likely boss for a job there. For recruiters and talent " +
            "teams, use Village Find Recruiters. Each person carries " +
            "name, headline, LinkedIn URL, location, the role that " +
            "matched with its company, and a profile photo; no email or " +
            "phone: pass a linkedin_url to Village Find Email for that. " +
            "Answers from all of Village's global people data, usually in " +
            "about a second.",
        docsUrl:
            "https://docs.village.ai/api-reference/people/find-hiring-managers",
        categories: ["people-enrichment"],
        notes: [
            ...finderNotes,
            "Managers are picked by title and department, not from a job " +
            "post.",
        ],
    },
    request: { method: "POST", path: "/v2/people/hiring-managers" },
    input: {
        schema: {
            body: z.union([
                zFindHiringManagersBody.omit({ company_linkedin_url: true })
                    .required({ company_domain: true, limit: true }),
                zFindHiringManagersBody.omit({ company_domain: true }).required(
                    { company_linkedin_url: true, limit: true },
                ),
            ]).describe(
                "Send company_domain or company_linkedin_url (exactly one), plus limit.",
            ),
        },
    },
    usage: finderUsage,
});
