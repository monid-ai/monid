import { z } from "zod";
import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zPricedMode } from "../../schema/common.ts";
import {
    zCompaniesEnrichByDomain,
    zCompaniesEnrichByLinkedinUrl,
    zCompaniesEnrichByUrl,
} from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Village Company Enrichment",
        summary:
            "A company's firmographics from its domain, LinkedIn page or website URL.",
        description: "Resolve a company domain, LinkedIn company URL or " +
            "website URL into its profile: name, website, domain, LinkedIn " +
            "URL, employee count, industry, founded year, ownership type, " +
            "description, Crunchbase URL and funding. mode realtime_only " +
            "fetches the company live (from LinkedIn data, or from its own " +
            "website when Village has no company for a domain); mode " +
            "cached_only answers free from the companies Village already " +
            "holds and 404s when it holds none. Use Village Company Search " +
            "to find companies by criteria instead of by name.",
        docsUrl:
            "https://docs.village.ai/api-reference/companies/enrich-company",
        categories: ["company-enrichment"],
        notes: [
            "mode realtime_only costs 1 credit when the fetch returns a " +
            "company; mode cached_only is never billed. A 404 (no company) " +
            "is free.",
            "Village's own default mode, cached_first, is not offered: its " +
            "answer does not say whether it was fetched live (billed) or " +
            "already held by Village (free).",
            "mode realtime_only bills 1 credit for a domain Village has no " +
            "company for, which it reads from the company's website " +
            "instead; Village itself does not charge for that read, and " +
            "the answer does not mark it.",
        ],
    },
    request: { method: "POST", path: "/v2/companies/enrich" },
    input: {
        schema: {
            body: z.union([
                zCompaniesEnrichByDomain.extend({ mode: zPricedMode }),
                zCompaniesEnrichByLinkedinUrl.extend({ mode: zPricedMode }),
                zCompaniesEnrichByUrl.extend({ mode: zPricedMode }),
            ]).describe(
                "Send exactly one of domain, linkedin_url or url, and mode.",
            ),
        },
    },
    usage: {
        /** "Enrich a company: 1 if fetched in real time. Cached, or read
         *  from its website, is free" (price sheet, 2026-12-15). The count
         *  is the caller's mode, as for people/enrich. The website-read
         *  case (a domain Village has no company for) is free at Village
         *  but is not marked in the answer, so realtime_only bills it at
         *  the real-time price: the one case where this doc bills 1 where
         *  Village bills 0. */
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "real-time companies",
            description: "companies fetched live (mode realtime_only)",
            consumes: { credit: "default", amount: 1 },
        },
        estimate: ({ data }) => ({
            counts: {
                RESULT: data.input.body.mode === "realtime_only" ? 1 : 0,
            },
        }),
        evidence: ({ data }) => ({
            counts: {
                RESULT: data.input.body.mode === "realtime_only" ? 1 : 0,
            },
        }),
    },
});
