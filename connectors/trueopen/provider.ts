import { defineProvider, presets } from "@shared/core";

export default defineProvider({
    name: "trueopen",
    meta: {
        displayName: "TrueOpen",
        summary:
            "Generate illustrations from text with TrueOpen's direct inference API.",
        homepageUrl: "https://trueopen.ai",
        docsUrl: "https://platform.trueopen.ai/guides",
        categories: ["image-generation"],
    },
    auth: { inject: presets.auth.bearer() },
    request: { baseUrl: "https://llm.trueopen.ai" },
    timeouts: { requestMs: 300_000, runMs: 330_000 },
    usage: { credits: { default: { label: "US dollars" } } },
});
