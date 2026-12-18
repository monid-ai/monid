import { defineEndpoint } from "@shared/core";
import { zMarinePointBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Marine Point Lookup",
        summary:
            "Fetch marine risk, JWC listed-area, maritime zone, and incident facts for any point on Earth.",
        description:
            "Query global maritime and marine intelligence at any WGS84 `lat`/`lng` point on Earth, optionally as of a historical date (`as_of`): JWC war-risk listed areas, maritime security advisories, chokepoint proximity, territorial seas/EEZ, and historical security incidents. Call `isotach#v1/marine/meta/fields` (free) to browse field names.",
        docsUrl: "https://docs.isotach.ai/reference/marine",
        categories: ["maritime", "geospatial"],
    },
    request: { method: "POST", path: "/v1/marine/point" },
    input: {
        schema: {
            body: zMarinePointBody,
        },
    },
});
