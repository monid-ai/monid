import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zCountry } from "../../schema/common.ts";
import { zJobsBody } from "./schema/inputs.ts";

/**
 * `POST /api/v1/jobs` — scrape Google Maps leads for a category and area.
 *
 * ASYNC (design D10/D21). The vendor protocol:
 *   `POST /jobs`             -> 202 Job {id, status: "queued", ...}
 *   `GET  /jobs/{id}`        -> Job {status, progress, email_count,
 *                               download_urls, ...}
 *   `POST /jobs/{id}/cancel` -> cancel
 *
 * A finished Job carries 24-hour signed links to the files MapsData stores,
 * signed again on every read. The file is never fetched here: the caller gets
 * the link to the emails-only CSV, whose rows are exactly the billed ones
 * (change design D2/D3). The lifecycle returns the job as MapsData sent it,
 * billing reads that, and `output.fromResponse` then cuts it down to what the
 * caller may see.
 *
 * A `dry_run: true` submission answers 200 synchronously with the resolved
 * plan and no job; `start` settles it COMPLETED on the spot, and it bills 0
 * (no leads delivered).
 *
 * `Idempotency-Key` is derived from the host-stable run id, so a retried
 * start replays the original job instead of creating a second scrape.
 */
export default defineEndpoint({
    meta: {
        displayName: "MapsData Lead Scrape",
        summary: "Scrape Google Maps businesses with verified emails for a " +
            "category across states or cities, into a CSV.",
        description: "Scrape every Google Maps business in one to three " +
            "categories across whole regions (`states`) or named `cities` " +
            "in the US, Canada, the UK or Australia, and get a signed link " +
            "to a CSV of the ones with a verified email. One row per email: " +
            "business name, email, phone, address, zip code, website, " +
            "domain, rating, review count, categories, opening hours, " +
            "business status, claimed flag and Google Maps URL. The result " +
            "also has `email_count`, `lead_count`, `stop_reason` and the " +
            "query echo. Each email is its own row (up to 5 per " +
            "business unless `max_emails_per_company` says otherwise), and " +
            "each row is one billed lead. Businesses without an email are " +
            "not in the CSV and not billed. `total_limit` is required and is " +
            "the most leads a job returns and bills: by default the scrape " +
            "stops once it has that many leads with an email " +
            "(`limit_basis: emails`), and a sparse area can stop early, " +
            "which `stop_reason` explains. `query` must be a canonical Google " +
            "Maps category: resolve free text with " +
            "mapsdataai#categories/validate and region names with " +
            "mapsdataai#regions before submitting, or send `dry_run: true` to " +
            "check everything for free. A durable job: minutes for a city, " +
            "up to hours for a large state, polled to completion and " +
            "stoppable, but a stopped scrape may still deliver, and bill, " +
            "as many emails as `total_limit` allows. For contacts at " +
            "companies you already know, use a people-enrichment endpoint " +
            "instead.",
        docsUrl: "https://mapsdata.ai/api/v1/openapi.json",
        categories: ["maps"],
        notes: [
            "Pass either `states` or `cities`; at least one is required. " +
            "`include_variants` only widens single-category queries.",
            "Billed per email, one CSV row each: `email_count` in the " +
            "result. Leads without an email are free.",
            "`download_urls.csv` is a link to the CSV file stored at " +
            "MapsData, signed for 24 hours (`download_urls_expire_at`). " +
            "Download the file before the link expires.",
            "Stopping the run asks MapsData to cancel the scrape. MapsData " +
            "finishes the work in hand first, so the run may still deliver " +
            "as many emails as `total_limit` allows. Every email delivered " +
            "is billed, one CSV row each, and returned in the CSV, like a " +
            "finished run. A scrape stopped while still queued is free.",
            "A run that outlives the 2-hour budget is stopped the same way; " +
            "size `total_limit` so a job fits it.",
        ],
    },
    request: { method: "POST", path: "/jobs" },
    input: {
        schema: {
            body: zJobsBody.extend({
                country: zCountry.describe(
                    "One of us, ca, uk, au. The vendor defaults to us.",
                ).optional(),
                // MapsData's per-scrape ceiling: it refuses a larger submit,
                // so the estimate is never sized for a scrape that cannot
                // run.
                total_limit: zJobsBody.shape.total_limit.max(50_000).describe(
                    "How many leads to scrape, counted in the unit " +
                        "`limit_basis` sets. At most 50,000, MapsData's " +
                        "per-scrape ceiling; split a larger job.",
                ),
                // The vendor's own default depends on the account (newer
                // accounts default to emails, older ones to rows), so the
                // binding pins one: the same request then behaves the same
                // whichever account serves it.
                limit_basis: zJobsBody.shape.limit_basis.unwrap().default(
                    "emails",
                ),
            }),
        },
    },
    // long-running job: short submit/poll exchanges, a 2-hour run budget,
    // and a slow cadence because a scrape moves in minutes, not seconds
    timeouts: { requestMs: 30_000, runMs: 7_200_000, pollMs: 30_000 },
    lifecycle: {
        start: async ({ data, utils, logger }) => {
            logger.info("submitting mapsdataai job", { url: data.request.url });
            const res = await utils.request({
                headers: {
                    ...data.request.headers,
                    "Idempotency-Key": data.run.runId + ":submit",
                },
            });
            if (res.status < 200 || res.status >= 300) {
                // gate rejection (400 bad category / region, 402 allowance
                // spent, 409 queue full, 429 rate limit) — DATA, zero usage
                return {
                    kind: "COMPLETED",
                    httpStatus: res.status,
                    output: res.body,
                };
            }
            if (utils.json.optionalGet(res.body, "$.would_create") === true) {
                // dry run: the resolved plan, no job created
                return {
                    kind: "COMPLETED",
                    httpStatus: res.status,
                    output: res.body,
                };
            }
            const jobId = utils.json.optionalGet(res.body, "$.id");
            if (typeof jobId !== "string" || jobId === "") {
                throw new Error("MapsData did not return a job id");
            }
            return { kind: "RUNNING", state: { externalRunId: jobId } };
        },
        poll: async ({ data, utils, logger }) => {
            const jobId = data.lifecycle.state.externalRunId;
            if (jobId === undefined) {
                throw Object.assign(
                    new Error("mapsdataai poll without externalRunId in state"),
                    { retriable: false },
                );
            }
            const jobUrl = data.request.url + "/" + encodeURIComponent(jobId);
            const res = await utils.http({ method: "GET", url: jobUrl })
                .catch((error) => {
                    // Only a call that failed in transit: a throw here would
                    // end the run with nobody watching the scrape.
                    if (error?.retriable === true) return undefined;
                    throw error;
                });
            if (
                res === undefined || res.status === 408 ||
                res.status === 429 || res.status >= 500
            ) {
                // The status LOOKUP failed, not the scrape, which keeps
                // running and keeps delivering leads. Back off; bounded by
                // runMs.
                logger.warn("mapsdataai status lookup transient", {
                    jobId,
                    status: res?.status ?? 0,
                });
                return { kind: "RUNNING", pollAfterMs: 60_000 };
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
                status === "queued" || status === "running" ||
                status === "cancelling"
            ) {
                return { kind: "RUNNING" };
            }
            if (status !== "completed") {
                // failed / cancelled (or a status added later): the scrape
                // ended without a deliverable. Shaped like MapsData's own
                // error envelope so the provider fromError reads it.
                const reason = utils.json.optionalGet(
                    res.body,
                    "$.error_message",
                );
                logger.warn("mapsdataai job did not complete", {
                    jobId,
                    status: String(status),
                });
                return {
                    kind: "COMPLETED",
                    httpStatus: 500,
                    providerHttpStatus: 200,
                    output: {
                        error: {
                            code: "job_" + String(status),
                            message: typeof reason === "string" &&
                                    reason !== ""
                                ? reason
                                : "MapsData job " + String(status),
                        },
                    },
                };
            }
            const job = res.body;
            const emailCount = utils.json.optionalNum(job, "$.email_count") ??
                0;
            const exportError = utils.json.optionalGet(job, "$.export_error");
            if (
                emailCount > 0 &&
                (utils.json.optionalGet(job, "$.downloads.csv") !== true ||
                    typeof exportError === "string")
            ) {
                // MapsData counted emails but has no file for them, or says
                // its export failed (`export_error`). It reports `completed`
                // only once its files are uploaded or never will be, so
                // waiting cannot help. Settling `email_count` here would bill leads
                // the caller never receives: synthesize an error instead,
                // which the engine settles at zero.
                logger.warn("mapsdataai job completed without a file", {
                    jobId,
                    emailCount,
                });
                return {
                    kind: "COMPLETED",
                    httpStatus: 500,
                    providerHttpStatus: 200,
                    output: {
                        error: {
                            code: "export_unavailable",
                            message: typeof exportError === "string" &&
                                    exportError !== ""
                                ? exportError
                                : "MapsData finished the job but produced " +
                                    "no result file",
                        },
                    },
                };
            }
            if (
                emailCount > 0 &&
                typeof utils.json.optionalGet(job, "$.download_urls.csv") !==
                    "string"
            ) {
                // The file is there but MapsData could not sign its link
                // right now. Every read signs again, and this run is the
                // caller's only way to the link, so read again soon.
                logger.warn("mapsdataai job finished without a link", {
                    jobId,
                });
                return { kind: "RUNNING", pollAfterMs: 10_000 };
            }
            return { kind: "COMPLETED", httpStatus: 200, output: job };
        },
        /**
         * Cancel the job, read it until it ends, and settle it as a finished
         * one (change design D5). MapsData bills a cancelled scrape for the
         * emails it delivered, so the caller pays for them and gets the CSV;
         * a job that delivered none settles at zero. The reads are 5 s apart
         * and fill the engine's 120 s sleep budget: 24 of them, one in every
         * round, the last included.
         */
        stop: async ({ data, utils, logger }) => {
            const jobId = data.lifecycle.state.externalRunId;
            if (jobId === undefined) {
                throw Object.assign(
                    new Error("mapsdataai stop without externalRunId in state"),
                    { retriable: false },
                );
            }
            const jobUrl = data.request.url + "/" + encodeURIComponent(jobId);
            let isCancelAnswered = false;
            for (let attempt = 0; attempt < 24; attempt++) {
                if (attempt > 0) await utils.sleep(5_000);
                // A call that fails in transit must not end the stop: a
                // throw here reads as nothing owed, while the job may still
                // deliver and charge. Keep reading, and end UNRESOLVED if it
                // never ends.
                try {
                    if (!isCancelAnswered) {
                        // A lost cancel must not cost the round its read:
                        // the job may have ended, and only a read settles it.
                        const cancel = await utils.http({
                            method: "POST",
                            url: jobUrl + "/cancel",
                            requestMs: 5_000,
                        }).catch(() => undefined);
                        // Sent again only when MapsData could not take it.
                        // A 409 is a job that already ended, and one refused
                        // for another reason ends on its own: read it either
                        // way.
                        isCancelAnswered = cancel !== undefined &&
                            cancel.status < 500 && cancel.status !== 408 &&
                            cancel.status !== 425 && cancel.status !== 429;
                        logger.info("mapsdataai job cancel", {
                            jobId,
                            status: cancel?.status ?? 0,
                        });
                    }
                    const res = await utils.http({
                        method: "GET",
                        url: jobUrl,
                        requestMs: 5_000,
                    });
                    const job = res.body;
                    const status = utils.json.optionalGet(job, "$.status");
                    if (
                        res.status !== 200 ||
                        (status !== "completed" && status !== "cancelled" &&
                            status !== "failed")
                    ) continue;
                    const emailCount =
                        utils.json.optionalNum(job, "$.email_count") ?? 0;
                    const exportError = utils.json.optionalGet(
                        job,
                        "$.export_error",
                    );
                    const hasFile =
                        utils.json.optionalGet(job, "$.downloads.csv") ===
                            true && typeof exportError !== "string";
                    if (status === "failed" || (emailCount > 0 && !hasFile)) {
                        // The poll's two zero-billed endings.
                        const reason = status === "failed"
                            ? utils.json.optionalGet(job, "$.error_message")
                            : exportError;
                        logger.warn("mapsdataai stopped job has no result", {
                            jobId,
                            status,
                            emailCount,
                        });
                        return {
                            kind: "COMPLETED",
                            httpStatus: 500,
                            providerHttpStatus: 200,
                            output: {
                                error: {
                                    code: status === "failed"
                                        ? "job_failed"
                                        : "export_unavailable",
                                    message: typeof reason === "string" &&
                                            reason !== ""
                                        ? reason
                                        : "MapsData ended the job without a " +
                                            "result file",
                                },
                            },
                        };
                    }
                    // A file without a link yet: the next read signs again.
                    if (
                        emailCount > 0 &&
                        typeof utils.json.optionalGet(
                                job,
                                "$.download_urls.csv",
                            ) !== "string"
                    ) continue;
                    return { kind: "COMPLETED", httpStatus: 200, output: job };
                } catch {
                    logger.warn("mapsdataai job stop call failed", {
                        jobId,
                        attempt,
                    });
                }
            }
            return {
                kind: "UNRESOLVED",
                reason: "MapsData job " + jobId +
                    " had not settled after its cancel; it may still charge",
            };
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "leads with a verified email",
            consumes: { credit: "default", amount: 1 },
        },
        /** The vendor trims the delivered list to `total_limit`, and only
         *  rows with an email bill, so `total_limit` is a true ceiling under
         *  either `limit_basis`. A dry run creates nothing and bills
         *  nothing. */
        estimate: ({ data }) => ({
            counts: {
                "RESULT": data.input.body.dry_run === true
                    ? 0
                    : data.input.body.total_limit,
            },
        }),
        /** `email_count` is the figure MapsData bills on: one CSV row per
         *  email. Absent from a dry run's plan, which counts nothing. */
        evidence: ({ data, utils }) => ({
            counts: {
                "RESULT":
                    utils.json.optionalNum(data.output, "$.email_count") ??
                        0,
            },
        }),
    },
    output: {
        /** The job (or a dry run's plan) as the caller sees it (change
         *  design D3). The emails-only CSV is the one link kept: the others
         *  hold rows the run did not bill. The job id, the per-format file
         *  flags and the limits are dropped: they describe the platform's
         *  shared account, such as how much allowance it has left, not the
         *  caller's result. An allowance that cut the scrape short goes to
         *  the log instead. */
        fromResponse: ({ data, utils, logger }) => {
            const job = data.output;
            if (
                typeof job !== "object" || job === null || Array.isArray(job)
            ) return job;
            const requested = data.input.body.total_limit;
            if (
                (typeof job.total_limit === "number" &&
                    job.total_limit < requested) ||
                job.stop_reason === "plan_limit_reached"
            ) {
                logger.warn("mapsdataai scrape cut to the account allowance", {
                    requested,
                    granted: job.total_limit,
                });
            }
            const hidden = [
                "id",
                "downloads",
                "total_limit",
                "requested_total_limit",
                "clamped_to_allowance",
            ];
            return Object.fromEntries(
                Object.entries(job)
                    .filter(([key, value]) =>
                        !hidden.includes(key) &&
                        !(key === "stop_reason" &&
                            value === "plan_limit_reached")
                    )
                    .map(([key, value]) =>
                        key === "download_urls"
                            ? [key, {
                                csv: utils.json.optionalGet(value, "$.csv") ??
                                    null,
                            }]
                            : [key, value]
                    ),
            );
        },
    },
});
