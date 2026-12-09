import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { pollJob, submitJob } from "../../schema/job-lifecycle.ts";
import { zPurchaseIntentBody } from "./schema/inputs.ts";

/** POST /v1/creators/purchase-intent — Analyze comments for purchase intent */
export default defineEndpoint({
    meta: {
        displayName: "Leewou Purchase Intent",
        summary:
            "How many of a creator's comments show intent to buy, with sentiment and sample comments.",
        description:
            "Reads the comments on a sample of one creator's posts (usually " +
            "5 popular posts, which may be months old) and reports how many " +
            "show intent to buy (asking for a price, a link, where to buy), " +
            "their sentiment and sample comments, overall and per post. Use " +
            "it to check that a creator's audience acts on what they post, " +
            "not only likes it. Slow by nature: about 5 minutes for small " +
            "creators, 10 minutes or more for large ones.",
        docsUrl:
            "https://api.leewou.com/docs#tag/analyses/POST/v1/creators/purchase-intent",
        categories: ["influencers", "instagram", "tiktok", "youtube"],
        notes: [
            "150 credits.",
            "Takes about 5 minutes, 10 or more for large creators: the run " +
            "polls until the analysis is done.",
        ],
    },
    request: { method: "POST", path: "/creators/purchase-intent" },
    input: { schema: { body: zPurchaseIntentBody } },
    /** Leewou gives a purchase intent job 45 minutes on its one backend.
     *  Its Retry-After paces the polls (5 s, then 15 s); 30 s, the cadence
     *  its docs suggest, is the fallback. Measured 2026-12-09: about 27
     *  minutes for a 7M-follower account. */
    timeouts: { requestMs: 30_000, runMs: 2_820_000, pollMs: 30_000 },
    lifecycle: { start: submitJob, poll: pollJob },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.CREDIT,
            consumes: { credit: "default", amount: 1 },
            label: "analysis",
            description: "150 Leewou credits",
        },
        /** One analysis at Leewou's published 150. */
        estimate: () => ({ counts: { CREDIT: 150 } }),
    },
});
