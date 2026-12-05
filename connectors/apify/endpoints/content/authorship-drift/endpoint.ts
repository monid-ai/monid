import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zAuthorshipDriftBody } from "./schema/inputs.ts";

/**
 * AdmiralCapy/authorship-drift — Authorship Drift.
 *
 * PURE DATA: the async lifecycle, the error digestion and the generic
 * usage.evidence are inherited leaf-wise from the apify provider; the
 * actor id is baked into the start path (owner/name -> owner~name).
 *
 * Billing: the actor publishes two charge events, the one-time
 * `apify-actor-start` and the primary `document` event. Both are modeled
 * (design D29) at the Business-tier (GOLD) rates read from
 * `GET /v2/acts/AdmiralCapy~authorship-drift` pricingInfos on 2026-12-02.
 *
 * No published dataset-item schema: the actor's output schema is not
 * exposed as storages.dataset.fields, so the endpoint carries no output
 * schema (the scaffold skipped it).
 */
export default defineEndpoint({
    meta: {
        displayName: "Authorship Drift",
        summary: "Scores how far a text's writing style sits from a writer's " +
            "reference samples.",
        description: "Takes three or more reference samples by one writer " +
            "and a list of texts, then returns one row per scored text with " +
            "a delta, a z-score, a percentile, a drift band, the eight " +
            "features that moved and a confidence. Reference samples, " +
            "profile rows, too-short texts and unsupported-language texts " +
            "are free. English text only.",
        docsUrl: "https://apify.com/admiralcapy/authorship-drift",
        categories: ["content-analysis"],
        notes: [
            "English text only; a text below minWords is too_short and " +
            "free, and a non-English text is unsupported_language and free.",
            "Reference samples and texts are split on a line that holds " +
            "only the separator, or uploaded as one plain-text file each.",
        ],
    },
    endpoint: "/admiralcapy/authorship-drift",
    request: {
        method: "POST",
        path: "/v2/acts/AdmiralCapy~authorship-drift/runs",
    },
    input: {
        schema: {
            body: zAuthorshipDriftBody,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                actor_start: {
                    kind: UsageModelKind.PER_CALL,
                    label: "base fee",
                    // Business-tier (GOLD) price, pricingInfos 2026-12-02
                    consumes: { credit: "default", amount: 0.00005 },
                },
                document: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "texts",
                    // Business-tier (GOLD) price, pricingInfos 2026-12-02
                    consumes: { credit: "default", amount: 0.014 },
                },
            },
        },
        // Estimate 0 rows before the run (the billed row count is known
        // only after it).
        estimate: () => ({ counts: { document: 0 } }),
    },
});
