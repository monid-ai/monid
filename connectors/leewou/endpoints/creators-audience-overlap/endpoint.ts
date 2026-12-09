import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { pollJob, submitJob } from "../../schema/job-lifecycle.ts";
import { zAudienceOverlapBody } from "./schema/inputs.ts";

/** POST /v1/creators/audience-overlap — Compare creators' audiences */
export default defineEndpoint({
    meta: {
        displayName: "Leewou Audience Overlap",
        summary:
            "How much 2 to 10 creators on one platform share their followers.",
        description:
            "Compare the followers of 2 to 10 creators on one platform: " +
            "each creator's unique and overlapping share, and the combined " +
            "reach with shared followers counted once. Use it before " +
            "booking several creators, so a campaign does not pay twice to " +
            "reach the same people. Creators without audience data are " +
            "listed in skipped and cost nothing. Usually 2 to 30 seconds.",
        docsUrl:
            "https://api.leewou.com/docs#tag/analyses/POST/v1/creators/audience-overlap",
        categories: ["influencers", "instagram", "tiktok", "youtube"],
        notes: [
            "40 credits per creator compared; creators without audience " +
            "data are free.",
            "Fewer than 2 creators with audience data answers 422 " +
            "not_enough_creators, free.",
        ],
    },
    request: { method: "POST", path: "/creators/audience-overlap" },
    input: { schema: { body: zAudienceOverlapBody } },
    /** Leewou tries an audience overlap on up to three backends, 4 minutes
     *  each, before it fails the job: 13 minutes covers the slowest case. */
    timeouts: { requestMs: 30_000, runMs: 780_000, pollMs: 3_000 },
    lifecycle: { start: submitJob, poll: pollJob },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.CREDIT,
            consumes: { credit: "default", amount: 1 },
            label: "creators compared",
            description:
                "40 Leewou credits per creator compared; creators without audience data are free",
        },
        /** Every creator asked for, at Leewou's published 40. */
        estimate: ({ data }) => ({
            counts: { CREDIT: 40 * data.input.body.usernames.length },
        }),
    },
});
