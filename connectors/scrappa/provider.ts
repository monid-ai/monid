import { defineProvider, presets, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";

/**
 * Scrappa (scrappa.co) — live structured data from the sites people search
 * and shop on: Google (Maps, News, Images, Autocomplete, Trends,
 * Flights, Hotels, Jobs, Shopping), YouTube, Trustpilot, Kununu, LinkedIn,
 * Amazon, Indeed, Vinted, Geizhals, idealo, ImmoScout24, Immowelt, Idealista,
 * Taobao and Baidu, plus the social networks (TikTok, Instagram, X, Facebook
 * and the Meta Ad Library, Reddit, Threads, Bluesky, Pinterest, Telegram,
 * LinkedIn posts) and web scraping (a page as markdown, a site map, a
 * crawl, an impressum). Synchronous JSON calls on ONE host,
 * `https://scrappa.co/api/<source>/<operation>`, with ONE `X-API-KEY` header.
 * The vendor's catalog is far larger (3,800+ operations); this connector
 * carries the hand-written, highest-value subset, and the ids mirror the
 * vendor paths so more operations can follow without renaming.
 *
 * BILLING (verified against the vendor's source and live calls,
 * 2026-12-08): Scrappa sells prepaid credits (list price $0.30 per 1,000,
 * $0.20 per 1,000 on the largest pack). A successful call costs the
 * operation's credits and a failed call (any non-2xx) costs nothing: 1
 * credit on almost every endpoint of this connector, plus a per-page charge
 * on multi-page reads (`maps/reviews`, one credit per page; `web-scraper/
 * crawl`, one credit per page fetched over HTTP and three per page that
 * needed a browser). Whether an
 * EMPTY 200 is charged is the operation's own business: Maps, Amazon,
 * Vinted, Geizhals, Trustpilot and YouTube charge it, Google
 * Jobs answered an empty 200 at no charge. The dollar conversion belongs to
 * the broker card, not the doc; the pool is the vendor's own credits.
 *
 * THE METER. Every response, errors included, carries `X-Credits-Charged`,
 * the exact number of credits the call drew (0 for a failed or free call).
 * A lifecycle relay (the cloro pattern) carries it into state and
 * `usage.consolidate` claims it, so a surcharge or a per-key price the card
 * does not know settles at what was charged, with `usage.mismatch.derived`
 * beside it. A header that is missing or malformed leaves the derived fold
 * to settle. The card is a flat `RESULT` line of one call, counted 1 by
 * default and 0 when the vendor states a 2xx was free; the dearer
 * operations override the amount.
 *
 * INPUT. Scrappa validates booleans with Laravel's `boolean` rule, which
 * accepts `1` and `0` but rejects the strings `true` and `false` on many
 * operations (verified live on `flights/one-way`). The provider hook
 * therefore sends every boolean as `1` or `0`.
 *
 * Timeouts: most live scrapes answer in 1-10 seconds, a YouTube transcript
 * took 18 and a round-trip flight search 57 (2026-12-08); the 120 s budget
 * leaves room for the slow ones.
 */
export default defineProvider({
    name: "scrappa",
    meta: {
        displayName: "Scrappa",
        summary:
            "Live social media (TikTok, Instagram, X, Facebook, Reddit), " +
            "web scraping, Google, YouTube, reviews, jobs, price-comparison " +
            "and real-estate data as clean JSON.",
        description:
            "Scrappa turns the sites people search, review, shop and " +
            "hire on into structured JSON with one key and a flat price " +
            "per call (the multi-page reads charge per page). This connector covers social media (TikTok, " +
            "Instagram, X, Facebook and the Meta Ad Library, Reddit, " +
            "Threads, Bluesky, Pinterest, Telegram and LinkedIn company " +
            "posts: profiles, posts, comments, search and transcripts), " +
            "web scraping (any page as markdown or JSON, site maps, " +
            "multi-page crawls, impressum data), Google Maps " +
            "(places, details, reviews), Google News, Images, Autocomplete, " +
            "Trends, Flights, Hotels, Jobs and Shopping, YouTube (search, " +
            "video details, transcripts, comments), Trustpilot and Kununu " +
            "reviews, LinkedIn companies and profiles, Amazon, " +
            "Indeed, Vinted, Geizhals and idealo price comparison, " +
            "ImmoScout24, Immowelt and Idealista real estate, and the " +
            "Chinese platforms Taobao and Baidu. Every call scrapes the " +
            "source live, so results are current at query time. Strong " +
            "on sources other catalogs do not carry: DACH review and job " +
            "sites, European marketplaces and property portals.",
        homepageUrl: "https://scrappa.co",
        docsUrl: "https://scrappa.co/docs",
        categories: ["social-media", "web-scraping", "maps"],
        /** Provider-wide caveats (concatenated before each endpoint's). */
        notes: [
            "One credit per successful call. Two reads charge per page: " +
            "`maps/reviews` one credit per page, and `web-scraper/crawl` " +
            "one credit per page fetched over HTTP and three per page that " +
            "needed a browser. Each endpoint states its own. Every non-2xx " +
            "(401 bad key, 403 out of credits, 422 bad parameter, 429, " +
            "503) is free.",

            "The X-Credits-Charged response header settles the bill: it " +
            "is the exact credits the call drew, so a surcharge or a " +
            "per-key price is billed as charged.",

            "Out of credits is HTTP 403 with an error text containing " +
            "'ran out of credits' (not 402). A bad or missing key is 401.",

            "Concurrency is 48 parallel requests per key; further " +
            "requests answer HTTP 429. Wait and retry.",

            "Whether an empty 200 is charged depends on the endpoint (Maps, " +
            "Amazon, Vinted, Geizhals, Trustpilot and YouTube charge it, Google Jobs did not when checked). The " +
            "X-Credits-Charged header decides, so usage here follows it.",

            "Booleans go in as true or false and reach the vendor as 1 or " +
            "0, the form its validator accepts on every endpoint.",

            "Pagination cursors in a response (a nextPage, " +
            "next_page_token or continuation value) are opaque: pass " +
            "them back unchanged to the same endpoint's cursor parameter " +
            "(`x-twitter/tweet/conversation` and `youtube/comments` are " +
            "the exceptions; their notes say why).",
        ],
    },
    auth: { inject: presets.auth.header("X-API-KEY") },
    request: {
        baseUrl: "https://scrappa.co/api",
        headers: { Accept: "application/json" },
    },
    timeouts: { requestMs: 120_000, runMs: 125_000 },
    input: {
        /** Booleans travel as `1` / `0`: Laravel's `boolean` rule rejects
         *  the strings "true" and "false" on many Scrappa operations. */
        toRequest: ({ data }) => ({
            ...data.input,
            queryParams: Object.fromEntries(
                Object.entries(data.input.queryParams ?? {}).map((
                    [key, value],
                ) => [
                    key,
                    typeof value === "boolean" ? (value ? "1" : "0") : value,
                ]),
            ),
        }),
    },
    lifecycle: {
        state: z.strictObject({
            creditsCharged: z.number().int().nonnegative().optional(),
        }),
        /** One synchronous call. The relay exists to read the
         *  `X-Credits-Charged` header, which the engine's settle fns cannot
         *  see on the plain path. */
        start: async ({ utils }) => {
            const response = await utils.request();
            const raw = response.headers["x-credits-charged"];
            const parsed = raw !== undefined && /^\d+$/.test(raw.trim())
                ? Number(raw)
                : undefined;
            const creditsCharged =
                parsed !== undefined && Number.isSafeInteger(parsed)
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
        /** THE credit system: Scrappa meters one prepaid pool of credits. */
        credits: {
            default: {
                label: "Scrappa credits",
                description: "the account's prepaid credit balance; every " +
                    "successful call draws the endpoint's credits",
            },
        },
        /** The default card: one call, one credit. Dearer endpoints
         *  override the amount (and keep this unit and these two fns). */
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "successful calls",
            description: "one per successful call, empty results included; " +
                "a call the vendor states was free counts 0",
            consumes: { credit: "default", amount: 1 },
        },
        /** One call per run: the hold is one call. */
        estimate: () => ({ counts: { RESULT: 1 } }),
        /** 1 for a successful call; 0 when the vendor's own meter says a
         *  2xx was free (the header read 0). An absent or malformed header
         *  counts the call. */
        evidence: ({ data, utils }) => {
            const charged = utils.json.optionalGet(
                data.lifecycle?.state ?? null,
                "$.data.creditsCharged",
            );
            return { counts: { RESULT: charged === 0 ? 0 : 1 } };
        },
        /** The vendor's meter wins: a positive `X-Credits-Charged` is the
         *  settled credits. A zero or a missing header claims nothing, and
         *  the derived fold (evidence × card) settles. */
        consolidate: ({ data, utils }) => {
            const charged = utils.json.optionalGet(
                data.lifecycle?.state ?? null,
                "$.data.creditsCharged",
            );
            return {
                credits: {
                    ...(typeof charged === "number" && charged > 0
                        ? { default: charged }
                        : {}),
                },
            };
        },
    },
    output: {
        /** Scrappa errors come in three shapes: `{ error, code, status }`
         *  (401, 403), `{ error, error_code, retryable }` or
         *  `{ error: { code, message } }` (a briefly unavailable upstream,
         *  503) and Laravel validation `{ message, errors: { <param>:
         *  [text] } }` (422). The raw body rides under `raw`. */
        fromError: ({ data, utils }) => {
            const error = utils.json.optionalGet(data.output, "$.error");
            const nested = utils.json.optionalGet(
                data.output,
                "$.error.message",
            );
            const message = utils.json.optionalGet(data.output, "$.message");
            const code = utils.json.optionalGet(data.output, "$.code") ??
                utils.json.optionalGet(data.output, "$.error_code") ??
                utils.json.optionalGet(data.output, "$.error.code");
            return {
                message: typeof error === "string" && error !== ""
                    ? error
                    : typeof nested === "string" && nested !== ""
                    ? nested
                    : typeof message === "string" && message !== ""
                    ? message
                    : "Scrappa API error",
                ...(typeof code === "string" ? { code } : {}),
                raw: data.output,
            };
        },
    },
});
