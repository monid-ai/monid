import { defineProvider, presets, UsageModelKind } from "@shared/core";

/**
 * Prospek (prospek.com.br) — Brazilian companies for B2B prospecting, read
 * from the Receita Federal's open CNPJ registry (every active establishment in
 * Brazil, reloaded monthly) and filtered by activity code (CNAE), state, city,
 * size and opening date. JSON over HTTPS against
 * `https://search-api.prospek.com.br/public/v1` with `X-Api-Key`.
 *
 * WHAT A RESULT IS: a company (legal entity) with a phone that dials and a
 * contact e-mail on the company's own domain. Prospek drops, before anything
 * is returned or billed: sole proprietors and MEIs (their legal name is a
 * person's name and CPF), partners and every other natural-person field, free
 * webmail addresses, an e-mail shared by many companies (an accountant's), and
 * addresses whose owner opted out. The address stops at city, state and the
 * first five digits of the CEP.
 *
 * BILLING — THE POOL IS DOLLARS: US$0.005 per company returned by
 * `prospek#companies/search`; an empty page or an error bills nothing.
 * `#companies/count` and `#activity-codes` are FREE.
 *
 * LIMITS (per key, shared by every caller on the platform): 60 calls a
 * minute, 25 companies a page, cursor up to 1,000 and a daily ceiling of
 * companies; past them Prospek answers 429 with `Retry-After`.
 */
export default defineProvider({
    name: "prospek",
    meta: {
        displayName: "Prospek",
        summary: "Brazilian B2B leads from the CNPJ registry, by activity " +
            "code, state and city, each with a company e-mail and phone.",
        description: "Prospek searches every active company in Brazil's " +
            "official CNPJ registry (Receita Federal) by activity code " +
            "(CNAE), state, city, size and opening date, and returns " +
            "B2B leads that have a working phone and a contact e-mail on " +
            "the company's own domain: CNPJ, legal and trade name, " +
            "activity, city, state, CEP prefix, phone, e-mail, size and " +
            "opening date. Built for outbound to Brazilian companies: " +
            "count a segment for free, then page through it. Sole " +
            "proprietors, partners, webmail and opted-out addresses are " +
            "never returned. Find the activity code first with " +
            "prospek#activity-codes.",
        homepageUrl: "https://prospek.com.br",
        docsUrl: "https://prospek.com.br",
        categories: ["company-enrichment"],
        notes: [
            "Errors answer `{error: {code, message}}` with a stable `code`: " +
            "`unauthorized`, `forbidden`, `invalid_input`, `rate_limited`, " +
            "`daily_limit_reached`, `filters_too_heavy`, " +
            "`unknown_municipio`, `temporarily_unavailable`, " +
            "`internal_error`.",
            "Data is for B2B prospecting of legal entities. Do not use it " +
            "to profile natural persons, and honor opt-out requests from " +
            "the companies you contact.",
        ],
    },
    auth: { inject: presets.auth.header("X-Api-Key") },
    request: { baseUrl: "https://search-api.prospek.com.br/public/v1" },
    timeouts: { requestMs: 20_000, runMs: 30_000 },
    usage: {
        /** One pool, dollars: Prospek prices its results in US dollars. */
        credits: { default: { label: "US dollars" } },
        /** The lookups are free; `#companies/search` overrides per company. */
        model: { kind: UsageModelKind.FREE },
    },
    output: {
        /** `{error: {code, message}}` on every refusal. Vendor non-2xx is
         *  DATA — zero usage. */
        fromError: ({ data, utils }) => {
            const message = utils.json.optionalGet(
                data.output,
                "$.error.message",
            );
            const code = utils.json.optionalGet(data.output, "$.error.code");
            return {
                message: typeof message === "string" && message !== ""
                    ? message
                    : "Prospek API error",
                ...(typeof code === "string" ? { code } : {}),
                raw: data.output,
            };
        },
    },
});
