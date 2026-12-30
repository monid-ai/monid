import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zTelnyxFaxBody, zTelnyxFaxCredentials } from "./schema/inputs.ts";

/**
 * Telnyx /faxes: a link to a document and a fax number in, a delivered fax
 * out.
 *
 * ASYNC: `lifecycle.start` submits, `lifecycle.poll` reads
 * `GET /faxes/{id}` until `delivered` or `failed`, `lifecycle.stop` cancels.
 *
 * SENDER: Telnyx sends from a fax application and a number on the account.
 * A caller cannot know either, so both are operator credentials and
 * `auth.inject` adds them to the submit. The other Telnyx endpoints keep
 * the provider's one-key credentials.
 *
 * BILLING: a page charge plus the outbound call minutes. Pages are $0.007
 * each (pricing API product `fax-api`), minutes $0.005 in most of the US
 * (product `elastic-sip-outbound`), both read 2026-12-30. The minute rate
 * depends on the number dialed, up to $0.181 in some US areas, and nothing
 * in the fax says which applied. So once a fax is delivered the poll reads
 * Telnyx's own detail records for it, the page record and the call record,
 * and `usage.consolidate` settles on their summed `cost`. If the records
 * are still missing after 20 reads (about 5 minutes), the run settles on
 * `page_count` and `call_duration` at the two list rates.
 *
 * `page_count` and `call_duration` are not in the public spec's response
 * schema; the live service returns both on a delivered fax (checked
 * 2026-12-30). A delivered fax without them fails the run.
 *
 * UNVERIFIED: whether Telnyx charges for a fax that fails after the call
 * connects. A failed fax settles as an error, which bills nothing here.
 * UNVERIFIED: the cancel call, taken from the spec and not run live.
 */
