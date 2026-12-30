import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zProfileQueryParams } from "./schema/inputs.ts";

/**
 * GET /profiles — satellite regulatory profile, $0.05 per call.
 */
export default defineEndpoint({
    meta: {
        displayName: "Satellite Regulatory Profile",
        summary:
            "Get FCC, ITU, country-approval, and spectrum status for a system or company.",
        description: "A regulatory profile for one satellite-to-phone " +
            "system or company: FCC authorizations and pending filings, " +
            "ITU satellite-network notices, country market-access and " +
            "landing-rights approvals, and spectrum holdings with band, " +
            "direction, and status. Identify the subject with `company`, " +
            "`system`, or both. This is a compiled picture of the public " +
            "record, not a license and not a grant. To search individual " +
            "FCC filings, use findspacemobile#filings; to read one " +
            "filing's stored text, use findspacemobile#filings/{id}.",
        docsUrl: "https://findspacemobile.com/regulatory",
        categories: ["government-data"],
        notes: [
            "$0.05 per call.",
            "Send `company`, `system`, or both. A request with neither " +
            "is a vendor 400 and is not charged.",
            "An unknown company or system answers 404 and is not charged.",
        ],
    },
    request: { method: "GET", path: "/profiles" },
    input: {
        schema: { queryParams: zProfileQueryParams },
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
