import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zBillingModel } from "../../../schema/billing.ts";
import { mapsdataJobLifecycle } from "../../../schema/lifecycle.ts";
import { zMapsdataEnrichmentBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Mapsdata Business Contact Enrichment",
        summary:
            "Find business emails, owner emails, and direct owner phones for supplied businesses.",
        description:
            "Enrich supplied businesses by name and website, Google Maps URL, or Place ID. " +
            "Select contact types and mix businesses from different countries in one job. " +
            "The account is charged for successful finds, and paging through stored results is free.",
        docsUrl: "https://www.mapsdata.io/docs/endpoints/create-enrichment",
        categories: ["company-enrichment", "people-enrichment", "maps"],
        notes: [
            "Use mapsdata#account to check the billing model and max_businesses_per_enrichment. Keep the billing model stable while the job runs.",
            "Name-and-website rows without a Maps identifier need a per-row country, international phone, or job default country. An explicit country_override requires country_code.",
            "At least one contact type must remain selected. Business and owner emails default on, and direct owner phones default off (US and Canada).",
        ],
    },
    request: { method: "POST", path: "/lead-lists/enrich" },
    input: {
        schema: {
            body: zMapsdataEnrichmentBody.extend({
                billing_model: zBillingModel.default("credits"),
            }),
        },
    },
    timeouts: { runMs: 21_600_000, pollMs: 15_000 },
    lifecycle: mapsdataJobLifecycle,
    usage: {
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                contact: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.CREDIT,
                    label: "enrichment credits",
                    consumes: { credit: "enrichment", amount: 1 },
                },
                usage_units: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.CREDIT,
                    label: "hundredths of a US cent",
                    consumes: { credit: "usd", amount: 0.0001 },
                },
            },
        },
        estimate: ({ data }) => {
            const { businesses, options } = data.input.body;
            const business = options?.business_emails ?? true;
            const named = options?.owner_emails ?? true;
            const phone = options?.owner_phones ?? false;
            if (data.input.body.billing_model === "usage") {
                const perBusiness = (business || named || phone ? 40 : 0) +
                    (business ? 40 : 0) + (named ? 150 : 0) + (phone ? 300 : 0);
                return {
                    counts: { usage_units: businesses.length * perBusiness },
                };
            }
            const perBusiness = (named ? 2 : business ? 1 : 0) +
                (phone ? 5 : 0);
            return { counts: { contact: businesses.length * perBusiness } };
        },
        evidence: ({ data, utils }) => {
            const charged =
                utils.json.optionalNum(data.output, "$.credits_charged") ?? 0;
            return {
                counts:
                    utils.json.optionalGet(data.output, "$.billing_model") ===
                            "usage"
                        ? { usage_units: charged }
                        : { contact: charged },
            };
        },
    },
});
