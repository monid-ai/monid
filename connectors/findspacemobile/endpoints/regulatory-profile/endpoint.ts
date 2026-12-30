import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zRegulatoryProfileQueryParams } from "./schema/inputs.ts";

/**
 * GET /regulatory-profile — satellite regulatory profile, $0.05 per call.
 */
export default defineEndpoint({
    meta: {
        displayName: "Satellite Regulatory Profile",
        summary:
            "Get FCC, ITU, country-approval, and spectrum status for a company or system.",
        description: "A regulatory profile for one satellite-to-phone " +
            "company or system: FCC filings, ITU satellite-network " +
            "notices, country market-access and landing-rights approvals, " +
            "and spectrum holdings. Identify the subject with `company`, " +
            "`system`, or both. ITU filings, country approvals, and " +
            "spectrum holdings published here are AST SpaceMobile " +
            "records; other companies return those sections empty. This " +
            "is a compiled picture of the public record, not a license " +
            "and not a grant. To search individual FCC filings, use " +
            "findspacemobile#fcc-filings; to read one filing's stored " +
            "text, use findspacemobile#fcc-filing.",
        docsUrl: "https://findspacemobile.com/regulatory",
        categories: ["government-data"],
        notes: [
            "$0.05 per call.",
            "Send `company`, `system`, or both. A request with neither " +
            "is a vendor 400 and is not charged.",
            "limit is capped at 25 and defaults to 10. offset defaults to 0.",
            "An unknown company or system answers 400 and is not charged.",
        ],
    },
    request: { method: "GET", path: "/regulatory-profile" },
    input: {
        schema: {
            queryParams: zRegulatoryProfileQueryParams.extend({
                limit: zRegulatoryProfileQueryParams.shape.limit.unwrap()
                    .default(10),
                offset: zRegulatoryProfileQueryParams.shape.offset.unwrap()
                    .default(0),
            }),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "profile",
            consumes: { credit: "default", amount: 0.05 },
            description: "flat fee per regulatory profile",
        },
    },
});
