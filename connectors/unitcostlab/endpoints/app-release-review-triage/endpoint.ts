import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "R06 App Release Review Triage",
        summary:
            "Compare version ratings, crashes and billing complaints across app stores ($0.15/call).",
        description:
            "Use when App Store ratings drop after an iOS update or users report crashes and billing issues. Supply numeric Apple app_id or app_name, and optionally google_play_id for Android. Checks Apple Lookup and recent reviews for version rating changes and low-star complaint counts by store. $0.15/call ($0 on errors). Review samples only. No crash telemetry or causal diagnosis.",
        docsUrl:
            "https://api.unitcostlab.com/openapi/recipes/app-release-review-triage.json",
        categories: ["app-stores"],
        notes: [
            "Coverage depends on source availability. Check the result for omissions. A missing required source can return HTTP 503 at zero cost.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/recipes/app-release-review-triage",
    },
    input: { schema: { body: zBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "successful recipe call",
            consumes: { credit: "default", amount: 0.15 },
        },
    },
});
