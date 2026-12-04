import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zMapsdataSearchBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Mapsdata Business Discovery",
        summary:
            "Discover local businesses by category and location, with optional contact enrichment.",
        description: "Search for local businesses by category and location. " +
            "The durable job returns structured business records with Maps " +
            "identity, address, category, website, public phone, ratings, and " +
            "review data. Set `enrich_contacts` to add business emails, owner " +
            "emails, and direct owner phones. `maxResults` is required and " +
            "caps discovery cost; fewer discoveries are charged when fewer " +
            "businesses are returned. Optional contact data is pay-on-find.",
        docsUrl:
            "https://api.mapsdata.io/docs#/public-api/create_search_api_v1_lead_lists_search_post",
        categories: ["maps", "company-enrichment", "people-enrichment"],
    },
    request: { method: "POST", path: "/lead-lists/search" },
    input: {
        schema: {
            body: zMapsdataSearchBody.extend({
                input: zMapsdataSearchBody.shape.input.extend({
                    language: zMapsdataSearchBody.shape.input.shape.language
                        .unwrap().default("en"),
                    expandNearby: zMapsdataSearchBody.shape.input.shape
                        .expandNearby
                        .unwrap().default(true),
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
                    label: "contact enrichment credits",
                    consumes: { credit: "enrichment", amount: 1 },
                },
            },
        },
        estimate: ({ data }) => ({
            counts: {
                discovery: data.input.body.input.maxResults,
                ...(data.input.body.enrich_contacts
                    ? { contact: data.input.body.input.maxResults * 8 }
                    : {}),
            },
        }),
        evidence: ({ data, utils }) => {
            const discoveries = utils.json.optionalNum(
                data.output,
                "$.discoveries_charged",
            ) ?? 0;
            const contact = utils.json.optionalNum(
                data.output,
                "$.credits_charged",
            ) ?? 0;
            return {
                counts: {
                    discovery: discoveries,
                    ...(contact > 0 ? { contact } : {}),
                },
            };
        },
    },
});
