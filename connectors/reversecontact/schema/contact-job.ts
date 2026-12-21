import { defineEndpoint } from "@shared/core";

/**
 * The asynchronous contact job shared by `contact/email` (and its work and
 * personal presets), `contact/email/verify` and `contact/phone`: the submit
 * answers a job acknowledgement (`data.webhookId`) and debits at once, the
 * lifecycle long-polls `GET /v2/webhooks/{webhookId}?wait=20` until the job
 * ends, and the poll's `data.creditsConsumed`, net of any refund, settles
 * the run. The full rationale (idempotent submit, failed reads held open,
 * an unreadable job failed as a 502, the 30-minute budget) is in the header
 * of `endpoints/contact-email/endpoint.ts`. Authored once here so every
 * finder interns to the same fnTable entries.
 */
type EndpointDef = Parameters<typeof defineEndpoint>[0];

/** The finders' timeouts: 30 minutes of run budget, 2 s between reads. */
export const contactJobTimeouts = {
    requestMs: 35_000,
    runMs: 1_800_000,
    pollMs: 2_000,
} satisfies EndpointDef["timeouts"];

export const contactJobLifecycle = {
    start: async ({ data, utils }) => {
        // One key per run (see the header): a resent submit gets the
        // first one's acknowledgement back, never a second job.
        const res = await utils.request({
            headers: {
                ...data.request.headers,
                "Idempotency-Key": data.run.runId + ":submit",
            },
        });
        // This run's earlier submit is still being processed: thrown,
        // so retriable, and the host's resend reads its answer.
        if (
            res.status === 409 &&
            utils.json.optionalGet(res.body, "$.error.code") ===
                "IDEMPOTENCY_KEY_IN_USE"
        ) {
            throw new Error(
                "Reverse Contact is still processing this run's submit",
            );
        }
        if (res.status < 200 || res.status >= 300) {
            return {
                kind: "COMPLETED",
                httpStatus: res.status,
                output: res.body,
            };
        }
        const webhookId = utils.json.optionalGet(
            res.body,
            "$.data.webhookId",
        );
        if (typeof webhookId !== "string" || webhookId === "") {
            throw Object.assign(
                new Error("Reverse Contact submit returned no webhookId"),
                { retriable: false },
            );
        }
        return { kind: "RUNNING", state: { externalRunId: webhookId } };
    },
    poll: async ({ data, utils }) => {
        const webhookId = data.lifecycle.state.externalRunId;
        if (webhookId === undefined) {
            throw Object.assign(
                new Error("Reverse Contact poll without a webhookId"),
                { retriable: false },
            );
        }
        // Long poll: upstream holds the read up to 20 s while the job
        // runs and answers as soon as it ends.
        let res;
        try {
            res = await utils.http({
                method: "GET",
                path: "/v2/webhooks/" + encodeURIComponent(webhookId),
                queryParams: { wait: "20" },
            });
        } catch (error) {
            if (
                typeof error !== "object" || error === null ||
                (error as { code?: unknown }).code !== "EXECUTION_FAILED"
            ) {
                throw error;
            }
            return { kind: "RUNNING", pollAfterMs: 5_000 };
        }
        // A read that failed, not a job that ended: read again, later.
        if (
            res.status === 401 || res.status === 403 ||
            res.status === 408 || res.status === 429 || res.status >= 500
        ) {
            return { kind: "RUNNING", pollAfterMs: 5_000 };
        }
        // A job that cannot be read (404, 410): a failure, not a miss.
        if (res.status < 200 || res.status >= 300) {
            return {
                kind: "COMPLETED",
                httpStatus: 502,
                providerHttpStatus: res.status,
                output: res.body,
            };
        }
        const status = utils.json.optionalGet(res.body, "$.data.status");
        if (status === "succeeded") {
            return { kind: "COMPLETED", httpStatus: 200, output: res.body };
        }
        if (status === "errored") {
            const code = utils.json.optionalGet(
                res.body,
                "$.data.errorCode",
            );
            const miss = code === "email-not-found" ||
                code === "phone-not-found" ||
                code === "person-not-found" || code === "data-not-found";
            return {
                kind: "COMPLETED",
                httpStatus: miss
                    ? 404
                    : code === "invalid-request"
                    ? 400
                    : 502,
                providerHttpStatus: res.status,
                output: res.body,
            };
        }
        return { kind: "RUNNING" };
    },
} satisfies EndpointDef["lifecycle"];

/** The job's receipt as evidence and claim, shared by every finder. */
export const contactJobReceipt = {
    /** The job's own receipt, net of refunds. A finished job always
     *  carries it: a 2xx without it fails closed (FN_CONTRACT) instead
     *  of settling a delivered result at zero. */
    evidence: ({ data, utils }) => ({
        counts: {
            CREDIT: utils.json.num(data.output, "$.data.creditsConsumed"),
        },
    }),
    /** The same receipt as the claim, lifted out with the poll's own
     *  `quotas` block (the account's balance, and a 0 for the poll). */
    consolidate: ({ data, utils }) => {
        const withoutQuotas = utils.json.pluck(data.output, "$.quotas")
            .rest;
        const { value, rest } = utils.json.pluck(
            withoutQuotas,
            "$.data.creditsConsumed",
        );
        return {
            credits: {
                ...(typeof value === "number" && value > 0
                    ? { default: value }
                    : {}),
            },
            output: rest,
        };
    },
} satisfies Pick<NonNullable<EndpointDef["usage"]>, "evidence" | "consolidate">;
