import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCompanyKeyPath } from "../../schema/common.ts";

/** `POST /v1/jobs/companies/{key}/summary` — what is changing at one
 *  company, in a few sentences. Free. */
export default defineEndpoint({
    meta: {
        displayName: "Summarize Company Hiring",
        summary:
            "Summarize what is changing in one company's hiring in a few " +
            "sentences, free.",
        description:
            "Summarize what is changing at one company. Returns 3 to 5 " +
            "sentences and bullets on hiring pace against the market, new " +
            "roles and technologies and layoffs, with the facts behind " +
            "them and the date. Supports a company key or a corporate " +
            "group key. Suited for a quick briefing before a call or a " +
            "digest line. To read the full hiring page, use " +
            "jobspipe#jobs/companies/{key}.",
        docsUrl: "https://docs.jobspipe.dev/api-reference/company-page",
        categories: ["company-enrichment"],
        notes: [
            "Free.",
        ],
    },
    request: { method: "POST", path: "/jobs/companies/{key}/summary" },
    input: {
        schema: { pathParams: zCompanyKeyPath },
    },
    usage: { model: { kind: UsageModelKind.FREE } },
});
