import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCelesTrakGroupsQuery } from "../../schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "List CelesTrak Groups",
        summary:
            "List supported CelesTrak orbital groups and current cache statistics.",
        description:
            "Returns the curated catalog of CelesTrak orbital groups (space stations, Starlink, GPS, weather, science, visual, etc.) with optional category filtering and cache metadata.",
        categories: ["satellite-tracking"],
    },
    request: { method: "GET", path: "/api/v1/groups" },
    input: { schema: { queryParams: zCelesTrakGroupsQuery } },
    usage: { model: { kind: UsageModelKind.FREE } },
});
