import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { assistantConsolidate, assistantEvidence } from "../../schema/usage.ts";
import { zGeminiBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Ask Gemini",
        summary:
            "Get Google Gemini's answer and cited sources for a prompt, in a chosen country.",
        description:
            "Run a prompt on Google Gemini, as a logged-out user in a " +
            "chosen country, and get the answer as structured JSON: the " +
            "answer text and the cited sources, the places, shoppingCards, " +
            "images and videos that the answer shows, and searchedPages (pages " +
            "Gemini searched but does not cite), with optional markdown, " +
            "HTML and the raw streaming events. Use it to see whether and " +
            "how Gemini mentions or cites a brand, a product or a page. For " +
            "Google's search-integrated answer use cloro#monitor/aimode; " +
            "for the Google SERP AI Overview use cloro#monitor/google.",
        docsUrl: "https://cloro.com/docs/api-reference/endpoint/monitor-gemini",
        categories: ["ai-search", "geo"],
        notes: [
            "Billing: 6 credits per request (4 base + 2 sync " +
            "surcharge), plus 2 credits when state is set. An answer " +
            "under 160 characters with no sources, searchedPages, places, " +
            "products, images or videos (a refusal or a canned message) " +
            "costs nothing.",
        ],
    },
    request: { method: "POST", path: "/monitor/gemini" },
    input: { schema: { body: zGeminiBody } },
    // ASYNC RUN. Measured 31–38 s per call (monid drill,
    // 2026-09-22, and an end-to-end run, 2026-09-23). The run is async on
    // monid's side: start acknowledges it, and the first poll makes the one
    // /v1/monitor call. The poll is the provider's header relay.
    timeouts: { pollMs: 1_000 },
    lifecycle: {
        start: async () => ({ kind: "RUNNING" }),
        poll: async ({ utils }) => {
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
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                call: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "base fee",
                    description:
                        "4 base credits + 2 sync surcharge; an empty " +
                        "answer is free",
                    consumes: { credit: "default", amount: 6 },
                },
                state_targeting: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "state targeting",
                    description: "US state geo-targeting (state is set)",
                    consumes: { credit: "default", amount: 2 },
                },
            },
        },
        estimate: ({ data }) => ({
            counts: {
                call: 1,
                ...(data.input.body.state !== undefined
                    ? { state_targeting: 1 }
                    : {}),
            },
        }),
        evidence: assistantEvidence,
        consolidate: assistantConsolidate,
    },
});
