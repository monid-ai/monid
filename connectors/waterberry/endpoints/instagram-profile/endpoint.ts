import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zInstagramProfileBody } from "./schema/inputs.ts";

/** POST /v1/instagram/profile — Extract public Instagram profile */
export default defineEndpoint({
    meta: {
        displayName: "Waterberry Instagram Profile",
        summary:
            "Extract a public Instagram profile's stats, bio, verification, and 12 latest posts for 1 credit.",
        description:
            "Fetches structured public Instagram profile metadata from a " +
            "username or profile URL: follower and following counts, " +
            "full name, bio, verification badge, external links, and the " +
            "12 most recent posts with engagement stats.",
        docsUrl: "https://waterberry.prowisebr.com/docs#social",
        categories: ["instagram", "influencers"],
        notes: [
            "1 credit per call ($0.00224 on Monid).",
        ],
    },
    request: { method: "POST", path: "/instagram/profile" },
    input: { schema: { body: zInstagramProfileBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.CREDIT,
            consumes: { credit: "default", amount: 1 },
            label: "profile lookup",
            description: "1 credit per Instagram profile lookup",
        },
        estimate: () => ({ counts: { CREDIT: 1 } }),
    },
});
