import { defineEndpoint, UsageModelKind } from "@shared/core";
import {
    zLeadListPathParams,
    zResultsQueryParams,
} from "../../../schema/job.ts";

export default defineEndpoint({
    meta: {
        displayName: "Get Mapsdata Job Results",
        summary: "Page through the businesses returned by a Mapsdata job.",
        description:
            "Read one page of available businesses from a running or completed " +
            "discovery or supplied-enrichment job. Results include business " +
            "identity and local fields plus any requested contact data that " +
            "was found. Use `page` and `page_size` for jobs with more than " +
            "500 businesses. Reading stored results is free; the job was " +
            "already settled.",
        docsUrl:
            "https://api.mapsdata.io/docs#/public-api/lead_list_results_api_v1_lead_lists__lead_list_id__results_get",
        categories: ["maps", "company-enrichment", "people-enrichment"],
    },
    endpoint: "/lead-lists/{lead_list_id}/results",
    request: {
        method: "GET",
        path: "/lead-lists/{lead_list_id}/results",
    },
    input: {
        schema: {
            pathParams: zLeadListPathParams,
            queryParams: zResultsQueryParams,
        },
    },
    usage: {
        model: { kind: UsageModelKind.FREE },
        consolidate: ({ data }) => ({ credits: {}, output: data.output }),
    },
});
