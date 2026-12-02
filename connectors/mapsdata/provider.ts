import { defineProvider, presets } from "@shared/core";

/**
 * Mapsdata — local-business discovery and contact enrichment.
 *
 * The API has two independent prepaid balances. Business discovery consumes
 * one discovery for each local business actually returned. Contact enrichment
 * consumes ordinary credits only when a requested contact category is found.
 * Terminal job snapshots report both settled amounts, so the provider claim
 * can reconcile the estimate without inferring cost from the result payload.
 */
export default defineProvider({
    name: "mapsdata",
    meta: {
        displayName: "Mapsdata",
        summary:
            "Discover local businesses and enrich them with verified company and owner contacts.",
        description: "Mapsdata turns a business category and location into " +
            "structured local-business records, then optionally finds business " +
            "emails, owner emails, and direct owner phone numbers. Discovery " +
            "jobs return Google Maps identity, address, category, website, " +
            "phone, ratings, reviews, and other local-business fields. Supply " +
            "your own business names and websites, Google Maps URLs, or Place " +
            "IDs when you only need contact enrichment. Both operations are " +
            "durable jobs and settle on outcomes: discoveries are charged per " +
            "business returned and enrichment credits only when requested " +
            "contact data is found.",
        homepageUrl: "https://mapsdata.io",
        docsUrl: "https://api.mapsdata.io/docs",
        categories: ["maps", "company-enrichment", "people-enrichment"],
        notes: [
            "Business discovery requires at least 100 requested results.",
            "Contact enrichment costs at most 1 credit for business email, " +
            "2 for owner email, and 5 for direct owner phone per business; " +
            "missing requested data is not charged.",
        ],
    },
    auth: { inject: presets.auth.header("X-Api-Key") },
    request: {
        baseUrl: "https://api.mapsdata.io/api/v1",
        headers: { Accept: "application/json" },
    },
    timeouts: { requestMs: 30_000, runMs: 1_800_000, pollMs: 5_000 },
    usage: {
        credits: {
            discoveries: { label: "Business Discoveries" },
            enrichment: { label: "enrichment credits" },
        },
        consolidate: ({ data, utils }) => {
            const credits: Record<string, number> = {};
            const discoveries = utils.json.optionalNum(
                data.output,
                "$.discoveries_charged",
            );
            const enrichment = utils.json.optionalNum(
                data.output,
                "$.credits_charged",
            );
            if (discoveries !== undefined && discoveries > 0) {
                credits.discoveries = discoveries;
            }
            if (enrichment !== undefined && enrichment > 0) {
                credits.enrichment = enrichment;
            }
            return { credits };
        },
    },
    output: {
        fromError: ({ data, utils }) => {
            const detail = utils.json.optionalGet(data.output, "$.detail");
            const message = typeof detail === "string"
                ? detail
                : utils.json.optionalGet(data.output, "$.message");
            return {
                message: typeof message === "string" && message !== ""
                    ? message
                    : "Mapsdata API error",
                raw: data.output,
            };
        },
    },
});
