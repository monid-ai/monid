import { defineProvider, presets } from "@shared/core";

export default defineProvider({
    name: "geo-probe",
    meta: {
        displayName: "GEO Probe",
        summary:
            "Compare ChatGPT web search answers and source links across markets.",
        homepageUrl: "https://humanshot.dev",
        docsUrl: "https://humanshot.dev/marketplace-openapi.json",
        categories: ["ai-search", "geo"],
    },
    auth: { inject: presets.auth.header("x-api-key") },
    request: {
        baseUrl: "https://humanshot.dev",
        headers: { Accept: "application/json" },
    },
    usage: {
        credits: {
            default: { label: "GEO Probe requests" },
        },
    },
});
