import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zWebsiteEnrichQueryParams } from "./schema/inputs.ts";

/**
 * `GET /sitebrief/enrich` — browserless B2B website enrichment returning
 * public business contacts, 20 social platforms, live /pricing tiers, DNS
 * email metadata, and clean /llms.txt or Markdown briefs. Flat PER_CALL:
 * $0.001 per successful call; non-2xx is zero-billed.
 */
export default defineEndpoint({
    meta: {
        displayName: "Website Contacts, Pricing & llms.txt Enrich",
        summary: "Enrich a company website with public contacts, 20 " +
            "socials, /pricing tiers, DNS MX/SPF and /llms.txt ($0.001/call).",
        description: "Browserless B2B website enricher extracting " +
            "`bestEmail`, E.164 phone numbers, fax separation, public " +
            "leadership/team names (including EU `/impressum`), 20 social " +
            "platforms, live `/pricing` tiers, DNS MX/SPF email providers, " +
            "and clean `/llms.txt` or Markdown briefs. Processes publicly " +
            "available business website pages only.",
        categories: ["company-enrichment", "web-extraction"],
        notes: [
            "Flat $0.001 per successful call regardless of " +
            "`maxPagesPerDomain` (1-6 pages).",
            "Invalid or private/SSRF hostnames return HTTP 400 (free).",
        ],
    },
    request: { method: "GET", path: "/sitebrief/enrich" },
    input: { schema: { queryParams: zWebsiteEnrichQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 0.001 },
            label: "website enrichment",
            description: "one domain enrichment (up to 6 public pages)",
        },
    },
});
