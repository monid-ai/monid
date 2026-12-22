import { defineProvider, presets } from "@shared/core";
import { z } from "zod";

/**
 * Waterberry (https://waterberry.prowisebr.com) — high-efficiency structured
 * web data and LinkedIn enrichment gateway. JSON over HTTPS against
 * `https://waterberry.prowisebr.com/v1`, Bearer auth (`wb_live_...` key).
 * Docs: https://waterberry.prowisebr.com/docs
 * OpenAPI 3.1: https://waterberry.prowisebr.com/openapi.yaml
 *
 * BILLING — WATERBERRY'S RECEIPT HEADER SETTLES EVERY RUN.
 * Waterberry returns `X-Waterberry-Credits` (integer credit units charged)
 * and `X-Waterberry-Cost-USD` (exact USD charge) on every 200 response.
 * Unmatched LinkedIn lookups (`found: false`) return HTTP 200 with
 * `X-Waterberry-Credits: 0` ($0.00). Following the leewou header-receipt
 * pattern, `lifecycle.start` relays `x-waterberry-credits` into state,
 * `usage.evidence` counts that exact receipt under `Unit.CREDIT`, and
 * `usage.consolidate` claims the same number — so misses settle cleanly at 0.
 */
export default defineProvider({
    name: "waterberry",
    meta: {
        displayName: "Waterberry",
        summary:
            "Structured LinkedIn profiles & companies ($0.0023/match, miss=$0), Google Maps, Instagram, TikTok, Reddit, Amazon, and YouTube transcripts.",
        description:
            "Waterberry is a low-cost, cache-accelerated REST gateway for " +
            "structured public web data. Extract complete LinkedIn person " +
            "and company profiles from a URL or bare handle for 1 credit " +
            "($0.0023 direct; misses with found: false bill $0.00), search " +
            "Google Maps businesses, read Instagram and TikTok profiles, " +
            "fetch Reddit subreddit feeds, read Amazon product pricing and " +
            "stock with optional postal-code localization, and pull " +
            "timestamped YouTube transcripts as clean Markdown. One bearer " +
            "token, gzip streaming, and sub-millisecond L1/L2 caching.",
        homepageUrl: "https://waterberry.prowisebr.com",
        docsUrl: "https://waterberry.prowisebr.com/docs",
        categories: [
            "linkedin",
            "people-enrichment",
            "company-enrichment",
            "maps",
            "instagram",
            "tiktok",
            "reddit",
            "amazon",
            "youtube",
        ],
        notes: [
            "Prepaid USD credits ($0.0023/credit direct; $0.00224/credit on " +
            "Monid channel). Unmatched LinkedIn lookups (found: false) and " +
            "all 4xx/5xx errors settle at 0 credits ($0.00).",
            "Every response carries X-Waterberry-Credits, " +
            "X-Waterberry-Cost-USD, and X-Waterberry-Cache headers.",
            "GET /v1/me is a free ($0.00) credential verification probe.",
        ],
    },
    auth: { inject: presets.auth.bearer() },
    request: {
        baseUrl: "https://waterberry.prowisebr.com/v1",
        headers: {
            Accept: "application/json",
            "X-Waterberry-Channel": "monid",
        },
    },
    timeouts: { requestMs: 45_000, runMs: 60_000 },
    lifecycle: {
        state: z.strictObject({
            creditsCharged: z.number().int().nonnegative().optional()
                .describe(
                    "Billable Waterberry credits reported in X-Waterberry-Credits.",
                ),
        }),
        start: async ({ utils }) => {
            const response = await utils.request();
            const raw = response.headers["x-credits-charged"] ??
                response.headers["x-waterberry-credits"];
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
        credits: {
            default: {
                label: "Waterberry credits",
                description:
                    "Waterberry API credits ($0.0023 USD/credit direct, " +
                    "$0.00224 USD/credit on Monid; misses bill 0).",
            },
        },
        evidence: ({ data, utils }) => {
            if (data.usage.model.kind !== "PER_UNIT") return { counts: {} };
            const charged = utils.json.optionalNum(
                data.lifecycle?.state ?? null,
                "$.data.creditsCharged",
            );
            return {
                counts: charged === undefined
                    ? {}
                    : { [data.usage.model.unit]: charged },
            };
        },
        consolidate: ({ data, utils }) => {
            const charged = data.usage.model.kind === "PER_UNIT"
                ? utils.json.optionalNum(
                    data.lifecycle?.state ?? null,
                    "$.data.creditsCharged",
                )
                : undefined;
            return {
                credits: {
                    ...(charged !== undefined ? { default: charged } : {}),
                },
            };
        },
    },
    output: {
        fromError: ({ data, utils }) => {
            const message = utils.json.optionalGet(
                data.output,
                "$.error.message",
            );
            const code = utils.json.optionalGet(data.output, "$.error.code");
            return {
                message: typeof message === "string" && message !== ""
                    ? message
                    : "Waterberry API error",
                ...(typeof code === "string" ? { code } : {}),
                raw: data.output,
            };
        },
    },
});
