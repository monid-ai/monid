import { defineEndpoint } from "@shared/core";
import { z } from "zod";
import { zSearchQuery } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Search X",
        summary: "Find public posts, media or accounts on X.",
        description:
            "Use feed to choose results and cursor to continue. Set require_live to true to exclude index fallback. Without an mdfromx key, callers on the same host IP share five uncached searches per minute and a separate 15-minute allowance.",
    },
    auth: {
        credentials: z.strictObject({ apiKey: z.string().min(1).optional() }),
        inject: ({ data }) =>
            data.params.apiKey
                ? {
                    ...data.request,
                    headers: {
                        ...data.request.headers,
                        authorization: `Bearer ${data.params.apiKey}`,
                    },
                }
                : data.request,
    },
    request: { method: "GET", path: "/search" },
    input: {
        schema: {
            queryParams: zSearchQuery,
        },
    },
});
