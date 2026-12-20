import type {
    LifecycleStartFn,
    OutputFromErrorFn,
    UsageConsolidateFn,
} from "@shared/core";

// A single synchronous request. A stable host run id prevents a transport
// retry from debiting the same preview twice. No jobs, polling or storage.
export const startPreview: LifecycleStartFn = async ({ data, utils }) => {
    const response = await utils.request({
        headers: {
            ...data.request.headers,
            "Idempotency-Key": "monid:" + encodeURIComponent(data.run.runId),
        },
    });
    return {
        kind: "COMPLETED",
        httpStatus: response.status,
        output: response.body,
    };
};

// The v1 preview receipt reports cent_v2 credits. The existing provider pool
// is USD. Missing receipts fall back to the endpoint's pinned flat rate.
export const settlePreview: UsageConsolidateFn = ({ data, utils }) => {
    const { value, rest } = utils.json.pluck(data.output, "$.credits_charged");
    return {
        credits: {
            ...(typeof value === "number" ? { default: value / 100 } : {}),
        },
        output: utils.json.pluck(rest, "$.credits_remaining").rest,
    };
};

// Preserve the error details without exposing the provider account balance
// (including when a payment fails or a prior idempotency key has been used).
export const previewError: OutputFromErrorFn = ({ data, utils }) => {
    const raw = utils.json.pluck(data.output, "$.credits_remaining").rest;
    const code = utils.json.optionalGet(raw, "$.error");
    return {
        message: typeof code === "string" ? code : "UnitCostLab monitor error",
        ...(typeof code === "string" ? { error_code: code } : {}),
        raw,
    };
};
