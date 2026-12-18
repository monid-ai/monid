import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { assistantConsolidate, assistantEvidence } from "../../schema/usage.ts";
import { zBingAimodeBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Ask Bing AI Mode",
        summary:
            "Get Bing AI Mode's answer and cited sources for a prompt, in a chosen country.",
        description: "Run a prompt on Bing AI Mode, the AI answer page of " +
            "Bing search, as a real user in a chosen country, and get the " +
            "answer as structured JSON: the answer text, sources (url and " +
            "label of the pages the answer cites), the inline citation " +
            "pills, and places when the answer lists them, with optional " +
            "markdown and HTML. Use it to see whether and how Bing's AI " +
            "search mentions or cites a brand, a product or a page.",
        docsUrl:
            "https://cloro.com/docs/api-reference/endpoint/monitor-bing-aimode",
        categories: ["ai-search", "geo"],
        notes: [
            "Billing: 6 credits per request (4 base + 2 sync " +
            "surcharge), plus 2 credits when state is set. An answer " +
            "under 160 characters with no sources or places (a canned " +
            "message) costs nothing.",
            "A prompt Bing refuses (mostly elections, adult content, " +
            "medical symptoms and drugs) is a 422 PROMPT_REFUSED. It costs " +
            "nothing, and a retry does not help.",
        ],
    },
    request: { method: "POST", path: "/monitor/bing/aimode" },
    input: { schema: { body: zBingAimodeBody } },
    // ASYNC RUN. cloro states 20–45 s per sync call. The run is async on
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
