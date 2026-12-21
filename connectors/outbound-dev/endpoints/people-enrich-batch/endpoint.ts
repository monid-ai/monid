import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zEnrichBatchBody } from "./schema/inputs.ts";

/**
 * `POST /people/enrich/batch` — find emails and phone numbers for up to 100
 * people in one background job.
 *
 * ASYNC. The submit answers `202` with the job; the lifecycle reads
 * `GET /v1/jobs/{jobId}` until its `status` leaves `running` (`succeeded`,
 * `failed` or `cancelled`), so one monid run returns every person's result.
 * The read is a path on the doc's own origin, so the engine injects the key.
 * outbound.dev refreshes a job's status at most every 15 seconds, which is
 * the poll cadence.
 *
 * THE SUBMIT CARRIES `Idempotency-Key: {runId}:submit` — the host-stable
 * run id (design D34), so sending it again is the same call to outbound.dev
 * and converges on one job instead of paying for a second (design D2). It
 * starts the job inside the submit and can take two minutes over it, so the
 * submit waits that long, and the doc's own request timeout covers it: a
 * host that sizes each start and poll from the doc must not cut a submit
 * short, which would settle nothing beside the job it started. The reads
 * and the cancel ask for their own 30 seconds.
 *
 * A SUBMIT LEFT UNANSWERED IS SENT AGAIN INSIDE THE RUN. One that fails on
 * outbound.dev's side (`408`, any `5xx` but `503`), is lost in transit, or
 * meets its own earlier attempt (`409 idempotency_in_progress`) may have
 * left a job that runs and charges, and `Engine.run()` sends a start once.
 * So the run stays open with no job id (`stage: "submit"`), and the poll
 * sends the same submit again until an answer names the job: once after a
 * minute, for an answer that was only lost on its way, then every 5
 * minutes, which is how long outbound.dev holds a key after a failure. That
 * is 8 submits at most in the 30-minute budget, each one spending a job
 * start of the organization's limit (10 a minute, 200 a day). A `429` on
 * one sent again waits too. Any other answer ends the run as data: on the
 * first submit it started nothing, a `503` included (outbound.dev answers
 * it only when the start could not be asked for, with no job left running);
 * on one sent again it is the answer to that call alone, and design D2
 * lists what it can leave behind.
 * A run stopped, or out of budget, before any answer named the job is
 * `UNRESOLVED`: a job may be running that it cannot name.
 *
 * ONE READ-RETRY RULE: a read answering `408`, `429` or any `5xx`, or lost
 * in transit, is a lookup that failed while the job keeps running, so it
 * holds the run open. `Retry-After` is in SECONDS; it sets the next tick,
 * clamped to [1s, 120s].
 *
 * A STOPPED RUN CANCELS THE JOB (`POST /v1/jobs/{jobId}/cancel`, sent again
 * while outbound.dev refuses it), then watches it wind down for up to 105
 * seconds: outbound.dev keeps and charges what the job found before it
 * stopped, so the run settles on the `cancelled` job rather than leave that
 * charge unaccounted for. A stop call that fails in transit is caught and
 * the watch goes on, and a job still running, or unread, after the watch
 * is `UNRESOLVED`: a throw would read as nothing owed.
 *
 * BILLING: the job's `units` say how many values it found on each price
 * line (the evidence), and its `chargedUsd` is outbound.dev's own total for
 * them (the claim, lifted out of the payload). A `failed` or `cancelled`
 * job settles the same way: what it found comes back, charged as
 * outbound.dev charged it. A job outbound.dev ended at NO charge counts
 * nothing, whatever `units` it still lists.
 */
