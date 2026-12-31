import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zSearchBody } from "./schema/inputs.ts";

/**
 * `POST /companies/search` — one page of a segment's companies, newest
 * first. PER_UNIT: US$0.005 per company returned (provider.ts). `limit` is
 * REQUIRED at the binding (D25) so the estimate is the true ceiling.
 */
export default defineEndpoint({
    meta: {
        displayName: "Search Brazilian Companies (B2B Leads)",
        summary: "Brazilian companies by activity code and location, each " +
            "with a company e-mail and phone.",
        description: "Search Brazil's official CNPJ registry for active " +
            "companies by activity code (CNAE) and state, optionally a " +
            "city, size (01 micro, 03 small, 05 other) or opened in the " +
            "last N days, newest first. Each company comes with CNPJ, " +
            "legal and trade name, activity, city, state, CEP prefix, a " +
            "dialable phone and a contact e-mail on its own domain, plus " +
            "size, head-office flag and opening date. Only legal " +
            "entities: sole proprietors, partners, webmail and opted-out " +
            "addresses are never returned. Up to 25 per page; follow " +
            "`nextCursor` while `hasMore`. Count the segment first with " +
            "prospek#companies/count (free). US$0.005 per company " +
            "returned; an empty page is free.",
        categories: ["company-enrichment"],
        notes: [
            "Billed per company in `companies`; an empty page or an error " +
            "bills nothing.",
            "A page can hold fewer than `limit` companies while `hasMore` " +
            "is true: rows that fail a rule are skipped, not replaced.",
            "`cursorLimitReached: true` means the segment continues past " +
            "the deepest cursor allowed: add a city, size or opening " +
            "window to read the rest.",
        ],
    },
    request: { method: "POST", path: "/companies/search" },
    input: {
        schema: { body: zSearchBody.required({ limit: true }) },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "companies returned",
            /** US$0.005 per company (provider.ts). */
            consumes: { credit: "default", amount: 0.005 },
        },
        /** At most `limit` companies come back. */
        estimate: ({ data }) => ({
            counts: { RESULT: data.input.body.limit },
        }),
        /** The companies actually returned — the figure Prospek bills on. */
        evidence: ({ data, utils }) => {
            const companies = utils.json.optionalGet(
                data.output,
                "$.companies",
            );
            return {
                counts: {
                    RESULT: Array.isArray(companies) ? companies.length : 0,
                },
            };
        },
    },
});
