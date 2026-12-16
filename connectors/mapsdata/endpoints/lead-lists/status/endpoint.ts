import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zLeadListPathParams } from "../../../schema/job.ts";

export default defineEndpoint({
    meta: {
        displayName: "Get Mapsdata Job Status",
        summary: "Read the state, counts, and settled usage of a Mapsdata job.",
        description: "Read a business discovery or supplied-enrichment job. " +
            "The snapshot includes lifecycle status, businesses returned, " +
            "contacts enriched, settled Business Discoveries, settled " +
            "enrichment charges, errors, and timestamps. For a Usage-Based " +
            "account, credits_charged is the full job charge in hundredths of " +
            "a US cent. Reading a job is free.",
        docsUrl:
            "https://api.mapsdata.io/docs#/public-api/lead_list_status_api_v1_lead_lists__lead_list_id__get",
        categories: ["maps", "company-enrichment", "people-enrichment"],
    },
    endpoint: "/lead-lists/{lead_list_id}",
    request: { method: "GET", path: "/lead-lists/{lead_list_id}" },
    input: { schema: { pathParams: zLeadListPathParams } },
    usage: {
        model: { kind: UsageModelKind.FREE },
        consolidate: ({ data }) => ({ credits: {}, output: data.output }),
    },
});
