import { z } from "zod";
import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { pollJob, submitJob } from "../../schema/job-lifecycle.ts";
import { zBrandCollaborationsBody } from "./schema/inputs.ts";

/** POST /v1/brands/collaborations — Find brand collaborations */
export default defineEndpoint({
    meta: {
        displayName: "Leewou Brand Collaborations",
        summary:
            "The creators posting about a brand right now, or the brands a creator has sponsored posts for.",
        description:
            "Two directions. With brand: recent public posts that tag, " +
            "hashtag or mention the brand, newest first, and the creators " +
            "behind them, to see who is talking about a brand right now and " +
            "to find a competitor's paid creators. With creator: the brands " +
            "in that creator's sponsored posts. ad_disclosure flags posts " +
            "whose caption carries #ad, #sponsored and the like. A brand " +
            "search usually takes 5 to 60 seconds, a few minutes for very " +
            "popular brands; a creator answers in seconds. Seed " +
            "leewou#creators/search with similar_to from the creators it " +
            "finds.",
        docsUrl:
            "https://api.leewou.com/docs#tag/analyses/POST/v1/brands/collaborations",
        categories: ["influencers", "instagram", "tiktok", "youtube"],
        notes: [
            "20 credits; a brand search that finds no post is free.",
            "Set brand or creator, not both. match picks how posts match a " +
            "brand: mention (Instagram only, the default there), hashtag " +
            "(the default on TikTok and YouTube) or keyword.",
        ],
    },
    request: { method: "POST", path: "/brands/collaborations" },
    input: {
        schema: {
            // Leewou's rule: exactly one of brand | creator.
            body: z.union([
                zBrandCollaborationsBody.required({ brand: true }).omit({
                    creator: true,
                }),
                zBrandCollaborationsBody.required({ creator: true }).omit({
                    brand: true,
                }),
            ]),
        },
    },
    /** Leewou tries a brand search on up to three backends, 4 minutes each,
     *  before it fails the job: 13 minutes covers the slowest case. */
    timeouts: { requestMs: 30_000, runMs: 780_000, pollMs: 5_000 },
    lifecycle: { start: submitJob, poll: pollJob },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.CREDIT,
            consumes: { credit: "default", amount: 1 },
            label: "collaborations",
            description:
                "20 Leewou credits; a brand search that finds no post is free",
        },
        /** One search at Leewou's published 20. */
        estimate: () => ({ counts: { CREDIT: 20 } }),
    },
});
