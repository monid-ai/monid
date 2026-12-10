import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zDetectAtsQueryParams } from "./schema/inputs.ts";

/** GET /v1/tools/ats-detector — Detect a company's ATS platform & board token. */
export default defineEndpoint({
    meta: {
        displayName: "Detect Company ATS Platform",
        summary:
            "Identify a company's Applicant Tracking System, board token, open job count, and sample roles.",
        description:
            "Resolve a company's domain, name, or slug to its underlying " +
            "Applicant Tracking System (such as Greenhouse, Lever, Ashby, " +
            "Workday, or SmartRecruiters), canonical board token, indexed " +
            "open job count, live refresh capability, and sample active " +
            "postings.",
        docsUrl: "https://jobpostingsapi.com/docs/detectcompanyats",
        categories: ["company-enrichment", "jobs"],
        notes: [
            "Free: ATS detection draws 0 credits on every HTTP 200 response " +
            "(verified 2026-12-10, https://jobpostingsapi.com/pricing). When " +
            "no ATS board can be identified the API returns HTTP 200 with " +
            "`data.detected: false`.",
        ],
    },
    request: { method: "GET", path: "/v1/tools/ats-detector" },
    input: {
        schema: {
            queryParams: zDetectAtsQueryParams.required({ company: true }),
        },
    },
    /** Free — `/v1/tools/ats-detector` is 0 credits (pricing page). */
    usage: { model: { kind: UsageModelKind.FREE } },
});
