import { defineEndpoint } from "@shared/core";
import { zThorScannerQueryParams } from "./schema/inputs.ts";

/** `GET /v1/nba/scanner` — tonight's players by market, ranked. */
export default defineEndpoint({
    meta: {
        displayName: "Thor Slate Scanner",
        summary:
            "Every player on an NBA slate for one market: averages, minutes, usage and hit rates against the closing line.",
        description: "Every player on an NBA slate (tonight by default) " +
            "for one prop market: averages over his last 5, 10 and 20 " +
            "games and the season with their spread, minutes and usage, " +
            "his hit rates against the consensus closing line, back-to-" +
            "backs, home or away, and the opponent's rank against his " +
            "position. It does not know tonight's line: compare these " +
            "numbers with the line your own odds feed shows. A full slate " +
            "is hundreds of rows: pass limit for the top ones. For why a " +
            "player's recent props went over or under, use " +
            "thor#nba/players/{id}/autopsy.",
        docsUrl: "https://thor-api.com/docs",
        categories: ["sports-data"],
    },
    endpoint: "/nba/scanner",
    request: { method: "GET", path: "/v1/nba/scanner" },
    input: { schema: { queryParams: zThorScannerQueryParams } },
});
