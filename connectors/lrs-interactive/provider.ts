import { defineProvider, presets } from "@shared/core";

export default defineProvider({
    name: "lrs-interactive",
    meta: {
        displayName: "LRS Interactive",
        summary:
            "Pay-per-call research, verification, extraction and Base blockchain data.",
        description:
            "Read-only public web search, static HTML and PDF extraction, URL checks, domain and company website intelligence, SEC filings and Base blockchain analytics. Prepaid USD access.",
        homepageUrl: "https://lrsinteractive.co",
        docsUrl: "https://direct.lrsinteractive.co/openapi.json",
        categories: ["web-search", "web-extraction", "onchain-data"],
        notes: [
            "One fixed USD price per successful request; sends a run-stable idempotency key and a per-operation maximum charge. A replay returns the original receipt, not a new vendor debit.",
        ],
    },
    auth: { inject: presets.auth.bearer() },
    request: {
        baseUrl: "https://direct.lrsinteractive.co",
        headers: { Accept: "application/json" },
    },
    timeouts: { requestMs: 120_000, runMs: 130_000 },
    lifecycle: {
        start: async ({ data, utils }) => {
            const res = await utils.request({
                headers: {
                    ...data.request.headers,
                    "Idempotency-Key": data.run.runId,
                },
            });
            return {
                kind: "COMPLETED",
                httpStatus: res.status,
                output: res.body,
            };
        },
    },
    usage: { credits: { default: { label: "US dollars" } } },
});
