import { z } from "zod";
import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zCountry } from "../../schema/common.ts";
import { zJobsBody } from "./schema/inputs.ts";

/** The mirror tightened to what a run can use. `states` and `cities` are the
 *  two ways to name the area; the binding takes exactly one. */
const zBody = zJobsBody.extend({
    country: zCountry.describe(
        "One of us, ca, uk, au, eu. Defaults to us. With eu, each country is " +
            "a region: `states: ['Germany', 'France']`.",
    ).optional(),
    states: zJobsBody.shape.states.unwrap().min(1),
    cities: zJobsBody.shape.cities.unwrap().min(1),
    // MapsData's per-scrape ceiling: it refuses a larger submit, so the
    // estimate is never sized for a scrape that cannot run.
    total_limit: zJobsBody.shape.total_limit.max(50_000).describe(
        "How many leads to scrape, counted in the unit `limit_basis` sets. " +
            "At most 50,000, MapsData's per-scrape ceiling; split a larger " +
            "job.",
    ),
    limit_basis: zJobsBody.shape.limit_basis.describe(
        "What `total_limit` counts. 'emails': the scrape stops once it has " +
            "found `total_limit` leads with an email. 'rows': it stops at " +
            "`total_limit` leads, with or without an email; typically " +
            "around 30% of them carry one. Defaults to 'emails'. Billing is " +
            "the same either way: per email, one CSV row each. Only leads " +
            "with an email are in the CSV.",
    ),
});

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
        displayName: "Scrape Google Maps Leads",
        summary: "Scrape Google Maps businesses with verified emails for a " +
            "category across states or cities, into a CSV.",
        description: "Scrape every Google Maps business in one to three " +
            "categories across whole regions (`states`) or named `cities` " +
            "in the US, Canada, the UK, Australia or the EU (plus Norway, " +
            "Switzerland, Iceland and Liechtenstein), and get a signed link " +
            "to a CSV of the ones with a verified email. One row per email: " +
            "business name, email, phone, address, zip code, website, " +
            "domain, rating, review count, categories, opening hours, " +
            "business status, claimed flag and Google Maps URL. The result " +
            "also has `email_count`, `lead_count`, `stop_reason` and the " +
            "query echo. Each email is its own row (up to 5 per " +
            "business unless `max_emails_per_company` says otherwise), and " +
            "each row is billed. Businesses without an email are " +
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
        categories: ["maps"],
        // The states / cities rule is NOT here: it survives into the compiled
        // input schema as an `anyOf` (clay D13).
        notes: [
            "`include_variants` only widens single-category queries.",
            "Billed per email, one CSV row each: `email_count` in the " +
            "result. Leads without an email are free.",
            "`download_urls.csv` is a link to the CSV file stored at " +
            "MapsData, signed for 24 hours (`download_urls_expire_at`). " +
            "Download the file before the link expires.",
            "Stopping the run asks MapsData to cancel the scrape. MapsData " +
            "finishes the work in hand first, so the run may still deliver " +
            "as many emails as `total_limit` allows. You are billed only for " +
            "emails returned in the CSV, one row each, like a finished run. " +
            "With no CSV to return (no emails yet, the scrape failed, " +
            "MapsData could not build the file, or it was not ready about 40 " +
            "seconds after the stop), the stop is usually free.",
            "A run that outlives the 2-hour budget is stopped the same way; " +
            "size `total_limit` so a job fits it.",
        ],
    },
    request: { method: "POST", path: "/jobs" },
    // Each arm omits the other field, so both together match neither arm of
    // the compiled `anyOf` (clay D13).
    input: {
        schema: {
            body: z.union([
                zBody.omit({ cities: true }),
                zBody.omit({ states: true }),
            ]).describe("Give exactly one of `states` or `cities`."),
        },
    },
    // The submit waits long, because one given up on may have created a job
    // nobody polls. A read a minute is MapsData's own advice
    // (mapsdata.ai/api-lifecycle).
    timeouts: { requestMs: 120_000, runMs: 7_200_000, pollMs: 60_000 },
    lifecycle: {
        start: async ({ data, utils, logger }) => {
            logger.info("submitting mapsdataai job", { url: data.request.url });
            const res = await utils.request({
                headers: {
                    ...data.request.headers,
                    "Idempotency-Key": data.run.runId + ":submit",
                },
                // MapsData's own default depends on the account (newer ones
                // count emails, older ones rows), so the submit always states
                // one. Not a schema default: an `anyOf` never applies those.
                body: { limit_basis: "emails", ...data.input.body },
            });
            if (res.status < 200 || res.status >= 300) {
                // gate rejection (400 bad category / region, 402 allowance
                // spent, 409 queue full, 429 rate limit) — DATA, zero usage
                const code = utils.json.optionalGet(res.body, "$.error.code");
                return {
                    kind: "COMPLETED",
                    // the platform's account refused (change design D7)
                    ...(res.status === 403 &&
                            (code === "org_cancelled" || code === "org_blocked")
                        ? { httpStatus: 402, providerHttpStatus: 403 }
                        : { httpStatus: res.status }),
                    output: res.body,
                };
            }
            const requested = data.input.body.total_limit;
            const granted = utils.json.optionalGet(res.body, "$.total_limit");
            if (typeof granted === "number" && granted < requested) {
                // The platform's account has less left than the caller asked
                // for: the operator's to top up, so it goes to the log.
                logger.warn("mapsdataai scrape cut to the account allowance", {
                    requested,
                    granted,
                });
            }
            if (data.input.body.dry_run === true) {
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
            // Only the submit's answer carries them: kept for the output.
            const warnings = utils.json.optionalGet(res.body, "$.warnings");
            return {
                kind: "RUNNING",
                state: {
                    externalRunId: jobId,
                    ...(Array.isArray(warnings) && warnings.length > 0
                        ? { data: { warnings } }
                        : {}),
                },
            };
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
            const res = await utils.http({
                method: "GET",
                url: jobUrl,
                requestMs: 30_000,
            }).catch((error) => {
                // Only a call that failed in transit: a throw here would
                // end the run with nobody watching the scrape.
                if (error?.retriable === true) return undefined;
                throw error;
            });
            if (
                res === undefined || res.status === 408 ||
                res.status === 425 || res.status === 429 || res.status >= 500
            ) {
                // The status LOOKUP failed, not the scrape, which keeps
                // running and keeps delivering leads. Read again; bounded by
                // runMs.
                logger.warn("mapsdataai status lookup transient", {
                    jobId,
                    status: res?.status ?? 0,
                });
                return { kind: "RUNNING" };
            }
            if (res.status < 200 || res.status >= 300) {
                const code = utils.json.optionalGet(res.body, "$.error.code");
                return {
                    kind: "COMPLETED",
                    // the platform's account refused (change design D7)
                    ...(res.status === 403 &&
                            (code === "org_cancelled" || code === "org_blocked")
                        ? { httpStatus: 402, providerHttpStatus: 403 }
                        : { httpStatus: res.status }),
                    output: res.body,
                };
            }
            const status = utils.json.optionalGet(res.body, "$.status");
            if (
                status !== "completed" && status !== "failed" &&
                status !== "cancelled"
            ) {
                if (
                    status !== "queued" && status !== "running" &&
                    status !== "cancelling"
                ) {
                    // Not known to have ended, so not treated as ended.
                    logger.warn("mapsdataai job status unknown", {
                        jobId,
                        status: String(status),
                    });
                }
                return { kind: "RUNNING" };
            }
            if (status !== "completed") {
                // The scrape ended without a deliverable. Shaped like
                // MapsData's own error envelope so the provider fromError
                // reads it.
                const reason = utils.json.optionalGet(
                    res.body,
                    "$.error_message",
                );
                logger.warn("mapsdataai job did not complete", {
                    jobId,
                    status,
                });
                return {
                    kind: "COMPLETED",
                    httpStatus: 500,
                    providerHttpStatus: 200,
                    output: {
                        error: {
                            code: "job_" + status,
                            message: typeof reason === "string" &&
                                    reason !== ""
                                ? reason
                                : "The scrape ended " + status + ".",
                        },
                    },
                };
            }
            const job = res.body;
            const count = utils.json.optionalGet(job, "$.email_count");
            const emailCount = typeof count === "number" &&
                    Number.isInteger(count) && count >= 0
                ? count
                : undefined;
            if (emailCount === undefined) {
                // Nothing to bill on: the job is returned and bills 0.
                logger.warn("mapsdataai job without a readable email_count", {
                    jobId,
                    emailCount: String(count),
                });
                return { kind: "COMPLETED", httpStatus: 200, output: job };
            }
            const exportError = utils.json.optionalGet(job, "$.export_error");
            if (
                emailCount > 0 &&
                (utils.json.optionalGet(job, "$.downloads.csv") !== true ||
                    (exportError !== undefined && exportError !== null))
            ) {
                // MapsData counted emails but has no file for them, or says
                // its export failed (`export_error`). It reports `completed`
                // only once its files are uploaded or never will be, so
                // waiting cannot help. Settling `email_count` here would bill
                // emails the caller never receives: synthesize an error
                // instead, which the engine settles at zero.
                logger.error("mapsdataai job finished without its CSV", {
                    jobId,
                    emailCount,
                    exportError: exportError ?? null,
                });
                return {
                    kind: "COMPLETED",
                    httpStatus: 500,
                    providerHttpStatus: 200,
                    output: {
                        error: {
                            code: "export_failed",
                            message: "The scrape finished but its CSV file " +
                                "could not be built. Run mapsdataai#jobs " +
                                "again.",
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
                // caller's only way to the link, so read again.
                logger.warn("mapsdataai job finished without a link", {
                    jobId,
                });
                return { kind: "RUNNING" };
            }
            return { kind: "COMPLETED", httpStatus: 200, output: job };
        },
        /**
         * Cancel the job, read it until it ends, and settle what it delivered
         * (change design D5). MapsData bills a cancelled scrape for the
         * emails it delivered, so the caller pays for them and gets the CSV.
         * A job that ended with no CSV to hand over answers nothing: the run
         * is stopped, and free. Nine reads, 5 s apart: one in every round,
         * the last of them 40 s of waiting after the stop.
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
            for (let attempt = 0; attempt < 9; attempt++) {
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
                    if (status === "failed") {
                        logger.warn("mapsdataai stopped job failed", { jobId });
                        return;
                    }
                    const count = utils.json.optionalGet(job, "$.email_count");
                    const emailCount = typeof count === "number" &&
                            Number.isInteger(count) && count >= 0
                        ? count
                        : undefined;
                    if (emailCount === undefined) {
                        logger.warn(
                            "mapsdataai job without a readable email_count",
                            { jobId, emailCount: String(count) },
                        );
                    }
                    if (emailCount === undefined || emailCount === 0) {
                        // Nothing to bill. Our cancel leaves nothing to hand
                        // over either; a job that finished first is returned.
                        if (status === "cancelled") return;
                        return {
                            kind: "COMPLETED",
                            httpStatus: 200,
                            output: job,
                        };
                    }
                    const exportError = utils.json.optionalGet(
                        job,
                        "$.export_error",
                    );
                    if (
                        utils.json.optionalGet(job, "$.downloads.csv") !==
                            true ||
                        (exportError !== undefined && exportError !== null)
                    ) {
                        logger.error(
                            "mapsdataai job finished without its CSV",
                            {
                                jobId,
                                emailCount,
                                exportError: exportError ?? null,
                            },
                        );
                        return;
                    }
                    // A file without a link yet: the next read signs again.
                    if (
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
            label: "emails delivered",
            /** $1.90 per 1,000 leads with emails (provider.ts). */
            consumes: { credit: "default", amount: 0.0019 },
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
         *  email. A dry run's plan has none, and one that is not a whole
         *  number cannot be billed on: both count nothing. */
        evidence: ({ data, utils }) => {
            const count = utils.json.optionalGet(data.output, "$.email_count");
            return {
                counts: {
                    "RESULT": typeof count === "number" &&
                            Number.isInteger(count) && count >= 0
                        ? count
                        : 0,
                },
            };
        },
    },
    output: {
        /** The job (or a dry run's plan) as the caller sees it (change
         *  design D3). The emails-only CSV is the one link kept: the others
         *  hold rows the run did not bill. The job id, the per-format file
         *  flags and the limits are dropped: they describe the platform's
         *  shared account, such as how much allowance it has left, not the
         *  caller's result. A scrape that ended at that allowance says so in
         *  the log instead. The submit's `warnings` come back: MapsData
         *  sends them once, and no later read repeats them. */
        fromResponse: ({ data, utils, logger }) => {
            const job = data.output;
            if (
                typeof job !== "object" || job === null || Array.isArray(job)
            ) return job;
            if (job.stop_reason === "plan_limit_reached") {
                logger.warn("mapsdataai scrape ended at the account allowance");
            }
            const hidden = [
                "id",
                "downloads",
                "total_limit",
                "requested_total_limit",
                "clamped_to_allowance",
            ];
            const warnings = utils.json.optionalGet(
                data.lifecycle?.state ?? null,
                "$.data.warnings",
            );
            return Object.fromEntries(
                Object.entries({
                    ...job,
                    ...(warnings !== undefined ? { warnings } : {}),
                })
                    .filter(([key, value]) =>
                        !hidden.includes(key) &&
                        !(key === "stop_reason" &&
                            value === "plan_limit_reached")
                    )
                    .map(([key, value]) =>
                        key === "download_urls" && value !== null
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
