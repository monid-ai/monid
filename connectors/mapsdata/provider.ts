import { defineProvider, presets } from "@shared/core";
import { usageBalance } from "./schema/billing.ts";

/**
 * Mapsdata — local-business discovery and contact enrichment.
 *
 * The account chooses which billing model applies. The job snapshot supplies
 * the settled total, and the submit lifecycle records which unit it represents.
 */
export default defineProvider({
    name: "mapsdata",
    meta: {
        displayName: "Mapsdata (mapsdata.io)",
        summary:
            "Discover local businesses and enrich them with verified company and owner contacts.",
        description:
            "Mapsdata turns multiple business categories and locations into " +
            "structured local-business records, then optionally finds business " +
            "emails, owner emails, and direct owner phone numbers. Discovery " +
            "jobs return Google Maps identity, address, category, website, " +
            "phone, ratings, reviews, and other local-business fields. Supply " +
            "your own business names and websites, Google Maps URLs, or Place " +
            "IDs when you only need contact enrichment. Both operations are " +
            "durable jobs. Discovery is billed per business returned, and " +
            "enrichment is billed only for successful finds. Credit plans " +
            "use separate discovery and enrichment allowances. The Usage-Based " +
            "plan charges both from one prepaid US dollar balance.",
        homepageUrl: "https://mapsdata.io",
        docsUrl: "https://www.mapsdata.io/docs",
        categories: ["maps", "company-enrichment", "people-enrichment"],
        notes: [
            "Business discovery requires at least 100 requested results.",
            "Use mapsdata#account to check the billing model and current limits.",
            "Use an API key from the Mapsdata workspace that owns the jobs and balances you are accessing.",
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
            usd: usageBalance,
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
            if (
                utils.json.optionalGet(data.output, "$.billing_model") ===
                    "usage"
            ) {
                return {
                    credits: enrichment && enrichment > 0
                        ? { usd: enrichment / 10_000 }
                        : {},
                };
            }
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
