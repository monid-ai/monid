import { z } from "zod";
import { defineEndpoint } from "@shared/core";
import { finderNotes, finderUsage } from "../../schema/finders.ts";
import { zFindDecisionMakersBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Village Find Decision Makers",
        summary:
            "The senior people at a company, or your own ranked titles; billed per person.",
        description:
            "Find who to contact at a company: directors, heads, VPs, " +
            "C-level, partners, founders and owners. Send title_tiers to " +
            "rank by your own titles instead. For the manager behind an " +
            "open job, use Village Find Hiring Managers. Each person " +
            "carries name, headline, LinkedIn URL, location, the role " +
            "that matched with its company, and a profile photo; no email " +
            "or phone: pass a linkedin_url to Village Find Email for " +
            "that. Answers from all of Village's global people data, " +
            "usually in about a second.",
        docsUrl:
            "https://docs.village.ai/api-reference/people/find-decision-makers",
        categories: ["people-enrichment"],
        notes: [
            ...finderNotes,
            "title_tiers returns one page only: send no cursor with it, " +
            "or Village answers 400.",
        ],
    },
    request: { method: "POST", path: "/v2/people/decision-makers" },
    input: {
        schema: {
            body: z.union([
                zFindDecisionMakersBody.omit({ company_linkedin_url: true })
                    .required({ company_domain: true, limit: true }),
                zFindDecisionMakersBody.omit({ company_domain: true }).required(
                    { company_linkedin_url: true, limit: true },
                ),
            ]).describe(
                "Send company_domain or company_linkedin_url (exactly one), plus limit.",
            ),
        },
    },
    usage: finderUsage,
});
