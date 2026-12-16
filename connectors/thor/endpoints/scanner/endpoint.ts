import { defineEndpoint } from "@shared/core";
import { zThorScannerQueryParams } from "./schema/inputs.ts";

/** `GET /v1/nba/scanner` — tonight's players by market, ranked. */
export default defineEndpoint({
    meta: {
        displayName: "Thor Slate Scanner",
        summary:
            "Every player on an NBA slate with his record against the closing line, ranked by form.",
        description: "Every player on an NBA slate (tonight by default), " +
            "per prop market: his record against the consensus closing " +
            "line over recent windows and Thor's form score, ranked. It " +
            "does not know tonight's line: compare the player's record " +
            "with the line your own odds feed shows. For why a player's " +
            "recent props went over or under, use " +
            "thor#nba/players/{id}/autopsy.",
        docsUrl: "https://thor-api.nbabethor.com/docs",
        categories: ["sports-data"],
    },
    endpoint: "/nba/scanner",
    request: { method: "GET", path: "/v1/nba/scanner" },
    input: { schema: { queryParams: zThorScannerQueryParams } },
});
