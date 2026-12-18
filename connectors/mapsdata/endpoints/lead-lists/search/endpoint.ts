import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zBillingModel } from "../../../schema/billing.ts";
import { mapsdataJobLifecycle } from "../../../schema/lifecycle.ts";
import { zMapsdataSearchBody } from "./schema/search.ts";

export default defineEndpoint({
    meta: {
        displayName: "Mapsdata Business Search",
        summary:
            "Search multiple Google Maps categories and locations, with optional contact enrichment.",
        description:
            "Search selected cities, regions, and countries in one deduplicated lead list. " +
            "Use mapsdata#categories and mapsdata#businesses/search/locations for IDs. " +
            "A discovery-only job bills only for returned businesses. Contact enrichment bills for successful finds.",
        docsUrl: "https://www.mapsdata.io/docs/endpoints/create-search",
        categories: ["maps", "company-enrichment", "people-enrichment"],
        notes: [
            "Use mapsdata#account to check the plan and match billing_model. Keep the account's billing model stable while the job runs.",
            "Set max_results to at least 100 and allow one result per planned category and city pair. Use distinct location IDs for inclusion and exclusion.",
            "For contact enrichment, select at least one contact type. Direct owner phones are available in the US and Canada.",
            "Read the job and its paginated results for free via the lead-list endpoints. For an unsuccessful job, read its vendor status for any partial charges.",
        ],
    },
    request: { method: "POST", path: "/businesses/search" },
    input: {
        schema: {
            body: zMapsdataSearchBody.extend({
                max_results: zMapsdataSearchBody.shape.max_results.unwrap()
                    .default(100),
                enrich_contacts: zMapsdataSearchBody.shape.enrich_contacts
                    .unwrap().default(true),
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
                discovery: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "businesses returned",
                    consumes: { credit: "discoveries", amount: 1 },
                },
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
            const { max_results, enrich_contacts, enrichment_options } =
                data.input.body;
            const business = enrich_contacts &&
                (enrichment_options?.business_emails ?? true);
            const named = enrich_contacts &&
                (enrichment_options?.owner_emails ?? true);
            const phone = enrich_contacts &&
                (enrichment_options?.owner_phones ?? false);
            if (data.input.body.billing_model === "usage") {
                const perBusiness = 7 + (enrich_contacts ? 40 : 0) +
                    (business ? 40 : 0) + (named ? 150 : 0) + (phone ? 300 : 0);
                return { counts: { usage_units: max_results * perBusiness } };
            }
            const perBusiness = (named ? 2 : business ? 1 : 0) +
                (phone ? 5 : 0);
            return {
                counts: {
                    discovery: max_results,
                    ...(perBusiness > 0
                        ? { contact: max_results * perBusiness }
                        : {}),
                },
            };
        },
        evidence: ({ data, utils }) => {
            const charged =
                utils.json.optionalNum(data.output, "$.credits_charged") ?? 0;
            if (
                utils.json.optionalGet(data.output, "$.billing_model") ===
                    "usage"
            ) {
                return { counts: { usage_units: charged } };
            }
            const discoveries =
                utils.json.optionalNum(data.output, "$.discoveries_charged") ??
                    0;
            return {
                counts: {
                    discovery: discoveries,
                    ...(charged > 0 ? { contact: charged } : {}),
                },
            };
        },
    },
});
