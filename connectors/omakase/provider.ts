import { defineProvider, presets } from "@shared/core";

/**
 * Omakase (TechHub Inc.) — Japanese company search, company profiles, and
 * the shared mailboxes companies publish. The schemas mirror the published
 * OpenAPI document. Every fixture is synthetic on purpose, so that no real
 * company data enters this repository; the live tests check the real API.
 */
export default defineProvider({
    name: "omakase",
    meta: {
        displayName: "Omakase",
        summary: "Japanese company search, profiles, and shared company " +
            "mailboxes.",
        description: "Omakase, by TechHub Inc. — data on companies in " +
            "Japan for agents: search companies by name, prefecture, and " +
            "industry, read one company's profile, and list its " +
            "representative and department mailboxes. No personal " +
            "addresses and no personal names. Company names and addresses " +
            "are in Japanese.",
        homepageUrl: "https://www.omakasebiz.jp",
        docsUrl: "https://customers.omakasebiz.jp/developers",
        categories: ["company-enrichment"],
        notes: [
            "The charge is the provider's own credits_used. Every read is " +
            "charged, including a repeat of the same company or address. " +
            "Errors are free.",
            "When the balance is too low the answer is 402: results are " +
            "never cut down to fit it.",
            "Omakase limits each key to 15 requests per second and 500 per " +
            "minute, and searches to 60 per minute and 10,000 per day. " +
            "Over the limit the answer is 429.",
        ],
    },
    auth: { inject: presets.auth.bearer() },
    request: {
        baseUrl: "https://customers.omakasebiz.jp/api/data/v1",
        // Deno's fetch sends a request again when a REUSED HTTP/1.1
        // connection closes with no response, and Omakase charges both.
        // On every endpoint: a search that kept its connection open would
        // hand it to the next paid read.
        headers: { Connection: "close" },
    },
    // Omakase documents no latency: a margin, not a vendor figure
    timeouts: { requestMs: 30_000, runMs: 30_000 },
    usage: {
        /** One pool, in the vendor's own credits. */
        credits: { default: { label: "Omakase credits" } },
        /** Every 200 carries `credits_used`, the actual charge: claim it and
         *  strip it. Monid's relay key pays for every read; a standard key
         *  gets repeat reads free, so 0 is a real answer. The engine prunes
         *  a 0 claim and falls back to the counts, so each metered
         *  endpoint's `evidence` reads the same field and never counts
         *  items. */
        consolidate: ({ data, utils }) => {
            const { rest } = utils.json.pluck(
                data.output,
                "$.credits_used",
            );
            const used = utils.json.optionalNum(data.output, "$.credits_used");
            return {
                credits: { ...(used !== undefined ? { default: used } : {}) },
                output: rest,
            };
        },
    },
    output: {
        /** `{error: {code, message}}` → `{message, error_code?, raw}`. */
        fromError: ({ data, utils }) => {
            const message = utils.json.optionalGet(
                data.output,
                "$.error.message",
            );
            const code = utils.json.optionalGet(data.output, "$.error.code");
            return {
                message: typeof message === "string" && message !== ""
                    ? message
                    : "Omakase API error",
                ...(typeof code === "string" ? { error_code: code } : {}),
                raw: data.output,
            };
        },
    },
});
