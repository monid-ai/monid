import { defineEndpoint } from "@shared/core";
import { zWebImpressumQueryParams } from "./schema/inputs.ts";

/** GET /web-scraper/impressum — Impressum Extractor. */
export default defineEndpoint({
    meta: {
        displayName: "Impressum Extractor",
        summary:
            "Find a company's impressum (legal notice) page and extract fields like company name, address, email and VAT ID.",
        description:
            "Find the impressum or legal-notice page of a domain and extract the fields you ask for, such as company name, address, email, phone, managing director, register number and VAT ID, in the language you choose. The page is found with a web search, fetched and read by an AI extractor. Suited to enriching German-speaking company leads with their legally required contact details.",
        docsUrl: "https://scrappa.co/docs/web-scraper/impressum_extraction",
        categories: ["web-extraction", "company-enrichment"],
        notes: [
            "`domain` is the bare domain (`example.com`). `fields` is a comma-separated list of the fields to extract, for example `company_name,address,email,vat_id`. `language` sets the language of localisable values.",
            "The fields are filled by an AI extractor and can be null or wrong when the page does not state them; check `impressum_url` for the source.",
        ],
    },
    request: { method: "GET", path: "/web-scraper/impressum" },
    input: {
        schema: {
            queryParams: zWebImpressumQueryParams,
        },
    },
});
