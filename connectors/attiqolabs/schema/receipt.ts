import type { UsageEstimateFn, UsageEvidenceFn } from "@shared/core";

/**
 * Shared closed-term usage hooks for all AttiqoLabs sync endpoints.
 *
 * Estimate assumes one charged call. Evidence checks the gateway's own
 * `charged_paise` receipt so runs that return HTTP 200 with `state: "failed"`
 * and `charged_paise: 0` (for example `state_not_found`, `no_records_matched`,
 * or `stale_data`) derive 0 and agree with `provider.ts`'s `consolidate`.
 */
export const attiqoEstimate: UsageEstimateFn = () => ({
    counts: { RESULT: 1 },
});

export const attiqoEvidence: UsageEvidenceFn = ({ data, utils }) => {
    const charged = utils.json.optionalNum(data.output, "$.charged_paise");
    const paid = typeof charged === "number" && charged > 0;
    return { counts: { RESULT: paid ? 1 : 0 } };
};