export default defineEndpoint({
    meta: {
        displayName: "Enrich People in Bulk",
        summary:
            "Find work emails, phone numbers or both for up to 100 people in one job.",
        description: "Find work emails, phone numbers or both for up to " +
            "100 people in one run. Send `people`, each by LinkedIn URL or " +
            "by name and company, with `find` (`email`, `phone` or " +
            "`email_and_phone`) and `providers` as " +
            "`outbound-dev#people/enrich/email` takes it. Same prices as " +
            "the single lookups, per value found: a person nothing is found " +
            "for costs nothing. The run waits for the whole job and returns " +
            "its `status` (`succeeded`, `failed` or `cancelled`), " +
            "`progress`, `units` (what it found, by price line) and " +
            "`results` in the order the people were sent, each with its " +
            "`index`, `emails`, `phones`, `primaryEmail`, `primaryPhone` " +
            "and `found`, or an `error` when that person was not enriched " +
            "(`person_not_identifiable`, `enrichment_in_progress`, " +
            "`enrichment_failed`, `enrichment_not_run`). `maxSpendUsd` caps what the job can " +
            "cost. For one person, `outbound-dev#people/enrich/email` and " +
            "`outbound-dev#people/enrich/phone` answer in one call.",
        docsUrl:
            "https://docs.outbound.dev/api-reference/enrichment/enrich-people-in-a-batch",
        categories: ["people-enrichment"],
        notes: [
            "Per value found, by who found it: an email $0.02 from " +
            "outbound.dev's own data or $0.05 from a further provider, a " +
            "phone number $0.05 or $0.10. Further providers run only with " +
            '`providers: "waterfall"`.',
            "A person named twice is enriched, and charged, once.",
            "Values a job found are charged even when it fails or is " +
            "cancelled; people it never reached are not.",
        ],
    },
    request: { method: "POST", path: "/people/enrich/batch" },
    input: { schema: { body: zEnrichBatchBody } },
    /** A waterfall job of 100 people takes several minutes. 30 minutes is
     *  the whole-run budget; outbound.dev refreshes a job's status at most
     *  every 15 seconds, so that is the poll cadence. The request timeout
     *  is the submit's 125 seconds and a margin, because the start, and any
     *  poll that sends the submit again, make that call; every other call
     *  states its own 30 seconds. */
    timeouts: { requestMs: 130_000, runMs: 1_800_000, pollMs: 15_000 },
    lifecycle: {
        start: async ({ data, utils, logger }) => {
            const res = await utils.request({
                headers: {
                    ...data.request.headers,
                    "Idempotency-Key": data.run.runId + ":submit",
                },
                // outbound.dev holds for the job and starts it inside this
                // request, waiting up to two minutes for the start.
                requestMs: 125_000,
            }).catch((error) => {
                // Only a call that failed in transit: it may have arrived.
                if (error?.retriable === true) return undefined;
                throw error;
            });
            if (
                res === undefined || res.status === 408 ||
                (res.status >= 500 && res.status !== 503) ||
                (res.status === 409 &&
                    utils.json.optionalGet(res.body, "$.error.code") ===
                        "idempotency_in_progress")
            ) {
                // outbound.dev keeps the job, running, with its hold before
                // it asks for the start, so a submit with no clear answer
                // may have left a job that runs and charges: ending the run
                // here, as data or with a throw, would settle nothing
                // beside it. `Engine.run()` sends a start once, so the poll
                // sends this one again (design D2). outbound.dev never
                // answers 408 itself; one from the path in between says
                // nothing of whether the submit ran. It answers 503 only
                // when the start could not be asked for: no job is left
                // running and the key is freed, so that, like any 4xx,
                // ends the run as data below.
                logger.warn("outbound.dev submit unanswered", {
                    status: res?.status ?? 0,
                });
                return {
                    kind: "RUNNING",
                    pollAfterMs: 60_000,
                    state: { stage: "submit" },
                };
            }
            if (res.status !== 202) {
                return {
                    kind: "COMPLETED",
                    httpStatus: res.status,
                    output: res.body,
                };
            }
            const jobId = utils.json.optionalGet(res.body, "$.id");
            if (typeof jobId !== "string" || jobId === "") {
                throw new Error("outbound.dev did not return a job id");
            }
            logger.info("outbound.dev enrichment job started", { jobId });
            return { kind: "RUNNING", state: { externalRunId: jobId } };
        },
        poll: async ({ data, utils, logger }) => {
            if (data.lifecycle.state.stage === "submit") {
                // The same submit under the same key. A `202` outbound.dev
                // kept is answered again at once. After a failure on its
                // side the key answers 409 until 5 minutes after the first
                // submit arrived; then outbound.dev runs the call again,
                // and the start of the job travels under a key made from
                // this one, so the answer names the one job instead of
                // buying a second.
                const sent = await utils.request({
                    headers: {
                        ...data.request.headers,
                        "Idempotency-Key": data.run.runId + ":submit",
                    },
                    requestMs: 125_000,
                }).catch((error) => {
                    if (error?.retriable === true) return undefined;
                    throw error;
                });
                if (sent?.status === 202) {
                    const found = utils.json.optionalGet(sent.body, "$.id");
                    if (typeof found !== "string" || found === "") {
                        throw new Error("outbound.dev did not return a job id");
                    }
                    logger.info("outbound.dev enrichment job found", {
                        jobId: found,
                    });
                    return { kind: "RUNNING", state: { externalRunId: found } };
                }
                if (
                    sent === undefined || sent.status === 408 ||
                    sent.status === 429 || sent.status >= 500 ||
                    (sent.status === 409 &&
                        utils.json.optionalGet(sent.body, "$.error.code") ===
                            "idempotency_in_progress")
                ) {
                    // Still no answer that names a job, or says there is
                    // none to wait for. Every submit spends a job start of
                    // the organization's limit, so the next one waits out
                    // the 5 minutes outbound.dev holds a key for.
                    logger.warn("outbound.dev submit still unanswered", {
                        status: sent?.status ?? 0,
                    });
                    return { kind: "RUNNING", pollAfterMs: 300_000 };
                }
                // outbound.dev's answer to this call: it started nothing.
                // A 402 also says the key holds no job, since outbound.dev
                // answers a kept job before it holds for another; a 401
                // says nothing of one (design D2, what this does not cover).
                return {
                    kind: "COMPLETED",
                    httpStatus: sent.status,
                    output: sent.body,
                };
            }
            const jobId = data.lifecycle.state.externalRunId;
            if (jobId === undefined) {
                throw Object.assign(
                    new Error("outbound.dev job poll without externalRunId"),
                    { retriable: false },
                );
            }
            const res = await utils.http({
                method: "GET",
                path: "/v1/jobs/" + encodeURIComponent(jobId),
                requestMs: 30_000,
            }).catch((error) => {
                // A read lost in transit: the job keeps running, and a
                // throw here would end the run with nobody watching it.
                if (error?.retriable === true) return undefined;
                throw error;
            });
            if (
                res === undefined || res.status === 408 ||
                res.status === 429 || res.status >= 500
            ) {
                const after = Number(res?.headers["retry-after"]);
                const pollAfterMs = Number.isFinite(after) && after > 0
                    ? Math.min(Math.max(after * 1000, 1_000), 120_000)
                    : 15_000;
                logger.warn("outbound.dev job read transient", {
                    jobId,
                    status: res?.status ?? 0,
                    pollAfterMs,
                });
                return { kind: "RUNNING", pollAfterMs };
            }
            if (res.status < 200 || res.status >= 300) {
                return {
                    kind: "COMPLETED",
                    httpStatus: res.status,
                    output: res.body,
                };
            }
            const status = utils.json.optionalGet(res.body, "$.status");
            if (status === "running") return { kind: "RUNNING" };
            logger.info("outbound.dev enrichment job ended", {
                jobId,
                status: String(status),
            });
            return { kind: "COMPLETED", httpStatus: 200, output: res.body };
        },
        stop: async ({ data, utils, logger }) => {
            const jobId = data.lifecycle.state.externalRunId;
            if (jobId === undefined) {
                if (data.lifecycle.state.stage !== "submit") return;
                // No answer ever named a job, so there is none to cancel or
                // read, and one may be running: void would read as nothing
                // owed.
                return {
                    kind: "UNRESOLVED",
                    reason: "outbound.dev never answered the submit sent " +
                        "with Idempotency-Key " + data.run.runId +
                        ":submit; a job may be running",
                };
            }
            const path = "/v1/jobs/" + encodeURIComponent(jobId);
            // A job still starting refuses its cancel (409 `job_starting`),
            // so the cancel is sent again until it is taken. One that
            // already ended refuses it too, and reads terminal at once; a
            // cancelled one winds down first. Eight reads, 15 s apart.
            let isCancelTaken = false;
            for (let attempt = 0; attempt < 8; attempt++) {
                if (attempt > 0) await utils.sleep(15_000);
                // A call that fails in transit must not end the stop: a
                // throw here reads as nothing owed, while the job may have
                // charged. Keep draining, and end UNRESOLVED if it never
                // reads.
                try {
                    if (!isCancelTaken) {
                        const cancel = await utils.http({
                            method: "POST",
                            path: path + "/cancel",
                            requestMs: 30_000,
                        });
                        isCancelTaken = cancel.status >= 200 &&
                            cancel.status < 300;
                        logger.info("outbound.dev enrichment job cancel", {
                            jobId,
                            status: cancel.status,
                        });
                    }
                    const res = await utils.http({
                        method: "GET",
                        path,
                        requestMs: 30_000,
                    });
                    if (
                        res.status === 200 &&
                        utils.json.optionalGet(res.body, "$.status") !==
                            "running"
                    ) {
                        return {
                            kind: "COMPLETED",
                            httpStatus: 200,
                            output: res.body,
                        };
                    }
                } catch {
                    logger.warn(
                        "outbound.dev enrichment job stop call failed",
                        {
                            jobId,
                            attempt,
                        },
                    );
                }
            }
            return {
                kind: "UNRESOLVED",
                reason: "outbound.dev job " + jobId +
                    " was still running after its cancel",
            };
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                email_found_package: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    consumes: { credit: "default", amount: 0.02 },
                    label: "emails found by the package",
                    description: "work emails outbound.dev's own data found",
                },
                email_found_waterfall: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    consumes: { credit: "default", amount: 0.05 },
                    label: "emails found by the waterfall",
                    description: "work emails a further provider found",
                },
                phone_found_package: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    consumes: { credit: "default", amount: 0.05 },
                    label: "phones found by the package",
                    description: "phone numbers outbound.dev's own data found",
                },
                phone_found_waterfall: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    consumes: { credit: "default", amount: 0.1 },
                    label: "phones found by the waterfall",
                    description: "phone numbers a further provider found",
                },
            },
        },
        /** Every person found on every kind asked, at the dearest line the
         *  request can reach: what outbound.dev itself holds when the job
         *  starts. `find` defaults to `email`, `providers` to `package`. */
        estimate: ({ data }) => {
            const people = data.input.body.people.length;
            const find = data.input.body.find;
            const emails = find === "phone" ? 0 : people;
            const phones = find === "phone" || find === "email_and_phone"
                ? people
                : 0;
            const waterfall = data.input.body.providers === "waterfall";
            return {
                counts: {
                    email_found_package: waterfall ? 0 : emails,
                    email_found_waterfall: waterfall ? emails : 0,
                    phone_found_package: waterfall ? 0 : phones,
                    phone_found_waterfall: waterfall ? phones : 0,
                },
            };
        },
        /** The job's own `units`: `[{item, units}]`, one entry per price
         *  line it found something on. */
        evidence: ({ data, utils }) => {
            const counts = {
                email_found_package: 0,
                email_found_waterfall: 0,
                phone_found_package: 0,
                phone_found_waterfall: 0,
            };
            // A job outbound.dev ended at no charge (it was lost, or ended
            // with nothing it could prove) keeps the `units` of its last
            // progress read. Nothing was charged, so nothing counts: a zero
            // claim is pruned, and the fold over those units would bill.
            const charged = utils.json.optionalGet(data.output, "$.chargedUsd");
            if (typeof charged === "string" && Number(charged) === 0) {
                return { counts };
            }
            const units = utils.json.optionalGet(data.output, "$.units");
            for (const line of Array.isArray(units) ? units : []) {
                if (
                    typeof line !== "object" || line === null ||
                    Array.isArray(line) || typeof line.units !== "number"
                ) continue;
                if (line.item === "email_found_package") {
                    counts.email_found_package += line.units;
                } else if (line.item === "email_found_waterfall") {
                    counts.email_found_waterfall += line.units;
                } else if (line.item === "phone_found_package") {
                    counts.phone_found_package += line.units;
                } else if (line.item === "phone_found_waterfall") {
                    counts.phone_found_waterfall += line.units;
                }
            }
            return { counts };
        },
        /** THE VENDOR'S OWN CLAIM (design D27): `chargedUsd`, an exact
         *  six-decimal string present once the job ended, lifted out of the
         *  payload. Omitted when absent, so the fold over `units` settles. */
        consolidate: ({ data, utils }) => {
            const { value, rest } = utils.json.pluck(
                data.output,
                "$.chargedUsd",
            );
            const charged = typeof value === "string" ? Number(value) : NaN;
            return {
                credits: {
                    ...(Number.isFinite(charged) ? { default: charged } : {}),
                },
                output: rest,
            };
        },
    },
    output: {
        fromResponse: ({ data, utils }) =>
            utils.json.omit(data.output, ["personId"]),
    },
});
