import { z } from "zod";

export const zBody = z.strictObject({
    "workload": z.enum([
        "coding",
        "reasoning",
        "general_chat",
        "high_throughput_extraction",
        "agentic_tool_use",
    ]).describe(
        "Target LLM production workload profile used to weight intelligence, Elo, speed and token price.",
    ),
    "max_blended_usd_per_1m": z.number().min(0.05).max(100).describe(
        "Optional maximum blended $/1M token ceiling (e.g. 3.0) to filter out overpriced frontier models.",
    ).optional(),
    "min_tokens_per_sec": z.number().min(5).max(1000).describe(
        "Optional minimum output throughput in tokens/sec (e.g. 80) for real-time UX SLAs.",
    ).optional(),
    "max_ttft_sec": z.number().min(0.1).max(60).describe(
        "Optional maximum Time-To-First-Token latency in seconds (e.g. 1.5).",
    ).optional(),
    "min_quality_score": z.number().min(0).max(100).describe(
        "Optional minimum workload quality score floor (0–100) so low price never masks sub-threshold models.",
    ).optional(),
    "monthly_tokens_millions": z.number().min(1).max(100000).optional()
        .describe(
            "Expected monthly token volume in millions (default 100M) for monthly spend & savings math.",
        ),
    "include_cost_per_task": z.boolean().optional().describe(
        "When true, also pulls Artificial Analysis cost-per-task reasoning-token inflation data.",
    ),
    "previous_report_id": z.string().min(6).max(64).describe(
        "Optional prior R23 report_id to detect primary model or pricing frontier shifts.",
    ).optional(),
    "compare_previous": z.boolean().describe(
        "When true, automatically compares against the latest cached R23 snapshot for this workload.",
    ).optional(),
});
