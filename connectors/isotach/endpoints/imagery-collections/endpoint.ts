import { defineEndpoint, UsageModelKind } from "@shared/core";

export default defineEndpoint({
    meta: {
        displayName: "List Imagery Collections",
        summary:
            "List supported aerial orthophoto, satellite, radar, and embedding imagery collections.",
        description:
            "Return all supported US aerial orthophoto, multispectral satellite, SAR radar, and surface embedding collections accepted by Isotach imagery endpoints, with native GSD resolution, temporal span, and tiers. Free ($0) and takes no parameters.",
        docsUrl: "https://docs.isotach.ai/reference/imagery",
        categories: ["satellite-imagery", "geospatial"],
    },
    request: { method: "GET", path: "/v1/imagery/collections" },
    usage: { model: { kind: UsageModelKind.FREE } },
});
