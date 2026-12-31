import { defineProvider, UsageModelKind } from "@shared/core";
import { z } from "zod";

export default defineProvider({
    name: "c2pa-search",
    meta: {
        displayName: "C2PA Search",
        summary:
            "Find public image provenance examples by signer, creator tool, or domain.",
        homepageUrl: "https://c2pa.mutual.solutions",
        docsUrl: "https://c2pa.mutual.solutions/methodology",
        categories: ["image-search"],
    },
    request: { baseUrl: "https://c2pa.mutual.solutions" },
    auth: {
        credentials: z.strictObject({}),
        inject: ({ data }) => data.request,
    },
    usage: { model: { kind: UsageModelKind.FREE } },
});
