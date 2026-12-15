import { defineProvider, UsageModelKind } from "@shared/core";
import { z } from "zod";

export default defineProvider({
    name: "mdfromx",
    meta: {
        displayName: "mdfromx",
        summary: "Read and search public X posts and profiles.",
        description:
            "Read posts, threads, replies and profiles, browse followers and following, search X, or build an oEmbed card. No X login required. An optional mdfromx API key raises the search allowance.",
        homepageUrl: "https://mdfromx.com",
        docsUrl: "https://mdfromx.com/docs",
        categories: ["twitter"],
    },
    auth: {
        // The engine may resolve a fallback apiKey for an empty shape.
        // Only search opts into sending a key.
        credentials: z.looseObject({}),
        inject: ({ data }) => data.request,
    },
    request: {
        baseUrl: "https://mdfromx.com/api/v1",
        headers: { accept: "application/json" },
    },
    usage: { model: { kind: UsageModelKind.FREE } },
});
