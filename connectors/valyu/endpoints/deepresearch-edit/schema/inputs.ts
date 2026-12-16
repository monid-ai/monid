import { z } from "zod";
import { zTaskIdPathParams } from "../../../schema/common.ts";

// Vendor mirror: https://docs.valyu.ai/api-reference/endpoint/deepresearch-edit-create
// OpenAPI v2.3.0 (verified 2026-12-08). Defaults are left to Valyu.
export const zValyuDeepResearchEditPathParams = zTaskIdPathParams;

const zEditTarget = z.union([
    z.strictObject({
        kind: z.literal("report").describe("Edit the written markdown report."),
    }),
    z.strictObject({
        kind: z.literal("deliverable")
            .describe("Edit one of the task's generated deliverable files."),
        deliverable_id: z.string().min(1)
            .describe(
                "Deliverable ID from the task's deliverables list (e.g. f_01).",
            ),
    }),
]).describe(
    "What to edit: the written report (default) or a specific deliverable file.",
);

const zEditFocus = z.strictObject({
    start_char: z.number().int().min(0)
        .describe(
            "Start UTF-16 offset into base_version markdown; must be given with end_char.",
        )
        .optional(),
    end_char: z.number().int().min(1)
        .describe(
            "End UTF-16 offset into base_version markdown; must exceed start_char.",
        )
        .optional(),
    text: z.string().max(20_000)
        .describe("Highlighted passage text to focus on (max 20,000 chars).")
        .optional(),
    prefix: z.string().max(2_000)
        .describe("Text immediately before text to disambiguate matches.")
        .optional(),
    suffix: z.string().max(2_000)
        .describe("Text immediately after text to disambiguate matches.")
        .optional(),
    section: z.string().min(1).max(300)
        .describe("Section heading to focus on (1-300 chars).")
        .optional(),
    scope: z.enum(["prefer", "strict"])
        .describe(
            "prefer (default) guides to focus; strict rejects changes outside focus.",
        )
        .optional(),
}).describe("Optional pointer to a highlighted passage or section.");

export const zValyuDeepResearchEditBody = z.strictObject({
    instruction: z.string().min(1).max(4_000)
        .describe("Plain-English description of the change (1-4,000 chars)."),
    target: zEditTarget.optional(),
    focus: zEditFocus.optional(),
    base_version: z.number().int().min(1)
        .describe(
            "Expected head version for optimistic concurrency; returns 409 edit.revision_conflict if stale.",
        )
        .optional(),
    citations: z.enum(["stable", "compact"])
        .describe(
            "stable (default) preserves citation numbers; compact renumbers by first appearance.",
        )
        .optional(),
    wait_seconds: z.number().min(0).max(20)
        .describe(
            "Seconds to wait inline (0-20) before returning 202 and polling asynchronously.",
        )
        .optional(),
});
