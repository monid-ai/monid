import { defineProvider, presets } from "@shared/core";

/**
 * Stophy (stophy.dev): web search, page reading and data from single sites
 * over `https://api.stophy.dev` with `Authorization: Bearer <key>`. Every
 * endpoint is a `POST` with a strict JSON body, and every answer is
 * `{success, data, cost_usd, request_id}`.
 *
 * Rate card (https://docs.stophy.dev/pricing, checked 2026-12-29): $0.001
 * per call on every endpoint here. Errors and empty lists are free.
 *
 * `cost_usd` is the vendor's receipt in dollars. `consolidate` lifts it out
 * of the payload and it settles the run (D27). It is null when Stophy does
 * not know the charge; the entry is then omitted and the derived fold
 * decides.
 */
export default defineProvider({
    name: "stophy",
    meta: {
        displayName: "Stophy",
        summary: "Web search, page reading, and data from YouTube, Reddit, " +
            "Google Maps, Amazon and TikTok.",
        description: "Stophy is a web API for agents. Search the web, turn " +
            "a page into Markdown, or get clean data from one site: " +
            "YouTube and TikTok transcripts, Reddit threads, Google Maps " +
            "places and reviews, and Amazon products. Every call that " +
            "returns data costs the same.",
        homepageUrl: "https://stophy.dev",
        docsUrl: "https://docs.stophy.dev",
        categories: ["web-search"],
    },
    auth: { inject: presets.auth.bearer() },
    request: { baseUrl: "https://api.stophy.dev" },
    // Stophy ends a page read or a site tool at 30 s and a search at 60 s.
    timeouts: { requestMs: 65_000, runMs: 65_000 },
    usage: {
        credits: { default: { label: "US dollars" } },
        consolidate: ({ data, utils }) => {
            const { value, rest } = utils.json.pluck(
                data.output,
                "$.cost_usd",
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
        /** `{success: false, error: {code, message, param?}}`. */
        fromError: ({ data, utils }) => {
            const message = utils.json.optionalGet(
                data.output,
                "$.error.message",
            );
            return {
                message: typeof message === "string" && message !== ""
                    ? message
                    : "Stophy error",
                raw: data.output,
            };
        },
    },
});
