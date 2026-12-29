import { defineProvider, presets } from "@shared/core";

/**
 * querying.ai — structured answers from consumer AI assistants, search
 * engines, web search/scrape, e-commerce storefronts, social platforms and
 * public ad libraries, all under one Bearer API at `https://api.querying.ai/v1`.
 *
 * EXECUTION MODEL.
 * - `POST /v1/scrape` is purely synchronous and answers in Exa's contents
 *   shape (`{ requestId, results, statuses, searchTime, context? }`) without
 *   a task envelope or credits receipt.
 * - Every other endpoint (`answers/*`, `serp/*`, `search`, `commerce/*`,
 *   `social/*`, `ads/*`) uses querying.ai's hybrid sync-with-async-fallback
 *   protocol: the initial `POST` waits up to 50 s (30 s on `/v1/search`) and
 *   returns `200` with `{ success, task, credits, response }` if the task
 *   finished in time, or `202` (or `200` with `PENDING`/`PROCESSING` on
 *   `/v1/search`) carrying `task.id`. Each task-backed endpoint therefore
 *   authors an identical `lifecycle.start`/`poll` pair (interned to one
 *   fnTable entry per phase) that completes immediately on `200 COMPLETED`
 *   and polls `GET /v1/async/task/{id}` until terminal `COMPLETED`/`FAILED`.
 *   The lifecycle lives on those 19 endpoints rather than here so `/v1/scrape`
 *   keeps pure declarative execution.
 *
 * BILLING.
 * querying.ai meters in querying.ai credits. Every completed task response
 * carries the exact settled charge in `credits.creditsCharged` (and failed
 * tasks settle at 0 credits). `usage.consolidate` below plucks `$.credits`
 * out of the envelope and claims `creditsCharged` as the vendor's source of
 * truth (design D27); on `/v1/scrape`, `$.credits` is absent so the claim is
 * omitted and the per-URL derived fold (`0.3` credits per scraped page)
 * settles the run.
 *
 * TENANT ISOLATION.
 * Because all Monid callers share one querying.ai API key, cross-task and
 * account-scoped controls (`continueFrom`, `select`, `idempotencyKey`,
 * `webhook`, `priority`, `tag`) are deliberately excluded from endpoint
 * inputs.
 */
export default defineProvider({
    name: "queryingai",
    meta: {
        displayName: "querying.ai",
        summary:
            "Consumer AI answers (ChatGPT, Perplexity, Gemini, Google AI, Copilot, Meta AI), Google SERP, web search/scrape, commerce, social and ad libraries.",
        description:
            "querying.ai queries real consumer AI answer engines, search " +
            "surfaces, e-commerce stores, social platforms and public ad " +
            "libraries and returns structured JSON with cited sources, " +
            "entities, shopping cards, places and ads. Use it for GEO " +
            "(measuring brand visibility and citations across ChatGPT, " +
            "Perplexity, Gemini, Google AI Overviews, Google AI Mode, " +
            "Microsoft Copilot, Bing AI Mode and Meta AI), SEO (Google " +
            "Search, News and Places), agentic web search and multi-URL " +
            "scraping, Amazon and Google Shopping intelligence, YouTube " +
            "transcripts, Reddit search, and Meta/Google ad library lookups.",
        homepageUrl: "https://querying.ai",
        docsUrl: "https://docs.querying.ai",
        categories: [
            "ai-search",
            "geo",
            "seo",
            "web-search",
            "web-scraping",
        ],
        notes: [
            "Billed in querying.ai credits. Every completed task returns its " +
            "exact charge in credits.creditsCharged (plucked before output " +
            "delivery); failed tasks and non-2xx API errors settle at 0 " +
            "credits.",
            "Task-backed endpoints wait synchronously (up to 50 s; 30 s on " +
            "/v1/search) and seamlessly fall back to polling " +
            "GET /v1/async/task/{id} when a task runs longer.",
            "/v1/scrape is synchronous and bills 0.3 credits per successfully " +
            "scraped URL.",
        ],
    },
    auth: { inject: presets.auth.bearer() },
    request: {
        baseUrl: "https://api.querying.ai/v1",
        headers: { Accept: "application/json" },
    },
    // Default budget covers /v1/scrape's max livecrawlTimeout (90 s); task
    // endpoints override with a 65 s per-request timeout and 6-minute run cap.
    timeouts: { requestMs: 95_000, runMs: 105_000 },
    usage: {
        credits: {
            default: {
                label: "querying.ai credits",
                description:
                    "account credit balance; each completed task reports exact " +
                    "credits.creditsCharged and failed tasks cost 0 credits",
            },
        },
        consolidate: ({ data, utils }) => {
            const { value, rest } = utils.json.pluck(data.output, "$.credits");
            const charged = value !== undefined && typeof value === "object" &&
                    value !== null
                ? utils.json.optionalNum(value, "$.creditsCharged")
                : undefined;
            return {
                credits: {
                    ...(charged !== undefined ? { default: charged } : {}),
                },
                output: rest,
            };
        },
    },
    output: {
        /**
         * Normalizes all three querying.ai error shapes:
         * 1. Standard HTTP error: `{ success: false, error: { code, message, details?, timestamp } }`
         * 2. Task FAILED envelope: `{ success: true, task: { status: "FAILED" }, error: "CODE: message" }`
         * 3. /v1/scrape HTTP error: `{ requestId, error: "message", tag: "CODE" }`
         */
        fromError: ({ data, utils }) => {
            const errorField = utils.json.optionalGet(data.output, "$.error");
            const message = typeof errorField === "string"
                ? errorField
                : utils.json.optionalGet(data.output, "$.error.message");
            const nestedCode = utils.json.optionalGet(
                data.output,
                "$.error.code",
            );
            const tag = utils.json.optionalGet(data.output, "$.tag");
            const baseCode = typeof nestedCode === "string" && nestedCode !== ""
                ? nestedCode
                : typeof tag === "string" && tag !== ""
                ? tag
                : undefined;
            const errorText = typeof errorField === "string" ? errorField : "";
            const colon = errorText.indexOf(": ");
            const code = baseCode === undefined && colon > 0 &&
                    /^[A-Z][A-Z0-9_]*$/.test(errorText.slice(0, colon))
                ? errorText.slice(0, colon)
                : baseCode;
            return {
                message: typeof message === "string" && message !== ""
                    ? message
                    : "querying.ai API error",
                ...(code !== undefined ? { code } : {}),
                raw: data.output,
            };
        },
    },
});
