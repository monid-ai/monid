import { defineProvider, presets } from "@shared/core";

/**
 * NamingFox (namingfox.com) — domain names written for a product
 * description, each one checked against the domain registry and scored.
 * JSON over HTTPS against `https://api.namingfox.com/v1`, bearer auth with
 * an `nf_live_` key. Reference: https://namingfox.com/docs (OpenAPI 3.1 at
 * https://api.namingfox.com/v1/openapi.json).
 *
 * BILLING — THE RECEIPT SETTLES EVERY RUN. NamingFox meters in its own
 * credits: the submit holds the ceiling (names asked for × the price of the
 * level), and the finished search states what it kept in `credits.used`, the
 * sum of the delivered names' own prices. A name that fills the list from
 * under the asked level costs its own level's price, so the count of names
 * alone does not give the charge. The receipt is therefore the EVIDENCE as
 * well as the claim (the orbit pattern): a pruned zero claim would otherwise
 * fall back to a fold derived from something else, and zero is a real answer
 * here (a search that finds no names costs nothing).
 *
 * RATES appear in one place only, `usage.estimate`, from
 * https://namingfox.com/pricing (checked 2026-12-24): 1 credit a name at
 * `min_score` 7.0, 2 at 7.5, 3 at 8.0, 5 at 8.5, 10 at 9.0.
 *
 * SURFACES NOT IN THIS CONNECTOR, and why:
 *   - `GET /searches/{search_id}`: the lifecycle polls it inside the run.
 *   - `GET /searches`, `GET /account`, `/invoices`: they show or spend the
 *     operator's own account, which every caller of the key shares.
 *   - `GET /packs`: NamingFox's price list.
 */
export default defineProvider({
    name: "namingfox",
    meta: {
        displayName: "NamingFox",
        summary:
            "Domain name ideas for a product description, each checked against the registry and scored.",
        description: "NamingFox finds a domain name for a product, a " +
            "company or a website. From a description in plain words it " +
            "writes name ideas, checks each one against the domain registry, " +
            "drops every name that has a registration record, and scores the " +
            "rest from 1 to 10 with the reasons.",
        homepageUrl: "https://namingfox.com",
        docsUrl: "https://namingfox.com/docs",
        categories: ["domain-names"],
    },
    auth: { inject: presets.auth.bearer() },
    request: { baseUrl: "https://api.namingfox.com/v1" },
    usage: {
        credits: {
            default: {
                label: "NamingFox credits",
                description:
                    "1 credit = 1 name at the standard level; plans from $19 " +
                    "a month for 10 (https://namingfox.com/pricing)",
            },
        },
        evidence: ({ data, utils }) => ({
            counts: { CREDIT: utils.json.num(data.output, "$.credits.used") },
        }),
        consolidate: ({ data, utils }) => {
            const { value, rest } = utils.json.pluck(data.output, "$.credits");
            return {
                credits: { default: utils.json.num(value ?? null, "$.used") },
                output: rest,
            };
        },
    },
    output: {
        /** `{error: {code, message, docs}}`; a failed search is synthesized
         *  into the same shape by the poll. */
        fromError: ({ data, utils }) => {
            const message = utils.json.optionalGet(
                data.output,
                "$.error.message",
            );
            const code = utils.json.optionalGet(data.output, "$.error.code");
            return {
                message: typeof message === "string" && message !== ""
                    ? message
                    : "NamingFox API error",
                ...(typeof code === "string" ? { code } : {}),
                raw: data.output,
            };
        },
    },
});
