import { defineEndpoint, UsageModelKind } from "@shared/core";

export default defineEndpoint({
    meta: {
        displayName: "List Marine Fields",
        summary:
            "List every marine and maritime risk field available on marine point lookups.",
        description:
            "Return the catalog of fields accepted by `isotach#v1/marine/point`, including JWC listed areas, maritime advisories, chokepoints, EEZ/territorial waters, bathymetry, and security incident overlays. Free ($0) and takes no parameters.",
        docsUrl: "https://docs.isotach.ai/reference/marine",
        categories: ["maritime", "geospatial"],
    },
    request: { method: "GET", path: "/v1/marine/meta/fields" },
    usage: { model: { kind: UsageModelKind.FREE } },
});
