import { defineEndpoint } from "@shared/core";
import { z } from "zod";
import { zSearchQuery } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Search X",
        summary: "Find public posts, media or accounts on X.",
        description:
            "Use feed to choose results and cursor to continue. Set require_live to true to reject expired results and web snippets. Configure MDFROMX_CREDENTIALS_API_KEY for 30 uncached searches per minute and a separate 15-minute allowance per key. Otherwise callers share five uncached searches per minute per IP.",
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
