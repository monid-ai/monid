import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { assistantConsolidate, assistantEvidence } from "../../schema/usage.ts";
import { zChatgptBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Ask ChatGPT",
        summary:
            "Get ChatGPT's answer to a prompt, with its source list, entities and shopping cards, in a chosen country.",
        description: "Run a prompt on ChatGPT, as a logged-out user " +
            "in a chosen country, with web search forced on, and get the " +
            "answer as structured JSON: the answer text, sources (every " +
            "page ChatGPT used, cited or background), citation pills, " +
            "entities (brands, products, organizations), map places, and " +
            "optionally the query fan-out, shopping cards with prices and " +
            "offers, and ads. Use it to see whether and how ChatGPT " +
            "mentions or cites a brand, a product or a page. This is the " +
            "ChatGPT consumer app, not the OpenAI API: the answer is what " +
            "a user sees.",
        docsUrl:
            "https://cloro.com/docs/api-reference/endpoint/monitor-chatgpt",
        categories: ["ai-search", "geo"],
        notes: [
            "Billing: 7 credits per request (5 base + 2 sync surcharge). " +
            "rawResponse, searchQueries and ads are included. shopping " +
            "adds 0.5 credits for each product whose offers load. state " +
            "adds 2 credits. An answer under 160 characters with no " +
            "sources, products, map places or ads (a refusal or a canned " +
            "message) costs nothing.",
            "A prompt whose answer ChatGPT withdraws on every attempt is a " +
            "422 PROMPT_REFUSED. It costs nothing, and a retry does not help.",
            "sources is every page ChatGPT used, not the list of " +
            "citations. A source's footnote is false for a page the answer " +
            "links in its text, and true for a page ChatGPT used but does " +
            "not link. citationPills can also list footnote=true sources, " +
            "so use footnote, not citationPills, to tell which sources the " +
            "answer cites.",
        ],
    },
    request: { method: "POST", path: "/monitor/chatgpt" },
    input: { schema: { body: zChatgptBody } },
    // ASYNC RUN. Measured 16–58 s per call, with one call at 91 s and one at 162 s (monid drill,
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
                        "5 base credits + 2 sync surcharge; an empty " +
                        "answer is free",
                    consumes: { credit: "default", amount: 7 },
                },
                shopping_product: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "shopping product",
                    description: "each product whose offers load, when " +
                        "shopping is set",
                    consumes: { credit: "default", amount: 0.5 },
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
        /** The product count is known only after the scrape; the hold
         *  covers 4 products. */
        estimate: ({ data }) => {
            const body = data.input.body;
            return {
                counts: {
                    call: 1,
                    ...(body.include?.shopping === true
                        ? { shopping_product: 4 }
                        : {}),
                    ...(body.state !== undefined ? { state_targeting: 1 } : {}),
                },
            };
        },
        /** The response does not carry the count of products that loaded:
         *  X-Credits-Charged settles the shopping charge. */
        evidence: assistantEvidence,
        consolidate: assistantConsolidate,
    },
});
