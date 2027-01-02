import { defineEndpoint } from "@shared/core";
import { zNoQuery } from "../../schema/common.ts";

/** GET /v1/trends — stories rising on podcasts. */
export default defineEndpoint({
    meta: {
        displayName: "List Podcast Trends",
        summary: "Stories rising in the share of podcasts talking about " +
            "them, with a 12-week line.",
        description: "Returns the stories rising in the share of podcasts " +
            "talking about them: the last 4 complete weeks against the 8 " +
            "before, a show counting once a week. Each has its label " +
            "(Breakout, Rising, Spike), a 12-week line and the earliest " +
            "line in Noise's archive; earlier trends stay listed. For one " +
            "trend's terms, spread and lines use noise#v1/trends/{slug}; " +
            "for steady subjects use noise#v1/topics.",
    },
    request: { method: "GET", path: "/v1/trends" },
    input: { schema: { queryParams: zNoQuery } },
});
