import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { startPaidRead } from "../../schema/paid-read.ts";
import { zCompaniesEnrichQueryParams } from "./schema/inputs.ts";

/** GET /companies/enrich — one company's profile. */
export default defineEndpoint({
    meta: {
        displayName: "Enrich Japanese Company",
        summary: "Look up one Japanese company's profile by id, corporate " +
            "number, or domain.",
        description: "Resolve one company in Japan into a profile: name, " +
            "corporate number, address, prefecture, industry, " +
            "website, employee count, how many general and department " +
            "mailboxes are on file, and the sources. Fields without data " +
            "are null. It returns mailbox counts, not addresses: use " +
            "/companies/emails for those, and /companies/search when you " +
            "only have a name.",
        notes: [
            "A matched company costs 0.2 credit even when some of its " +
            "fields are null. No match answers 404 and costs nothing, and " +
            "so does a domain shared by several companies that cannot be " +
            "resolved to one: use id or corporate_number for those.",
            "description is always null for now.",
            "Show the names in sources wherever you show the data.",
            "If the answer is lost on the way, the run ends with 502 " +
            "incomplete_answer instead of trying again. The provider may " +
            "have charged for that read, and charges again if you resend it.",
        ],
    },
    request: { method: "GET", path: "/companies/enrich" },
    input: {
        schema: {
            // each arm omits the other two: exactly one identifier
            queryParams: z.union([
                zCompaniesEnrichQueryParams.required({ id: true })
                    .omit({ corporate_number: true, domain: true }),
                zCompaniesEnrichQueryParams.required({ corporate_number: true })
                    .omit({ id: true, domain: true }),
                zCompaniesEnrichQueryParams.required({ domain: true })
                    .omit({ id: true, corporate_number: true }),
            ]).describe(
                "Provide exactly one of id, corporate_number, or domain.",
            ),
        },
    },
    lifecycle: { start: startPaidRead },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "companies",
            description: "companies matched and charged",
            consumes: { credit: "default", amount: 0.2 },
        },
        estimate: () => ({ counts: { RESULT: 1 } }),
        // one match when Omakase charged for it, none when the read was free
        evidence: ({ data, utils }) => {
            const used = utils.json.optionalNum(data.output, "$.credits_used");
            return {
                counts: { RESULT: used !== undefined && used > 0 ? 1 : 0 },
            };
        },
    },
});
