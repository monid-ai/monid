import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zJobsPipeStackScanBody } from "./schema/inputs.ts";

/**
 * `POST /v1/stack/scan` — the technologies a website runs. JobsPipe charges
 * 5 credits for a live scan that detects something and 3 for one served
 * from its cache (auto mode only), and says neither which nor what it
 * charged: every scan that detects something bills 5. A scan that detects
 * nothing, or cannot reach the site, is free.
 */
export default defineEndpoint({
    meta: {
        displayName: "Detect Website Tech Stack",
        summary: "Detect the technologies a website runs: analytics, CMS, " +
            "frameworks, payments.",
        description:
            "Scan a domain's live website for the technologies it runs. " +
            "Returns each technology's slug, name, category and the " +
            "evidence found (script, header, meta tag, cookie), the " +
            "page's HTTP status and when the site was last seen like " +
            "this. Supports a quick HTML fetch or a full browser render. " +
            "Suited for technographic enrichment of a lead, qualifying " +
            "prospects by tools, and competitor checks. To read the stack " +
            "from the company's job postings instead, which covers " +
            "internal tools a website never shows, use " +
            "jobspipe#companies/{key}/technologies.",
        docsUrl: "https://docs.jobspipe.dev/api-reference/stack-scan",
        categories: ["company-enrichment"],
        notes: [
            "5 credits for a scan that detects at least one technology, " +
            "also one JobsPipe serves from its cache. A scan that detects " +
            "nothing, or cannot reach the site, costs nothing.",
        ],
    },
    request: { method: "POST", path: "/stack/scan" },
    input: {
        schema: { body: zJobsPipeStackScanBody },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            consumes: { credit: "default", amount: 5 },
            label: "scan with detections",
            description:
                "5 credits for a scan that detects at least one technology; a " +
                "scan that detects nothing costs nothing",
        },
        /** One scan that detects something. */
        estimate: () => ({ counts: { RESULT: 1 } }),
        /** JobsPipe sends no receipt here: 1 when `detected` holds a
         *  technology. Should one come, the receipt ÷ 5 credits is the units.
         */
        evidence: ({ data, utils }) => {
            const body = data.output;
            if (
                body === null || typeof body !== "object" ||
                Array.isArray(body)
            ) {
                return { counts: { RESULT: 0 } };
            }
            const receipt = [
                utils.json.optionalGet(body, "$.metadata.credits_charged"),
                utils.json.optionalGet(body, "$.credits_charged"),
                utils.json.optionalGet(
                    data.lifecycle?.state ?? null,
                    "$.data.creditsCharged",
                ),
            ].find((v) =>
                typeof v === "number" && Number.isInteger(v) && v >= 0
            );
            if (typeof receipt === "number") {
                return { counts: { RESULT: receipt / 5 } };
            }
            return {
                counts: {
                    RESULT:
                        Array.isArray(body.detected) && body.detected.length > 0
                            ? 1
                            : 0,
                },
            };
        },
    },
});
