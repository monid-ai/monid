import { defineProvider, presets } from "@shared/core";

/**
 * Anubis Router: one OpenAI-compatible endpoint in front of 100+ language
 * models from Anthropic, OpenAI, Google, DeepSeek, Moonshot, Qwen, Z.ai,
 * xAI, MiniMax and others, with automatic fallback between suppliers.
 * `https://api.anubisrouter.com` with `Authorization: Bearer <key>`; one
 * credential (the standard `{apiKey}` shape, `ANUBIS_API_KEY` locally).
 *
 * Pricing is per model and mixed: some models bill per token, others per
 * request, and some are free. A static per-model rate card would drift
 * weekly, so the vendor's own meter is the bill (design D27): a prepaid
 * (credits) key gets `usage.cost` on every non-streamed chat completion,
 * which is the exact USD amount Anubis debited for that call, fallback
 * included. `consolidate` lifts it out of the payload. The chat endpoint's
 * rate card (`schema/usage.ts`) states the same meter in nano-dollars, so
 * the derived fold agrees with the claim.
 *
 * Vendor non-2xx is DATA: errors arrive as the OpenAI envelope
 * `{error: {message, type}}`, which `output.fromError` normalizes.
 */
export default defineProvider({
    name: "anubis",
    meta: {
        displayName: "Anubis Router",
        summary: "One OpenAI-compatible API for 100+ LLMs, billed at the " +
            "exact per-call cost.",
        description: "Anubis Router is an LLM gateway: one chat-completions " +
            "API in front of 100+ models (Claude, GPT, Gemini, DeepSeek, " +
            "Kimi, Qwen, GLM, Grok, MiniMax and more), with automatic " +
            "fallback between suppliers when one is down. Use it to hand a " +
            "sub-task to a cheaper or stronger model, get a second opinion " +
            "on code or a plan, or run the same prompt on several models. " +
            "Every call reports its exact USD cost, so what is billed is " +
            "what the model actually charged.",
        homepageUrl: "https://anubisrouter.com",
        docsUrl: "https://anubisrouter.com/docs",
        categories: ["llm"],
    },
    auth: {
        inject: presets.auth.bearer(),
        // credentials omitted: default { apiKey: non-empty string }
    },
    request: { baseUrl: "https://api.anubisrouter.com" },
    // Long generations from reasoning models can take minutes.
    timeouts: { requestMs: 300_000, runMs: 300_000 },
    usage: {
        /** THE credit system (design D26): Anubis bills a prepaid USD
         *  balance, so the pool is US dollars (exa, apify). */
        credits: { default: { label: "US dollars" } },
        /** THE vendor's meter (design D27): `usage.cost` is the USD debited
         *  for this call. Pluck it out of the payload (it is a receipt, not
         *  model output); absent means no claim. */
        consolidate: ({ data, utils }) => {
            const { value, rest } = utils.json.pluck(
                data.output,
                "$.usage.cost",
            );
            return {
                credits: {
                    ...(typeof value === "number" ? { default: value } : {}),
                },
                output: rest,
            };
        },
    },
    output: {
        /** OpenAI-style envelope: `{error: {message, type}}`. */
        fromError: ({ data, utils }) => {
            const message = utils.json.optionalGet(
                data.output,
                "$.error.message",
            );
            return {
                message: typeof message === "string" && message !== ""
                    ? message
                    : "Anubis Router error",
                raw: data.output,
            };
        },
    },
});
