import { defineProvider, presets } from "@shared/core";

/**
 * MiroMiro (miromiro.app) — reads the design of a public web page: a
 * section as code (Tailwind, HTML, React, Vue, Elementor, Shopify), the
 * brand, the design tokens, a DESIGN.md file, and the media the page uses.
 * Twelve synchronous GET endpoints on ONE wire surface,
 * `https://miromiro.app/api/v1/<path>`, Bearer auth, input as scalar query
 * params. Results come back inline; nothing polls.
 *
 * BILLING. MiroMiro meters ONE pool of API credits per account at
 * published per-endpoint rates (https://miromiro.app/api/pricing, checked
 * 2026-12-11), and every JSON response reports what THIS call drew in
 * `usage.creditsSpent`: the list rate, plus 5 when render=true actually
 * ran a browser, and 0 when the 24-hour cache served it. So every endpoint
 * meters PER_UNIT in credits and its evidence IS that count — a cache hit
 * settles at 0 because the vendor charged 0. The estimate is the list rate
 * read from the request.
 *
 * The rest of `usage` (creditsThisMonth, monthlyLimit, remaining,
 * packCredits, warning, topUpUrl) describes OUR account — its balance and
 * a signed link that tops it up — so the provider consolidate strips the
 * whole object before any output is built, and `fromError` never relays
 * the quota and billing messages, which carry the same link.
 */
export default defineProvider({
    name: "miromiro",
    meta: {
        displayName: "MiroMiro",
        summary:
            "Read a web page's design: sections as code, brand, design tokens, DESIGN.md and media.",
        description: "Point it at a public web page and get its design " +
            "back as data: any section as clean, paste-ready code (Tailwind, " +
            "HTML + CSS, React, Vue, or an importable Elementor template or " +
            "Shopify section) with hover states, breakpoints and the exact " +
            "colors and spacing; a whole page as code; the brand (logo, " +
            "color roles, fonts, social profiles); every design token as " +
            "JSON, CSS variables, a Tailwind config or W3C tokens; a " +
            "DESIGN.md file for coding agents; and the images, SVGs, fonts, " +
            "videos, audio and Lottie files the page uses, as URLs. Code " +
            "is read in a real browser. For studying how a design is built, " +
            "moving your own or a client's site to a new stack, or " +
            "matching a brand.",
        homepageUrl: "https://miromiro.app/api",
        docsUrl: "https://miromiro.app/api/docs",
        categories: ["web-extraction"],
        notes: [
            "Reads one public page per call: not for web search, page " +
            "text, or pages behind a login.",
            "Identical calls within 24 hours are served from cache at 0 " +
            "credits; fresh=true skips the cache and is charged normally.",
            "Failed calls are never charged.",
            "Text, logos, images and font files belong to the site owner: " +
            "they are returned for reference, or for sites the caller owns " +
            "or is licensed to use.",
        ],
    },
    auth: { inject: presets.auth.bearer() },
    request: { baseUrl: "https://miromiro.app/api/v1" },
    // The API's functions run for at most 60 s; the slack covers the
    // network on top.
    timeouts: { requestMs: 70_000, runMs: 70_000 },
    usage: {
        /** THE credit system: MiroMiro meters ONE pool of API credits per
         *  account (monthly plan credits plus never-expiring packs, drawn
         *  as one balance), so the pool is that unit and the id is
         *  `default`. The money value of a credit is the broker card's
         *  job, not the doc's. */
        credits: {
            default: {
                label: "MiroMiro API credits",
                description: "the account's API credit balance; each " +
                    "endpoint states its published draw",
            },
        },
        /** The vendor's own count of what this call drew. Strict: every
         *  JSON success carries it, so a missing one is a broken
         *  envelope, never a silent zero. Endpoints with text formats
         *  (extract, design-md) override with a list-rate fallback. */
        evidence: ({ data, utils }) => ({
            counts: {
                CREDIT: utils.json.num(data.output, "$.usage.creditsSpent"),
            },
        }),
        /** Strip the `usage` object: it is OUR account's balance and a
         *  signed top-up link, never the caller's. The evidence above
         *  already counted the credits, so nothing is claimed here. Text
         *  formats (a CSS block, a DESIGN.md file) carry no envelope and
         *  pass through. */
        consolidate: ({ data, utils }) => {
            if (
                typeof data.output !== "object" || data.output === null ||
                Array.isArray(data.output)
            ) {
                return { credits: {} };
            }
            const { rest } = utils.json.pluck(data.output, "$.usage");
            return { credits: {}, output: rest };
        },
    },
    output: {
        /** MiroMiro errors are real non-2xx bodies:
         *  `{ error, url, statusCode, statusMessage, message,
         *  data: { code, requestId } }`. The digest keeps the code and the
         *  message, which says what to do (a selector that matched
         *  nothing lists the sections that exist). The account-side codes
         *  are different: their messages describe OUR plan and carry a
         *  signed top-up link, so they are replaced and stripped. */
        fromError: ({ data, utils }) => {
            if (
                typeof data.output !== "object" || data.output === null ||
                Array.isArray(data.output)
            ) {
                return {
                    message: "MiroMiro API error",
                    raw: data.output,
                };
            }
            const code = utils.json.optionalGet(data.output, "$.data.code");
            const message = utils.json.optionalGet(data.output, "$.message");
            const account = typeof code === "string" && [
                "invalid_api_key",
                "billing_issue",
                "quota_exceeded",
                "key_limit_reached",
                "site_requires_plan",
            ].includes(code);
            return {
                message: account
                    ? "The MiroMiro account behind this connector cannot " +
                        "serve the call (" + code + "). Nothing was charged."
                    : typeof message === "string" && message !== ""
                    ? message
                    : "MiroMiro API error",
                ...(typeof code === "string" ? { code } : {}),
                raw: account
                    ? utils.json.omit(data.output, ["message", "statusMessage"])
                    : data.output,
            };
        },
    },
});
