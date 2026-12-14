import { defineEndpoint } from "@shared/core";
import { z } from "zod";
import { zDate, zFlag, zPageQuery } from "../../schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Search X",
        summary: "Find public posts, media or accounts on X.",
        description:
            "Use feed to choose results and cursor to continue. Set require_live to true to exclude index fallback. Anonymous live search allows five uncached requests per minute per IP and has a separate 15-minute allowance. An optional mdfromx key raises the allowance.",
        categories: ["web-search"],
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
            queryParams: zPageQuery.extend({
                q: z.string().min(1),
                feed: z.enum([
                    "latest",
                    "top",
                    "photos",
                    "videos",
                    "users",
                    "media",
                ]).optional(),
                since: zDate.optional(),
                until: zDate.optional(),
                require_live: zFlag.optional(),
            }),
        },
    },
});
