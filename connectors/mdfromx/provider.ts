import { defineProvider, UsageModelKind } from "@shared/core";
import { z } from "zod";

export default defineProvider({
    name: "mdfromx",
    meta: {
        displayName: "mdfromx",
        summary: "Read public X posts as Markdown and JSON.",
        description:
            "Turn a public X or Twitter link into readable Markdown and structured post data. No API key or X login required.",
        homepageUrl: "https://mdfromx.com",
        docsUrl: "https://mdfromx.com/docs",
        categories: ["web-scraping"],
    },
    auth: {
        // The engine may resolve a fallback apiKey for an empty shape.
        // This public endpoint never forwards credentials.
        credentials: z.looseObject({}),
        inject: ({ data }) => data.request,
    },
    request: { baseUrl: "https://mdfromx.com/api/v1" },
    usage: { model: { kind: UsageModelKind.FREE } },
});
