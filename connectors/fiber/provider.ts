import { defineProvider, presets } from "@shared/core";

/**
 * Fiber AI (fiber.ai) — B2B people and company data for GTM agents:
 * live LinkedIn profile and company fetches, person / company resolution
 * from loose identifiers ("kitchen sink"), reverse email lookup, and a
 * low-cost contact reveal. Six synchronous endpoints against
 * `https://api.fiber.ai/v1`, each id named after the native Monid endpoint
 * (`fiber#person/live-profile`, ...).
 *
 * AUTH: Fiber accepts the key as `body.apiKey`, an `x-api-key` header,
 * or `Authorization: Bearer` (the API's own precedence, in that order).
 * The header keeps the credential out of the request body the engine
 * builds, so `presets.auth.header("x-api-key")` — no `apiKey` field is
 * mirrored on any input schema, and every binding is `.strict()`: the
 * engine forwards the validated body as sent, so a caller's own `apiKey`
 * would otherwise reach Fiber and win over ours.
 *
 * BILLING: Fiber meters in its OWN credits, and every chargeable 2xx
 * carries the authoritative draw as `chargeInfo.creditsCharged` in WHOLE
 * credits (net of any refund). Per-org pricing can differ from the
 * published card, so the pool is Fiber credits and the dollar conversion
 * stays the broker card's job (firecrawl's posture). The pinned per-line
 * amounts on each endpoint are Fiber's platform defaults
 * (`OperationPricingV2Schema` in fiber-ai/common, 2026-11), confirmed
 * against Fiber's usage ledger in Monid's paid dev drill (2026-12-18), and
 * become the per-run cross-check. A receipt of zero is a zero claim, which
 * the engine prunes back to the card, so every endpoint's evidence counts
 * zero when the receipt says Fiber charged nothing.
 */
export default defineProvider({
    name: "fiber",
    meta: {
        displayName: "Fiber AI",
        summary: "Live LinkedIn data, person and company resolution, " +
            "reverse email lookup, and contact reveal.",
        description: "Fiber AI — B2B people and company data built for " +
            "GTM agents. Fetch a LinkedIn profile or company page live " +
            "(work history, education, skills, headcount, firmographics), " +
            "resolve a person or company from whatever you have (name + " +
            "company, email, domain, LinkedIn URL, Crunchbase slug, school, " +
            "location), turn an email address into the person behind it, " +
            "and reveal a person's work email, personal email, or phone " +
            "from a LinkedIn URL or name + company domain. Lookups that " +
            "find nothing cost nothing, except a live profile or company " +
            "lookup, which is charged found or not.",
        homepageUrl: "https://fiber.ai",
        docsUrl: "https://api.fiber.ai/docs",
        categories: ["people-enrichment", "company-enrichment", "linkedin"],
        notes: [
            "Errors carry Fiber's message about the call or its target " +
            "(not found, opted out, cannot be resolved, rate limited, " +
            "invalid input). A problem with the operator's own Fiber " +
            "account answers `provider_unavailable`: retry later.",
            "A person or email on Fiber's opt-out list answers 410 with " +
            "no data and no charge.",
            "Fiber returns `warnings` for request fields it ignored; they " +
            "pass through unchanged.",
        ],
    },
    auth: { inject: presets.auth.header("x-api-key") },
    request: { baseUrl: "https://api.fiber.ai/v1" },
    // Fiber's own recommendedTimeout per route is 30-120 s (lite contact
    // reveal waits on email deliverability checks); the request ceiling
    // covers the slowest, every endpoint is synchronous.
    timeouts: { requestMs: 120_000, runMs: 120_000 },
    usage: {
        /** THE credit system (design D26): one pool, Fiber credits. */
        credits: { default: { label: "Fiber credits" } },
        /** The vendor's OWN claim (design D27): `chargeInfo` is a billing
         *  receipt, not data — pluck the whole node out of the payload
         *  and read `creditsCharged` (whole credits) off it. Plucking the
         *  node also removes `chargeInfo.lowCreditAlert`, which reports
         *  the SHARED Monid account's balance and must never reach a
         *  caller (clay's `period_quota` rule). Entry OMITTED when the
         *  receipt is absent (never `?? 0`) so the derived fold settles;
         *  a present claim WINS and the pinned rates cross-check it. */
        consolidate: ({ data, utils }) => {
            const { value, rest } = utils.json.pluck(
                data.output,
                "$.chargeInfo",
            );
            const charged = value === undefined
                ? undefined
                : utils.json.optionalNum(value, "$.creditsCharged");
            return {
                credits: {
                    ...(charged !== undefined ? { default: charged } : {}),
                },
                output: rest,
            };
        },
    },
    output: {
        /** Presentation only (runs after billing): drop the top-level
         *  `advice` (suggested follow-up calls that name Fiber's routes)
         *  and every `custom_data` (Fiber organization data). The live
         *  endpoints carry what `advice` told a caller as
         *  `servedFromCache`. */
        fromResponse: ({ data, utils }) => {
            const { rest } = utils.json.pluck(data.output, "$.advice");
            return utils.json.omit(rest, ["custom_data"]);
        },
        /** Fiber's error envelope is `{message}` (Fastify's own 4xx adds
         *  `statusCode` / `error`; a 402 adds `outOfCreditsAlert`). Vendor
         *  non-2xx is DATA — the engine zero-bills it. The projection
         *  never returns the raw body. One operator key serves every
         *  caller, so an error about that account (the body carries
         *  `outOfCreditsAlert`, or the message names the API key or says
         *  the account lacks credits) becomes the neutral
         *  `provider_unavailable`, and
         *  Fiber's routing 404 (`Route POST:/v1/... not found`) names no
         *  route. Every other message is about the call or its target and
         *  passes through. */
        fromError: ({ data, utils }) => {
            const said = utils.json.optionalGet(data.output, "$.message");
            const error = utils.json.optionalGet(data.output, "$.error");
            const alert = utils.json.optionalGet(
                data.output,
                "$.outOfCreditsAlert",
            );
            const message = typeof said === "string" ? said : "";
            const lower = message.toLowerCase();
            const neutral = alert !== undefined ||
                lower.includes("api key") ||
                lower.includes("insufficient credit") ||
                lower.includes("out of credit") ||
                lower.includes("not enough credit") ||
                lower.includes("top up");
            const routing = message.startsWith("Route ") &&
                message.includes(":") && message.endsWith(" not found");
            return {
                ...(neutral ? { code: "provider_unavailable" } : {}),
                message: neutral
                    ? "Service temporarily unavailable. Retry later."
                    : routing
                    ? "Upstream route not found"
                    : message !== ""
                    ? message
                    : "Fiber API error",
                ...(!neutral && typeof error === "string" ? { error } : {}),
            };
        },
    },
});
