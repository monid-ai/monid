import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zLanguagesQueryParams } from "./schema/inputs.ts";

/** GET /v1/dictionaries/languages — List languages */
export default defineEndpoint({
    meta: {
        displayName: "Leewou Languages",
        summary:
            "The language codes the creator and audience language filters take, per platform.",
        description:
            "The languages creators post in on one platform, most common " +
            "first, with the ISO 639-1 codes the language filters of " +
            "leewou#creators/search take: filters.creator.language and " +
            "filters.audience.language.",
        docsUrl:
            "https://api.leewou.com/docs#tag/dictionaries/GET/v1/dictionaries/languages",
        categories: ["influencers", "instagram", "tiktok", "youtube"],
        notes: [
            "Free.",
        ],
    },
    request: { method: "GET", path: "/dictionaries/languages" },
    input: { schema: { queryParams: zLanguagesQueryParams } },
    /** Free: Leewou charges nothing for lookups and dictionaries. */
    usage: { model: { kind: UsageModelKind.FREE } },
});
