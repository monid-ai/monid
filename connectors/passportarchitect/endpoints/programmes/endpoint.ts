import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCountry } from "../../schema/common.ts";

/** GET /v1/programmes — ids, names and status of one country's
 *  programme records.
 *  FREE: it is the way to find an id, and an empty list is common. */
export default defineEndpoint({
    meta: {
        displayName: "List Residence Programmes",
        summary: "List the residence programme records held for one country.",
        description: "The id, name and status (open, closed or suspended) of " +
            "each residence programme recorded for one country: remote-work, retirement, " +
            "passive-income and investment routes. Free. Pass an id to " +
            "passportarchitect#v1/programmes/{programme_id} for income and " +
            "investment thresholds, permit length and family terms.",
        notes: [
            "The records are selected, not exhaustive. An empty list does " +
            "not mean a country has no programme.",
            "Records exist for 16 countries: AE, BB, CR, CY, EE, ES, GR, " +
            "HR, HU, IT, MT, MU, MY, PA, PT and TH.",
        ],
    },
    request: { method: "GET", path: "/v1/programmes" },
    input: {
        schema: { queryParams: z.object({ country: zCountry }).strict() },
    },
    usage: { model: { kind: UsageModelKind.FREE } },
});
