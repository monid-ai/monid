import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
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
            "When no ATS board can be identified, the API returns HTTP 200 " +
            "with `data.detected: false`, which settles `RESULT: 0` ($0).",
        ],
    },
    request: { method: "GET", path: "/v1/tools/ats-detector" },
    input: {
        schema: {
            queryParams: zDetectAtsQueryParams.required({ company: true }),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "detected boards",
            description:
                "ATS detection lookups where an employer ATS board was positively identified",
            consumes: { credit: "default", amount: 0.0010 },
        },
        evidence: ({ data, utils }) => ({
            counts: {
                RESULT:
                    utils.json.optionalGet(data.output, "$.data.detected") ===
                            true
                        ? 1
                        : 0,
            },
        }),
    },
});
