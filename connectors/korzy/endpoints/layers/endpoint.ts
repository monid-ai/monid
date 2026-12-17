import { defineEndpoint, UsageModelKind } from "@shared/core";

/**
 * `GET /v1/layers`: free catalog of every layer, its supported `at`/`near`
 * relations, defaults, maxima, `kinds`, fields, credits, coverage, and live
 * data release dates.
 *
 * FREE: the response includes `credits: { charged: 0, refunded: 0 }`, which
 * the provider `consolidate` strips from the root (preserving nested
 * `lookup.credits`, `layers[].credits`, etc.) and converts to an empty claim
 * so the FREE model settles at zero.
 */
export default defineEndpoint({
    meta: {
        displayName: "Korzy Layer Catalog",
        summary:
            "List all 48 US land, infrastructure, energy, environmental, " +
            "and logistics layers with schemas, defaults, coverage, and " +
            "credit costs.",
        description: "Returns the live Korzy layer catalog: all 48 datasets, " +
            "whether each supports `at` (containment/parcel overlap), `near` " +
            "(radius search), or both, default and maximum `near` radii and " +
            "limits, valid `kinds` filters (`petroleum_facilities`, " +
            "`natural_gas_facilities`), parcel field groups and includes " +
            "(`shape`, `terrain`), typed field descriptions, coverage " +
            "classes (`national`, `partial`, `states`), credit prices, live " +
            "`as_of` release dates, and data attribution notices. Free — " +
            "call before `korzy#v1/lookup` or `korzy#v1/batch` when you need " +
            "exact layer IDs, field names, or radius limits.",
        docsUrl: "https://korzy.co/docs/#layers",
        categories: ["real-estate", "government-data"],
    },
    request: { method: "GET", path: "/v1/layers" },
    usage: { model: { kind: UsageModelKind.FREE } },
});
