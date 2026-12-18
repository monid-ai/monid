import { defineEndpoint } from "@shared/core";
import { zReachScreenBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Screen Sites by Drive Time",
        summary:
            "Filter up to 500 candidate US sites by drive time to up to 10 anchor locations.",
        description:
            "Screen up to 500 candidate US sites against up to 10 anchor locations (such as customer hubs, interstates, or airports) and return which sites fall within `max_minutes` (and optionally above `min_minutes`) driving time.",
        docsUrl: "https://docs.isotach.ai/reference/reach",
        categories: ["geospatial", "maps"],
    },
    request: { method: "POST", path: "/v1/reach/screen" },
    input: {
        schema: {
            body: zReachScreenBody,
        },
    },
});
