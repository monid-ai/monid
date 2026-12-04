import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import {
    zEnrichmentOptions,
    zMapsdataEnrichmentBody,
} from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Mapsdata Business Contact Enrichment",
        summary:
            "Find business emails, owner emails, and direct owner phones for supplied businesses.",
        description: "Enrich up to 700 supplied businesses using a business " +
            "name and website, a Google Maps URL, or a Place ID. Select " +
            "business emails, owner emails, direct owner phones, or any " +
            "combination. This is pay-on-find: a business costs at most 1 " +
            "credit for business email, 2 for owner email, and 5 for owner " +
            "phone, and missing requested categories cost nothing. The " +
            "durable result can be paged with `mapsdata#lead-lists/{lead_list_id}/results`.",
        docsUrl:
            "https://api.mapsdata.io/docs#/public-api/create_enrichment_api_v1_lead_lists_enrich_post",
        categories: ["company-enrichment", "people-enrichment", "maps"],
    },
    request: { method: "POST", path: "/lead-lists/enrich" },
    input: {
        schema: {
            body: zMapsdataEnrichmentBody.extend({
                options: zEnrichmentOptions.default({
                    business_emails: true,
                    owner_emails: true,
                    owner_phones: true,
                }),
            }),
        },
    },
    timeouts: { requestMs: 30_000, runMs: 1_800_000, pollMs: 5_000 },
    lifecycle: {
        start: async ({ data, utils }) => {
            const res = await utils.request({
                headers: {
                    ...data.request.headers,
                    "Idempotency-Key": data.run.runId + ":submit",
                },
            });
            if (res.status < 200 || res.status >= 300) {
                return {
                    kind: "COMPLETED",
                    httpStatus: res.status,
                    output: res.body,
                };
            }
            const jobId = utils.json.optionalGet(res.body, "$.lead_list_id");
            if (typeof jobId !== "string" || jobId === "") {
                throw new Error("Mapsdata did not return a lead_list_id");
            }
            return { kind: "RUNNING", state: { externalRunId: jobId } };
        },
        poll: async ({ data, utils, logger }) => {
            const jobId = data.lifecycle.state.externalRunId;
            if (jobId === undefined) {
                throw Object.assign(
                    new Error("Mapsdata poll without externalRunId"),
                    { retriable: false },
                );
            }
            const res = await utils.http({
                method: "GET",
                path: "/api/v1/lead-lists/" + encodeURIComponent(jobId),
            });
            if (res.status === 408 || res.status === 429 || res.status >= 500) {
                logger.warn("Mapsdata status lookup transient", {
                    jobId,
                    status: res.status,
                });
                return { kind: "RUNNING", pollAfterMs: 15_000 };
            }
            if (res.status < 200 || res.status >= 300) {
                return {
                    kind: "COMPLETED",
                    httpStatus: res.status,
                    output: res.body,
                };
            }
            const status = utils.json.optionalGet(res.body, "$.status");
            if (
                status === "queued" || status === "starting" ||
                status === "running" || status === "importing" ||
                status === "enriching" || status === "cancelling" ||
                status === "paused"
            ) {
                return { kind: "RUNNING" };
            }
            if (status === "completed") {
                return {
                    kind: "COMPLETED",
                    httpStatus: 200,
                    output: res.body,
                };
            }
            const error = utils.json.optionalGet(res.body, "$.error");
            return {
                kind: "COMPLETED",
                httpStatus: 500,
                providerHttpStatus: 200,
                output: {
                    detail: typeof error === "string" && error !== ""
                        ? error
                        : "Mapsdata job ended with status " + String(status),
                    status: String(status),
                },
            };
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.CREDIT,
            label: "contact enrichment credits",
            consumes: { credit: "enrichment", amount: 1 },
        },
        estimate: ({ data }) => {
            const options = data.input.body.options;
            const perBusiness = (options.business_emails ? 1 : 0) +
                (options.owner_emails ? 2 : 0) +
                (options.owner_phones ? 5 : 0);
            return {
                counts: {
                    CREDIT: data.input.body.businesses.length * perBusiness,
                },
            };
        },
        evidence: ({ data, utils }) => ({
            counts: {
                CREDIT: utils.json.optionalNum(
                    data.output,
                    "$.credits_charged",
                ) ?? 0,
            },
        }),
    },
});
