import { defineEndpoint } from "@shared/core";
import { zNoQuery } from "../../schema/common.ts";

/** GET /v1/topics — what podcasts are discussing. */
export default defineEndpoint({
    meta: {
        displayName: "List Podcast Topics",
        summary: "What podcasts are discussing: topics by pillar with " +
            "180-day counts and a 12-week line.",
        description: "Returns what podcasts are discussing: topics grouped " +
            "by pillar (science, business, politics and more), each with " +
            "how many episodes and shows covered it in the last 180 days, " +
            "a 12-week line of distinct shows per week and its best recent " +
            "moment, plus the stories rising now. Only topics with enough " +
            "evidence are listed. For one topic's moments, voices and shows " +
            "use noise#v1/topics/{slug}; for stories rising fast use " +
            "noise#v1/trends.",
    },
    request: { method: "GET", path: "/v1/topics" },
    input: { schema: { queryParams: zNoQuery } },
});
