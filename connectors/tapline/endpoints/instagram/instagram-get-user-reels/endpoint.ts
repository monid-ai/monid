import { z } from "zod";
import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zInstagramGetUserReelsQueryParams } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Instagram Get User Reels",
        summary: "Get the reels of an Instagram account, with views and likes.",
        description:
            "Get the reels of an Instagram account by username or user ID, with captions, views, plays, likes, comment counts and video URLs.",
        docsUrl: "https://tapline.sh/docs/instagram",
        categories: ["instagram"],
    },
    endpoint: "/instagram/user/reels",
    request: { method: "GET", path: "/v1/instagram/user/reels" },
    input: {
        schema: {
            queryParams: z.union([
                zInstagramGetUserReelsQueryParams.required({ handle: true }),
                zInstagramGetUserReelsQueryParams.required({ user_id: true }),
            ]),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "pages with results",
            description:
                "one call whose response carried a non-empty result list",
            consumes: { credit: "default", amount: 5 },
        },
        estimate: () => ({ counts: { RESULT: 1 } }),
        evidence: ({ data }) => {
            const groups = ["posts"];
            const body = data.output;
            let hit = 0;
            if (
                typeof body === "object" && body !== null &&
                !Array.isArray(body)
            ) {
                for (const key of groups) {
                    const value = (body as Record<string, unknown>)[key];
                    if (Array.isArray(value) && value.length > 0) hit = 1;
                }
            }
            return { counts: { RESULT: hit } };
        },
    },
});
