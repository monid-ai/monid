import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zWebEvidenceCaptureBody } from "./schema/inputs.ts";
import { zWebEvidenceCaptureOutput } from "./schema/output.ts";

/**
 * AdmiralCapy/web-evidence-capture — Web evidence capture.
 *
 * PURE DATA: the async lifecycle, the error digestion and the generic
 * usage.evidence are inherited leaf-wise from the apify provider; the
 * actor id is baked into the start path (owner/name -> owner~name).
 *
 * Billing: the actor publishes two charge events, the one-time
 * `apify-actor-start` and the primary `capture` event. Both are modeled
 * (design D29) at the Business-tier (GOLD) rates read from
 * `GET /v2/acts/AdmiralCapy~web-evidence-capture` pricingInfos on
 * 2026-12-05.
 */
export default defineEndpoint({
    meta: {
        displayName: "Web Evidence Capture",
        summary: "Screenshots, PDFs and HTML of a page saved in one evidence " +
            "bundle.",
        description: "Captures a public page as an evidence bundle: a " +
            "full-page screenshot, a PDF with a metadata cover, the rendered " +
            "and original HTML, the response details and a SHA-256 hash for " +
            "every file. One row per URL.",
        docsUrl: "https://apify.com/admiralcapy/web-evidence-capture",
        categories: ["web-extraction"],
        notes: [
            "A page that is blocked, disallowed by robots.txt or fails to " +
            "load is free.",
            "Up to 20 links in one run; every captured page is one charge.",
        ],
    },
    endpoint: "/admiralcapy/web-evidence-capture",
    request: {
        method: "POST",
        path: "/v2/acts/AdmiralCapy~web-evidence-capture/runs",
    },
    input: {
        schema: {
            body: zWebEvidenceCaptureBody.required({ urls: true }),
        },
    },
    output: { schema: zWebEvidenceCaptureOutput },
    usage: {
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                actor_start: {
                    kind: UsageModelKind.PER_CALL,
                    label: "base fee",
                    // Business-tier (GOLD) price, pricingInfos 2026-12-05
                    consumes: { credit: "default", amount: 0.00005 },
                },
                capture: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "captures",
                    // Business-tier (GOLD) price, pricingInfos 2026-12-05
                    consumes: { credit: "default", amount: 0.07 },
                },
            },
        },
        // Estimate 0 rows before the run (the billed row count is known
        // only after it): avoids an over-hold on a long list.
        estimate: () => ({ counts: { capture: 0 } }),
    },
});
