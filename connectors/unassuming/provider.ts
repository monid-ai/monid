import { defineProvider, presets } from "@shared/core";

/**
 * Unassuming AI (unassuming.ai): self-hosted bare-metal AMD GPU inference
 * in Quebec, Canada (`https://unassuming.ai/v1`) running the custom HIP
 * engine `r9k` (Qwen3.8-27B FP8, 256K context, 127.9 tok/s, 2.64x vLLM),
 * alongside a low-cost OpenAI-compatible multi-model inference gateway
 * (`https://api.unassuming.ai/v1`) with strict Zero Data Retention (ZDR)
 * and a 99.9%+ availability target.
 *
 * Benchmark report: https://unassuming.ai/report
 * Auth: `Authorization: Bearer <key>`.
 */
export default defineProvider({
    name: "unassuming",
    meta: {
        displayName: "Unassuming AI",
        summary:
            "Self-hosted Quebec AMD GPU inference (Qwen3.8-27B, 127.9 tok/s, 256K FP8, ZDR) and low-cost multi-model OpenAI-compatible LLM gateway.",
        description:
            "Unassuming AI provides high-throughput, Zero Data Retention " +
            "(ZDR) LLM inference across two OpenAI-compatible endpoints: " +
            "(1) self-hosted owned AMD GPUs in Quebec, Canada serving " +
            "official unmodified FP8 Qwen/Qwen3.8-27B (256K context) on " +
            "the custom HIP engine r9k at 127.9 tok/s (2.64x vLLM), and " +
            "(2) a multi-model gateway serving select DeepSeek, Kimi, GLM, " +
            "and MiniMax models at 70-85% below published list prices " +
            "(with enterprise Claude, GPT, and Gemini access subject to " +
            "provider approval and regional availability). Prompts and " +
            "outputs are never retained or used for training.",
        homepageUrl: "https://unassuming.ai",
        docsUrl: "https://unassuming.ai/report",
        categories: ["llm-inference"],
    },
    auth: { inject: presets.auth.bearer() },
    request: { baseUrl: "https://unassuming.ai" },
    timeouts: { requestMs: 120_000, runMs: 120_000 },
    usage: {
        credits: { default: { label: "US dollars" } },
    },
});