export default defineEndpoint({
    meta: {
        displayName: "Telnyx Send Fax",
        summary: "Send a document to a US or Canadian fax number and wait " +
            "for delivery.",
        description: "Give a public link to a document (PDF, Word, TIFF, " +
            "JPEG, PNG, RTF or text) and a US or Canadian fax number. " +
            "Telnyx renders the pages, dials the number and transmits. The " +
            "run ends when the receiving machine confirms the fax, and the " +
            "output has the `page_count` and `call_duration` in seconds. " +
            "A fax that is not delivered ends as an error that names the " +
            "reason, such as `user_busy` or `receiver_no_answer`. Faxes go " +
            "out from a shared number, so do not expect replies to it.",
        docsUrl:
            "https://developers.telnyx.com/docs/programmable-fax/send-a-fax-api",
        categories: ["fax"],
        notes: [
            "Billed per page sent plus the phone call, in whole minutes. " +
            "The call rate depends on the destination, and the final charge " +
            "is the one Telnyx records for the fax.",
            "The hold starts at 10 pages and 10 minutes and grows while a " +
            "long fax is sending.",
            "A fax that fails bills nothing.",
            "A fax cannot be recalled once pages have arrived. Stopping the " +
            "run cancels a fax that is queued or still sending.",
            "Each run sends a new fax: retrying a run that already " +
            "delivered sends the document again.",
        ],
    },
    auth: {
        credentials: zTelnyxFaxCredentials,
        /** Bearer key on every call; the sender only on the submit, the
         *  one call whose body carries `media_url`. */
        inject: ({ data }) => {
            const { request, params } = data;
            const body = request.body;
            const submit = body !== null && typeof body === "object" &&
                !Array.isArray(body) && "media_url" in body;
            return {
                ...request,
                headers: {
                    ...request.headers,
                    Authorization: `Bearer ${params.apiKey}`,
                },
                ...(submit
                    ? {
                        body: {
                            ...body,
                            connection_id: params.faxConnectionId,
                            from: params.faxFrom,
                        },
                    }
                    : {}),
            };
        },
    },
    request: { method: "POST", path: "/faxes" },
    input: { schema: { body: zTelnyxFaxBody } },
    // 3 hours is room for a 350-page fax at about 30 s a page
    timeouts: { requestMs: 30_000, runMs: 10_800_000, pollMs: 5_000 },
    lifecycle: {
        start: async ({ utils, logger }) => {
            // The API takes no idempotency key. A submit lost in transit,
            // or a 2xx without an id, may still have queued a fax, so it
            // settles as a 502 here: a thrown transport failure is
            // retriable, and a retry could send the document twice.
            const unusable = (providerStatus?: number) => ({
                kind: "COMPLETED" as const,
                httpStatus: 502,
                ...(providerStatus === undefined
                    ? {}
                    : { providerHttpStatus: providerStatus }),
                output: {
                    error: {
                        message: "Telnyx did not confirm the fax. It may " +
                            "still have been sent.",
                    },
                },
            });
            const res = await utils.request().catch((error) => {
                if (error?.retriable === true) return undefined;
                throw error;
            });
            if (res === undefined) {
                logger.error("telnyx fax submit got no answer", {});
                return unusable();
            }
            if (res.status < 200 || res.status >= 300) {
                return {
                    kind: "COMPLETED",
                    httpStatus: res.status,
                    output: res.body,
                };
            }
            const faxId = utils.json.optionalGet(res.body, "$.data.id");
            if (typeof faxId !== "string" || faxId === "") {
                logger.error("telnyx fax submit returned no id", {
                    status: res.status,
                });
                return unusable(res.status);
            }
            return {
                kind: "RUNNING",
                state: { externalRunId: faxId, stage: "queued" },
            };
        },
        poll: async ({ data, utils, logger }) => {
            const { externalRunId: faxId, data: carried } =
                data.lifecycle.state;
            if (faxId === undefined) {
                throw Object.assign(
                    new Error("telnyx fax poll without externalRunId"),
                    { retriable: false },
                );
            }
            // A read that fails says nothing about the fax: undefined
            // means "try again later", and runMs bounds it.
            const read = async (
                url: string,
                queryParams?: Record<string, string>,
            ) => {
                const res = await utils.http({
                    method: "GET",
                    url,
                    ...(queryParams === undefined ? {} : { queryParams }),
                }).catch((error) => {
                    if (error?.retriable === true) return undefined;
                    throw error;
                });
                return res === undefined || res.status >= 500 ||
                        [408, 425, 429].includes(res.status)
                    ? undefined
                    : res;
            };
            const res = await read(
                data.request.url + "/" + encodeURIComponent(faxId),
            );
            if (res === undefined) {
                logger.warn("telnyx fax status read failed", { faxId });
                return { kind: "RUNNING", pollAfterMs: 15_000 };
            }
            if (res.status < 200 || res.status >= 300) {
                return {
                    kind: "COMPLETED",
                    httpStatus: res.status,
                    output: res.body,
                };
            }
            const get = (path: string) =>
                utils.json.optionalGet(res.body, path);
            const status = get("$.data.status");
            if (status === "failed") {
                const reason = get("$.data.failure_reason");
                return {
                    kind: "COMPLETED",
                    httpStatus: 500,
                    providerHttpStatus: res.status,
                    output: {
                        error: {
                            message: "Fax not delivered: " +
                                (typeof reason === "string" && reason !== ""
                                    ? reason
                                    : "no reason given"),
                        },
                    },
                };
            }
            if (status !== "delivered") {
                return {
                    kind: "RUNNING",
                    state: {
                        externalRunId: faxId,
                        ...(typeof status === "string"
                            ? { stage: status }
                            : {}),
                    },
                };
            }

            // Delivered. The charge is on two detail records that share a
            // session id: `fax` (pages) and `sip-trunking` (minutes).
            const records = data.request.url.replace(
                /\/faxes$/,
                "/detail_records",
            );
            const costOf = (
                rows: unknown,
            ): number | undefined => {
                if (!Array.isArray(rows) || rows.length === 0) {
                    return undefined;
                }
                let sum = 0;
                for (const row of rows) {
                    const cost = typeof row?.cost === "string" &&
                            row.cost !== "" && row.currency === "USD"
                        ? Number(row.cost)
                        : -1;
                    if (!(cost >= 0)) return undefined;
                    sum += cost;
                }
                return sum;
            };
            const pages = await read(records, {
                "filter[record_type]": "fax",
                "filter[fax_api_id]": faxId,
            });
            const pageRows = pages === undefined
                ? undefined
                : utils.json.optionalGet(pages.body, "$.data");
            const pageCost = costOf(pageRows);
            const session = pages === undefined
                ? undefined
                : utils.json.optionalGet(
                    pages.body,
                    "$.data[0].telnyx_session_id",
                );
            const minutes = pageCost === undefined ||
                    typeof session !== "string" || session === ""
                ? undefined
                : await read(records, {
                    "filter[record_type]": "sip-trunking",
                    "filter[telnyx_session_id]": session,
                });
            const minuteCost = minutes === undefined
                ? undefined
                : costOf(utils.json.optionalGet(minutes.body, "$.data"));
            if (pageCost !== undefined && minuteCost !== undefined) {
                const settled: Record<string, number> = {
                    cost: pageCost + minuteCost,
                };
                return {
                    kind: "COMPLETED",
                    httpStatus: 200,
                    output: res.body,
                    state: {
                        externalRunId: faxId,
                        stage: "delivered",
                        data: settled,
                    },
                };
            }
            const reads = 1 +
                (carried === undefined
                    ? 0
                    : utils.json.optionalNum(carried, "$.recordReads") ?? 0);
            if (reads < 20) {
                const waiting: Record<string, number> = { recordReads: reads };
                return {
                    kind: "RUNNING",
                    state: {
                        externalRunId: faxId,
                        stage: "delivered",
                        data: waiting,
                    },
                    pollAfterMs: 15_000,
                };
            }
            logger.warn("telnyx fax has no cost records, using list rates", {
                faxId,
            });
            return {
                kind: "COMPLETED",
                httpStatus: 200,
                output: res.body,
                state: { externalRunId: faxId, stage: "delivered" },
            };
        },
        /** Cancel, then watch the fax settle. One that was delivered before
         *  the cancel landed settles at the list rates. */
        stop: async ({ data, utils, logger }) => {
            const faxId = data.lifecycle.state.externalRunId;
            if (faxId === undefined) return;
            const url = data.request.url + "/" + encodeURIComponent(faxId);
            const cancel = await utils.http({
                method: "POST",
                url: url + "/actions/cancel",
            });
            // a refusal usually means the fax already ended, so read on
            logger.info("telnyx fax cancel requested", {
                faxId,
                status: cancel.status,
            });
            for (let attempt = 0; attempt < 10; attempt++) {
                const res = await utils.http({ method: "GET", url });
                const status = utils.json.optionalGet(
                    res.body,
                    "$.data.status",
                );
                if (status === "delivered") {
                    return {
                        kind: "COMPLETED",
                        httpStatus: 200,
                        output: res.body,
                        state: { externalRunId: faxId, stage: "delivered" },
                    };
                }
                if (status === "failed") {
                    return {
                        kind: "COMPLETED",
                        httpStatus: 500,
                        providerHttpStatus: res.status,
                        output: { error: { message: "Fax canceled" } },
                    };
                }
                await utils.sleep(3_000);
            }
            return {
                kind: "UNRESOLVED",
                reason: "fax still in progress after the cancel, HTTP " +
                    cancel.status,
                state: { externalRunId: faxId },
            };
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                pages: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.PAGE,
                    label: "fax pages",
                    description: "pages the receiving machine accepted",
                    consumes: { credit: "default", amount: 0.007 },
                },
                call: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.SECOND,
                    every: 60,
                    label: "fax call time",
                    description: "outbound call time, in whole minutes, at " +
                        "the rate for most US numbers; the final charge " +
                        "uses the destination's rate",
                    consumes: { credit: "default", amount: 0.005 },
                },
            },
        },
        /** Neither the page count nor the call length is known before the
         *  run. The hold opens at 10 pages and 10 minutes ($0.12) and grows
         *  with the clock, a page per 6 s. The one page timed live took
         *  23 s of call. */
        estimate: ({ data }) => {
            const seconds = Math.ceil((data.elapsedMs ?? 0) / 1000);
            return {
                counts: {
                    pages: Math.min(350, Math.max(10, Math.ceil(seconds / 6))),
                    call: Math.max(600, seconds),
                },
            };
        },
        updateEstimateEveryMs: 60_000,
        evidence: ({ data, utils }) => {
            const pages = utils.json.num(data.output, "$.data.page_count");
            const call = utils.json.num(data.output, "$.data.call_duration");
            if (!(pages > 0) || !(call > 0)) {
                throw new Error("telnyx fax delivered without pages or time");
            }
            return { counts: { pages, call } };
        },
        /** The two detail records' cost, when the poll found both. */
        consolidate: ({ data, utils }) => {
            const cost = utils.json.optionalGet(
                data.lifecycle?.state ?? null,
                "$.data.cost",
            );
            return {
                credits: {
                    ...(typeof cost === "number" ? { default: cost } : {}),
                },
            };
        },
    },
    output: {
        /** The fax record without the operator's application id and
         *  webhook addresses. */
        fromResponse: ({ data, utils }) => {
            const fax = utils.json.get(data.output, "$.data");
            if (fax === null || typeof fax !== "object" || Array.isArray(fax)) {
                return data.output;
            }
            return Object.fromEntries(
                Object.entries(fax).filter(([key]) =>
                    ![
                        "connection_id",
                        "webhook_url",
                        "webhook_failover_url",
                    ].includes(key)
                ),
            );
        },
    },
});
