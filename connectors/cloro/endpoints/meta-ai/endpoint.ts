import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { assistantConsolidate, assistantEvidence } from "../../schema/usage.ts";
import { zMetaAiBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Ask Meta AI",
        summary:
            "Get Meta AI's answer and cited sources for a prompt, in a chosen country.",
        description: "Run a prompt on Meta AI (meta.ai) as a logged-out " +
            "user in a chosen country, and get the answer as structured " +
            "JSON: the answer text, the cited sources, the inline citation " +
            "pills, and when the answer has them searchedPages (every page " +
            "Meta AI found, cited or not), searchQueries (the web searches " +
            "it ran), mapSearchQueries (its searches for places), " +
            "searchSteps (the step labels), map and places, and " +
            "socialEntities, with optional markdown and HTML. Use it to see " +
            "whether and how Meta AI mentions or cites a brand, a product or " +
            "a page.",
        docsUrl:
            "https://cloro.com/docs/api-reference/endpoint/monitor-meta-ai",
        categories: ["ai-search", "geo"],
        notes: [
            "Billing: 6 credits per request (4 base + 2 sync " +
            "surcharge), plus 2 credits when state is set. An answer " +
            "under 160 characters with no sources, searchedPages, map or " +
            "places (a canned message) costs nothing.",
            "A prompt Meta AI refuses is a 422 PROMPT_REFUSED. It costs " +
            "nothing, and a retry does not help. cloro uses Meta AI without " +
            "a login, and Meta AI then refuses most English 'best X' " +
            "prompts, such as 'What are the best retinol serums?'. It " +
            "answered 'Which CRM do small agencies use most?'.",
            "An answer about places carries map and places, and its " +
            "sources can be empty.",
        ],
    },
    request: { method: "POST", path: "/monitor/meta-ai" },
    input: { schema: { body: zMetaAiBody } },
    // ASYNC RUN. Measured 7-19 s per call (monid drill, 2026-12-13), but
    // cloro retries an engine up to 5 times inside one call, which can take
    // minutes. The run is async on monid's side: start acknowledges it, and
    // the first poll makes the one /v1/monitor call. The poll is the
    // provider's header relay.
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
