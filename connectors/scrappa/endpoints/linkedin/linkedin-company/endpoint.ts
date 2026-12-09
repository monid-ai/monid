import { defineEndpoint } from "@shared/core";
import { z } from "zod";
import { zLinkedinCompanyQueryParams } from "./schema/inputs.ts";

/** GET /linkedin/company — LinkedIn Company Profile. */
export default defineEndpoint({
    meta: {
        displayName: "LinkedIn Company Profile",
        summary:
            "Get a public LinkedIn company page: description, industry, size, headquarters, followers and employees on LinkedIn.",
        description:
            "Get the public data of a LinkedIn company or showcase page from its URL or numeric organization ID: name, tagline, about text, logo, website, industry, company size, type, follower count, employees on LinkedIn, specialties, locations, funding when shown, similar pages and a sample of employees. Suited to company enrichment and lead research. Only public page data is returned; nothing behind a login. For people use scrappa#linkedin/profile.",
        docsUrl: "https://scrappa.co/docs/linkedin-api/linkedin_company",
        categories: ["linkedin", "company-enrichment"],
        notes: [
            "Pass `url` (a `https://www.linkedin.com/company/<slug>` or `/showcase/<slug>` URL) or `company_id` (the numeric organization id), not both: the vendor refuses a call with both or with neither. School pages (`/school/`) are refused.",
            "`use_cache` and `maximum_cache_age` (seconds) allow a cached copy; the default is a fresh fetch.",
        ],
    },
    request: { method: "GET", path: "/linkedin/company" },
    input: {
        schema: {
            queryParams: z.union([
                zLinkedinCompanyQueryParams.omit({ company_id: true }).required(
                    { url: true },
                ),
                zLinkedinCompanyQueryParams.omit({ url: true }).required({
                    company_id: true,
                }),
            ]).describe("Provide a url or a company_id."),
        },
    },
});
