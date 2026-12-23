import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { assistantConsolidate, assistantEvidence } from "../../schema/usage.ts";
import { zAimodeBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Ask Google AI Mode",
        summary:
            "Get Google AI Mode's answer, cited sources and products for a prompt, in a chosen country.",
        description: "Run a prompt on Google AI Mode as a logged-out user " +
            "in a chosen country, city or device, and get the answer as " +
            "structured JSON: the answer text, the cited sources, shopping " +
            "cards and inline products, places, videos and ads. Use it to " +
            "see whether and how Google's AI search mentions or cites a " +
            "brand, a product or a page. For the AI Overview on the classic " +
            "SERP use cloro#monitor/google.",
        docsUrl: "https://cloro.com/docs/api-reference/endpoint/monitor-aimode",
        categories: ["ai-search", "geo"],
        notes: [
            "Billing: 6 credits per request (4 base + 2 sync surcharge). " +
            "An answer under 160 characters with no sources, products, " +
            "places, videos or ads (a refusal or a canned message) costs " +
            "nothing.",
            "For the merchant offers of a product in the answer, pass its " +
            "productResultToken to cloro#monitor/google/product within 5 " +
            "minutes. include.expandProducts was removed and is rejected.",
        ],
    },
    request: { method: "POST", path: "/monitor/aimode" },
    input: {
        schema: {
            // cloro requires country or gl. A union survives compilation
            // as anyOf (one required key per arm); a .refine would not.
            body: z.union([
                zAimodeBody.required({ country: true }),
                zAimodeBody.required({ gl: true }),
            ]),
        },
    },
    usage: {
        // one price and no add-on: a COMPOSITE needs two lines
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "base fee",
            description: "4 base credits + 2 sync surcharge; an empty " +
                "answer is free",
            consumes: { credit: "default", amount: 6 },
        },
        estimate: () => ({ counts: { RESULT: 1 } }),
        evidence: assistantEvidence,
        consolidate: assistantConsolidate,
    },
});
