import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zRegionsQueryParams } from "./schema/inputs.ts";

/** Regions - `GET /v1/regions`: the region codes Open Browser accepts. */
export default defineEndpoint({
    meta: {
        displayName: "Regions",
        summary:
            "List the regions a browser can be opened in (code, country, timezone).",
        description: "List the regions Open Browser accepts: each with its " +
            "code (what you pass as region), name, country and timezone. " +
            "The region decides the exit's country and the browser's " +
            "timezone and locale, and only regions where a session can " +
            "really be placed right now are listed, so read it before " +
            "pinning a region. Free.",
        docsUrl: "https://docs.tilion.dev/sessions/sessions",
        categories: ["browser-automation"],
    },
    request: { method: "GET", path: "/regions" },
    input: { schema: { queryParams: zRegionsQueryParams } },
    usage: { model: { kind: UsageModelKind.FREE } },
});
