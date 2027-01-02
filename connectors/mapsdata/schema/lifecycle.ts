import type { LifecycleSection } from "../../../shared/core/schema/sections/lifecycle.ts";

// Only job submissions attach this lifecycle. Lookups and previews stay synchronous.
export const mapsdataJobLifecycle = {
    start: async ({ data, utils }) => {
        const { value, rest } = utils.json.pluck(
            data.input.body ?? null,
            "$.billing_model",
        );
        const billingModel = value === "usage" ? "usage" : "credits";
        const account = await utils.http({
            method: "GET",
            path: "/api/v1/account",
        });
        if (account.status < 200 || account.status >= 300) {
            return {
                kind: "COMPLETED",
                httpStatus: account.status,
                output: account.body,
            };
        }
        const actual = utils.json.optionalGet(account.body, "$.billing_model");
        if (actual !== billingModel) {
            return {
                kind: "COMPLETED",
                httpStatus: 422,
                output: {
                    detail:
                        "Set billing_model to the Mapsdata account's billing_model before submitting.",
                    billing_model: actual ?? null,
                },
            };
        }
        const res = await utils.request({
            body: rest,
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
        return {
            kind: "RUNNING",
            state: {
                externalRunId: jobId,
                data: { billing_model: billingModel },
            },
        };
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
        const snapshot = res.body;
        const status = utils.json.optionalGet(snapshot, "$.status");
        if (
            status === "queued" || status === "starting" ||
            status === "running" ||
            status === "importing" || status === "enriching" ||
            status === "cancelling" || status === "paused"
        ) {
            return { kind: "RUNNING" };
        }
        const fields = snapshot !== null && typeof snapshot === "object" &&
                !Array.isArray(snapshot)
            ? snapshot
            : {};
        const completed = status === "completed";
        const error = utils.json.optionalGet(snapshot, "$.error");
        return {
            kind: "COMPLETED",
            httpStatus: completed ? 200 : 500,
            providerHttpStatus: 200,
            output: {
                ...fields,
                billing_model: utils.json.optionalGet(
                    data.lifecycle.state.data ?? null,
                    "$.billing_model",
                ) ?? "credits",
                detail: completed
                    ? null
                    : typeof error === "string" && error !== ""
                    ? error
                    : "Mapsdata job ended with status " + String(status),
                status: String(status),
            },
        };
    },
} satisfies LifecycleSection;
