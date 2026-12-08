import { defineProvider, presets } from "@shared/core";
import { dollarModel } from "./usage.ts";

/**
 * Valyu (valyu.ai) — search, content extraction, and autonomous DeepResearch.
 *
 * One host (`https://api.valyu.ai`), one `x-api-key` header, and one
 * US-dollar credit pool (`default`). Pricing verified against
 * https://docs.valyu.ai/pricing and https://docs.valyu.ai/api-reference/openapi.json
 * (v2.3.0) on 2026-12-08 (1 credit = $0.00625 at 1,600 credits / $10 PAYG):
 *   - Search (`POST /v1/search`): per returned result, source-dependent;
 *     settled from `total_deduction_dollars` (fallback: sum of result prices).
 *   - Contents (`POST /v1/contents`, sync): $0.00125 (0.2 credits) per
 *     extracted URL, $0.00375 (0.6 credits) with `summary` enabled; failed and
 *     not_found URLs are free; settled from `total_cost_dollars`.
 *   - DeepResearch (`POST /v1/deepresearch/tasks`, async): fixed mode base
 *     price ($0.05 instant, $0.15625 fast, $0.625 standard, $3.125 heavy,
 *     $15.625 max) plus optional URL, deliverable, tool, and OCR surcharges;
 *     settled from `cost_detail.total_usd` / `cost`.
 *   - DeepResearch task reads, edits, versions, sharing, and management
 *     endpoints are FREE and override `consolidate` so status reads never
 *     double-bill.
 *
 * Runtime DeepResearch charges not estimated pre-run (D29 exclusions):
 *   - Agent-discretionary tool invocations (`screenshots` $0.05/capture,
 *     `code_execution` $0.10/run, `browser_use` $0.30/session, org-entitled
 *     `x_search` $0.20/call returning posts).
 *   - Scanned-page OCR ($0.015/page in uploaded or URL files).
 *   - Freeform string deliverables whose file type is chosen by the planner.
 *   All settle cleanly from the completed task's authoritative USD receipt.
 *
 * No provider-level lifecycle: a provider `lifecycle.start` would override
 * synchronous endpoints (`search`, `contents`, and free task-management reads).
 * Async lifecycles live on `deepresearch/tasks` and `deepresearch/tasks/{id}/edit`.
 *
 * Shared-key tenancy: account-wide listings (`GET /v1/deepresearch/list`,
 * `GET /v1/deepresearch/batches`) are omitted because all callers share one
 * API key and listing tasks would expose other tenants' task IDs.
 */
export default defineProvider({
    name: "valyu",
    meta: {
        displayName: "Valyu",
        summary:
            "Search web and proprietary sources, extract URLs, and run autonomous DeepResearch.",
        description:
            "Search across web, news, academic, financial, and proprietary " +
            "sources with Valyu, extract markdown, summaries, or structured " +
            "data from URLs, and run autonomous DeepResearch tasks that " +
            "produce cited reports and deliverables with targeted report " +
            "editing and version control. All endpoints share one API key " +
            "and one US-dollar credit pool.",
        homepageUrl: "https://www.valyu.ai",
        docsUrl: "https://docs.valyu.ai",
        categories: ["web-search", "news-search", "web-extraction", "agents"],
    },
    auth: { inject: presets.auth.header("x-api-key") },
    request: { baseUrl: "https://api.valyu.ai" },
    timeouts: { requestMs: 120_000, runMs: 120_000 },
    usage: {
        credits: { default: { label: "US dollars" } },
        model: dollarModel,
        consolidate: ({ data, utils }) => {
            const search = utils.json.pluck(
                data.output,
                "$.total_deduction_dollars",
            );
            const contents = utils.json.pluck(
                search.rest,
                "$.total_cost_dollars",
            );
            const total = utils.json.optionalNum(
                data.output,
                "$.total_deduction_dollars",
            ) ??
                utils.json.optionalNum(data.output, "$.total_cost_dollars");
            if (total !== undefined && total < 0) {
                throw new Error("Valyu returned a negative cost receipt");
            }
            return {
                credits: { ...(total !== undefined ? { default: total } : {}) },
                output: contents.rest,
            };
        },
        evidence: ({ data, utils }) => {
            const receipt = utils.json.optionalNum(
                data.output,
                "$.total_deduction_dollars",
            ) ??
                utils.json.optionalNum(data.output, "$.total_cost_dollars");
            let total = receipt ?? 0;
            if (receipt === undefined) {
                const results = utils.json.optionalGet(
                    data.output,
                    "$.results",
                );
                if (Array.isArray(results)) {
                    for (const result of results) {
                        if (
                            result !== null && typeof result === "object" &&
                            !Array.isArray(result)
                        ) {
                            // Contents failures and not_found rows are free.
                            // A missing receipt falls back to explicit per-
                            // result prices plus the $0.0025 (0.4 credit) AI
                            // summary surcharge when summary_success is true.
                            if (
                                result.status !== undefined &&
                                result.status !== "success"
                            ) continue;
                            const price = utils.json.optionalNum(
                                result,
                                "$.price",
                            );
                            if (price !== undefined && price < 0) {
                                throw new Error(
                                    "Valyu returned a negative result price",
                                );
                            }
                            const summaryBonus = result.summary_success === true
                                ? 0.0025
                                : 0;
                            total += (price ?? 0) + summaryBonus;
                        }
                    }
                }
            }
            if (total < 0) {
                throw new Error("Valyu returned a negative cost receipt");
            }
            return { counts: { CREDIT: Math.round(total * 1_000_000_000) } };
        },
    },
});
