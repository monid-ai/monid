import { defineProvider, presets } from "@shared/core";
import { z } from "zod";

/**
 * cloro (cloro.com) — structured scrapes of AI assistants and Google
 * and Bing search surfaces. Nine JSON endpoints on ONE wire surface:
 * `POST https://api.cloro.dev/v1/monitor/<engine>`, Bearer auth. Each
 * answers `{ success: true, result: {...} }`.
 *
 * RUN MODE BY MEASURED LATENCY. Google Search, Google News, Google product,
 * AI Mode and Bing Search answer in seconds and run sync: the lifecycle
 * start below makes the call. ChatGPT, Gemini and Bing AI Mode take 10 s to
 * minutes and run async on monid's side: their endpoint start acknowledges
 * the run, and the first poll makes the same single call with this relay.
 * Meta AI runs async too: it answered in 7-19 s, but cloro's own retries
 * inside one call can take minutes.
 *
 * BILLING. cloro bills one pool of credits per organization. A sync
 * request costs the engine's base credits, plus a flat 2-credit sync
 * surcharge, plus the add-ons the request turns on (state targeting,
 * ChatGPT shopping products, Google and Bing AI Overview, extra Google and
 * Bing pages). Each endpoint states that card as one `call` line (base +
 * sync surcharge) and one PER_UNIT line per add-on; AI Mode and Google
 * product have no add-on, so their one line is the whole model.
 * Rate card: https://cloro.com/docs/guides/providers (checked 2026-12-13).
 *
 * The actual charge is the vendor claim (design D27): every 200 carries
 * `X-Credits-Charged`, the credits cloro took for the request,
 * per-organization overrides included. A lifecycle relay (the ahrefs
 * pattern) carries it into state for usage.consolidate. A missing or
 * malformed header falls back to the rate card. Non-2xx responses are not
 * charged by cloro, and the engine settles them at zero.
 *
 * EMPTY ANSWERS ARE FREE TO THE CALLER, although cloro charges them: a
 * refusal from an answer engine, a results page, a news search or a product
 * lookup with nothing in it. So there is no provider-level `consolidate`:
 * each endpoint has its own, which claims the receipt only for an answer
 * that holds something (schema/usage.ts).
 */
export default defineProvider({
    name: "cloro",
    meta: {
        displayName: "cloro",
        summary:
            "Structured answers from ChatGPT, Gemini, Google AI Mode, Bing AI Mode, Meta AI, Google Search, Bing Search and Google News.",
        description: "cloro runs a prompt or a query on a real AI assistant " +
            "or search surface, in a chosen country, and returns the answer " +
            "as structured JSON: the answer text, its sources, shopping " +
            "cards, entities, places and ads, or the full Google " +
            "SERP with organic results, People Also Ask and the AI " +
            "Overview, or the Bing results page with organic results, ads " +
            "and the AI Overview, or the Google News articles for a query. " +
            "It also opens a product that Google Search " +
            "or AI Mode returned and gets its store offers. Use it to " +
            "measure how a brand or a page shows up in AI answers (GEO) and " +
            "in search results (SEO). It returns what a real user in that " +
            "country sees, not a model API completion.",
        homepageUrl: "https://cloro.com",
        docsUrl: "https://cloro.com/docs",
        categories: ["ai-search", "geo", "seo"],
        notes: [
            "Billed in cloro credits: the endpoint's base credits plus a " +
            "2-credit sync surcharge, plus the add-ons the request turns " +
            "on. The X-Credits-Charged response header settles the bill; " +
            "without it, settlement falls back to the published rate card.",
            "An empty answer costs nothing, add-ons included: a refusal or " +
            "a canned message from an AI assistant, a Google or Bing page " +
            "with nothing on it, a news search with no articles, a product " +
            "lookup with no product.",
            "Google Search, Google News, Google product, AI Mode and Bing " +
            "Search answer in seconds and run synchronously. ChatGPT, " +
            "Gemini, Bing AI Mode and Meta AI take from about 10 seconds to " +
            "a few minutes and run asynchronously: the run is acknowledged " +
            "at once and completes on the first poll.",
        ],
    },
    auth: { inject: presets.auth.bearer() },
    request: {
        baseUrl: "https://api.cloro.dev/v1",
        headers: { Accept: "application/json" },
    },
    // cloro starts no new attempt after 5 minutes, but an attempt already
    // running can still finish and is charged (docs, error handling); the
    // request waits 20 s more for it, and the run 10 s more than that.
    timeouts: { requestMs: 320_000, runMs: 330_000 },
    lifecycle: {
        state: z.strictObject({
            creditsCharged: z.number().nonnegative().optional(),
        }),
        start: async ({ utils }) => {
            const response = await utils.request();
            const raw = response.headers["x-credits-charged"];
            // A shopping charge can be fractional (0.5 per product).
            const parsed = raw !== undefined &&
                    /^\d+(\.\d+)?$/.test(raw.trim())
                ? Number(raw)
                : undefined;
            const creditsCharged =
                parsed !== undefined && parsed <= Number.MAX_SAFE_INTEGER
                    ? parsed
                    : undefined;
            return {
                kind: "COMPLETED",
                httpStatus: response.status,
                output: response.body,
                ...(creditsCharged !== undefined
                    ? { state: { data: { creditsCharged } } }
                    : {}),
            };
        },
    },
    usage: {
        credits: {
            default: {
                label: "cloro credits",
                description: "the organization's credit balance; each " +
                    "successful request draws base + sync surcharge + add-ons",
            },
        },
    },
    output: {
        /** cloro errors are non-2xx `{ error: { code, message, details?,
         *  timestamp } }` bodies. The raw body rides under `raw`. */
        fromError: ({ data, utils }) => {
            const message = utils.json.optionalGet(
                data.output,
                "$.error.message",
            );
            const code = utils.json.optionalGet(data.output, "$.error.code");
            return {
                message: typeof message === "string" && message !== ""
                    ? message
                    : "cloro API error",
                ...(typeof code === "string" ? { code } : {}),
                raw: data.output,
            };
        },
    },
});
