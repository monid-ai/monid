import { defineEndpoint } from "@shared/core";
import { zImageryScenePathParams } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Get Imagery Scene Metadata",
        summary:
            "Fetch metadata for a single aerial or satellite scene by stable scene ID.",
        description:
            "Retrieve full metadata (collection, capture timestamp, GSD, cloud cover, footprint, bands, and license) for a stable `scene_id` returned by `isotach#v1/imagery/search` or `isotach#v1/imagery/fetch`.",
        docsUrl: "https://docs.isotach.ai/reference/imagery",
        categories: ["satellite-imagery"],
    },
    request: { method: "GET", path: "/v1/imagery/scenes/{scene_id}" },
    input: {
        schema: {
            pathParams: zImageryScenePathParams,
        },
    },
});
