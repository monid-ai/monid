import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { pollJob, submitJob } from "../../schema/job-lifecycle.ts";
import { zReachEstimateBody } from "./schema/inputs.ts";

/** POST /v1/creators/reach-estimate — Estimate reach and impressions */
export default defineEndpoint({
    meta: {
        displayName: "Leewou Reach Estimate",
        summary:
            "Estimated reach and impressions of one new Instagram reel, post or story by a creator.",
        description:
            "Instagram only. Estimates the reach and impressions one new " +
            "reel, image post or story by this creator would get, from " +
            "their recent performance. A model estimate for planning and " +
            "for pricing a deal, not a measurement; estimates for the same " +
            "creator can vary by a few percent from one run to the next. " +
            "Usually 3 to 10 seconds.",
        docsUrl:
            "https://api.leewou.com/docs#tag/analyses/POST/v1/creators/reach-estimate",
        categories: ["influencers", "instagram"],
        notes: [
            "10 credits.",
        ],
    },
    request: { method: "POST", path: "/creators/reach-estimate" },
    input: { schema: { body: zReachEstimateBody } },
    /** Leewou tries a reach estimate on up to three backends, 2 minutes each,
     *  before it fails the job: 7 minutes covers the slowest case. */
    timeouts: { requestMs: 30_000, runMs: 420_000, pollMs: 3_000 },
    lifecycle: { start: submitJob, poll: pollJob },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.CREDIT,
            consumes: { credit: "default", amount: 1 },
            label: "estimate",
            description: "10 Leewou credits",
        },
        /** One estimate at Leewou's published 10. */
        estimate: () => ({ counts: { CREDIT: 10 } }),
    },
});
