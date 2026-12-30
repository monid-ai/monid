import { defineProvider, presets, UsageModelKind } from "@shared/core";

/**
 * Hardline Phone — https://hardlinephone.com
 *
 * The product is a dedicated, physically-located-in-the-US Android phone
 * with a real US number and data plan, rented by subscription and then
 * driven remotely: screenshots, taps, swipes, key presses, text entry, and
 * live diagnostics (battery, Wi-Fi, mobile signal, screen/keyguard state).
 *
 * TRANSPORT SHAPE: the vendor's native API is a single MCP (Model Context
 * Protocol) JSON-RPC 2.0 endpoint, `POST /mcp`, not a per-action REST
 * surface — every tool is `{"method":"tools/call","params":{"name":...,
 * "arguments":{...}}}` against the same URL. Each endpoint in this
 * connector pins its own `params.name` in `input.toRequest` (see e.g.
 * `endpoints/remote-tap/endpoint.ts`) and unwraps `result.content` back
 * into a plain object in `output.fromResponse`, so from the connector's
 * caller this reads like an ordinary one-action-per-endpoint REST API even
 * though the wire format underneath is JSON-RPC.
 *
 * BILLING: FREE at the Monid layer, for every endpoint including the
 * account/billing ones (`#buy_plan`, `#request_topup`,
 * `#confirm_topup_sent`, `#withdraw`). The vendor has no per-call price
 * list — real money moves only vendor-side, out of the caller's own
 * already-funded hardlinephone balance (crypto top-up), never Monid
 * credits. `#buy_plan` and `#withdraw` say so explicitly in their own
 * `meta.description` so a caller doesn't assume the opposite. Every read
 * and every remote-control action (tap, swipe, key, text, screenshot,
 * wake, diagnostics) is unmetered on top of that too, same as the vendor's
 * own MCP server charges nothing extra for them.
 *
 * AUTH: a per-user Bearer API token, generated at
 * https://hardlinephone.com/users/settings — the same token the vendor's
 * own MCP docs page (https://hardlinephone.com/mcp-docs) has callers mint
 * for non-OAuth clients. `presets.auth.bearer()` reads it from
 * `HARDLINEPHONE_CREDENTIALS_API_KEY` (or the bare `HARDLINEPHONE_API_KEY`
 * alias).
 */
export default defineProvider({
    name: "hardlinephone",
    meta: {
        displayName: "Hardline Phone",
        summary: "Remote control of real, dedicated US Android phones.",
        description: "Hardline Phone rents dedicated Android phones " +
            "physically located in the US, each with a real US phone " +
            "number and data plan, and exposes full remote control over " +
            "MCP: screenshots, taps, swipes, key presses, text entry, and " +
            "live diagnostics (battery, Wi-Fi, mobile signal, uptime, " +
            "screen/keyguard state). Reach for this when a task needs an " +
            "actual US-based mobile device and number under programmatic " +
            "control — SMS/OTP verification flows, testing an app on real " +
            "hardware, or anything that needs to look like it is coming " +
            "from a genuine US phone rather than an emulator. A device is " +
            "rented by subscription and paid for out of the caller's own " +
            "hardlinephone balance (crypto top-up), separate from and " +
            "unaffected by Monid usage.",
        homepageUrl: "https://hardlinephone.com",
        docsUrl: "https://hardlinephone.com/mcp-docs",
        categories: ["agentic-phone"],
    },
    auth: {
        inject: presets.auth.bearer(),
        // credentials omitted -> default { apiKey: non-empty string }
        // (HARDLINEPHONE_CREDENTIALS_API_KEY / HARDLINEPHONE_API_KEY)
    },
    request: { baseUrl: "https://hardlinephone.com" },
    timeouts: { requestMs: 20_000, runMs: 20_000 },
    usage: {
        // No vendor price list to pass through -- see the module doc above.
        model: { kind: UsageModelKind.FREE },
    },
    output: {
        /** JSON-RPC error envelopes (401 etc.) keep the same plain
         *  `{ok, message}` shape as fromResponse instead of leaking the raw
         *  transport envelope. */
        fromError: ({ data }) => {
            const body = data.output;
            if (
                body !== null && typeof body === "object" &&
                !Array.isArray(body)
            ) {
                const error = body.error;
                if (typeof error === "string") {
                    return { ok: false, message: error };
                }
                if (
                    error !== null && typeof error === "object" &&
                    !Array.isArray(error) &&
                    typeof error.message === "string"
                ) {
                    return { ok: false, message: error.message };
                }
            }
            return { ok: false, message: "Unknown error" };
        },
    },
});
