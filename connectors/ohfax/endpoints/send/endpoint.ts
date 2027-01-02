import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zOhfaxDocumentBody } from "../../schema/inputs.ts";

/** POST /api/v1/quotes, then POST /api/v1/faxes — Send a Fax */
export default defineEndpoint({
    meta: {
        displayName: "Send a Fax",
        summary: "Fax a PDF to a US or Canadian number. $2.00, only if " +
            "delivered.",
        description: "Faxes a PDF of up to 100 pages and returns once it " +
            "is delivered, with the page count, the number of attempts " +
            "and the delivery time. A busy or unanswered line is tried " +
            "again after 10 and then 30 minutes. A fax that can't be " +
            "delivered costs nothing and returns the reason. A sent fax " +
            "can't be recalled: use /quote first to check the number and " +
            "PDF for free.",
        categories: ["fax"],
        notes: [
            "Most faxes finish in minutes. A busy line can take over 40 " +
            "minutes, and a long document takes up to a minute a page.",
        ],
    },
    endpoint: "/send",
    request: { method: "POST", path: "/api/v1/quotes" },
    input: {
        schema: { body: zOhfaxDocumentBody, queryParams: z.strictObject({}) },
    },
    timeouts: { requestMs: 60_000, runMs: 10_800_000, pollMs: 15_000 },
    lifecycle: {
        /** Quotes the fax. Nothing is sent yet, so any failure can end the
         *  run here. */
        start: async ({ utils }) => {
            const res = await utils.request();
            if (res.status !== 200) {
                return {
                    kind: "COMPLETED",
                    httpStatus: res.status,
                    output: res.body,
                };
            }
            return {
                kind: "RUNNING",
                state: {
                    data: { quoteId: utils.json.get(res.body, "$.quote_id") },
                },
                pollAfterMs: 1,
            };
        },
        /**
         * Sends the quoted fax, then follows it. A send whose answer is lost
         * may still have gone out, so the run stays open and the next tick
         * repeats it: Oh Fax returns the same fax for the same
         * `Idempotency-Key`.
         */
        poll: async ({ data, utils }) => {
            const state = data.lifecycle.state;
            const faxId = state.externalRunId;
            const res = await (faxId === undefined
                ? utils.http({
                    method: "POST",
                    path: "/api/v1/faxes",
                    headers: { "Idempotency-Key": data.run.runId },
                    body: {
                        quote_id: utils.json.get(state.data ?? {}, "$.quoteId"),
                    },
                })
                : utils.http({
                    method: "GET",
                    path: "/api/v1/faxes/" + encodeURIComponent(faxId),
                })).catch((error) => {
                    if (error?.retriable === true) return undefined;
                    throw error;
                });
            if (
                res === undefined || res.status === 429 || res.status >= 500 ||
                utils.json.optionalGet(res.body, "$.error.code") ===
                    "idempotent_request_in_flight"
            ) {
                return { kind: "RUNNING" };
            }
            if (res.status >= 300) {
                return {
                    kind: "COMPLETED",
                    httpStatus: res.status,
                    output: res.body,
                };
            }
            const status = utils.json.get(res.body, "$.status");
            if (status === "delivered") {
                return { kind: "COMPLETED", httpStatus: 200, output: res.body };
            }
            if (status === "failed" || status === "refunded") {
                return {
                    kind: "COMPLETED",
                    httpStatus: 422,
                    providerHttpStatus: res.status,
                    output: {
                        error: {
                            code: utils.json.get(res.body, "$.failure_code"),
                            message: utils.json.get(
                                res.body,
                                "$.failure_reason",
                            ),
                        },
                    },
                };
            }
            return {
                kind: "RUNNING",
                state: {
                    externalRunId: String(utils.json.get(res.body, "$.id")),
                },
            };
        },
        /** Oh Fax can't cancel a fax, so one in progress may still be
         *  delivered and charged. */
        stop: ({ data }) =>
            Promise.resolve({
                kind: "UNRESOLVED",
                reason: "fax " +
                    (data.lifecycle.state.externalRunId ?? "not confirmed") +
                    " may still be delivered",
            }),
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "delivered faxes",
            consumes: { credit: "default", amount: 2 },
        },
    },
    output: {
        /** The rest of a fax describes the shared account's payment. */
        fromResponse: ({ data, utils }) =>
            utils.json.pick(data.output, [
                "$.id",
                "$.status",
                "$.to",
                "$.pages",
                "$.attempts",
                "$.submitted_at",
                "$.completed_at",
            ]),
    },
});
