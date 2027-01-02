import { defineEndpoint } from "@shared/core";
import { z } from "zod";
import { mcp, mcpNotes } from "../../schema/mcp.ts";
import { zFetchBody } from "./schema/inputs.ts";

export default defineEndpoint({
    endpoint: "/mcp/fetch",
    meta: {
        displayName: "Parallel Web Fetch",
        summary:
            "Extract focused excerpts or full markdown from up to 20 URLs, free without a key.",
        description:
            "Fetch specific HTTP/HTTPS pages and return focused excerpts " +
            "with source URLs, plus per-URL errors. Supply an objective and " +
            "optional search queries to focus extraction. Request full_content " +
            "only when you need complete markdown; responses can be large.",
        categories: ["web-scraping"],
        notes: mcpNotes,
    },
    ...mcp,
    // A live page fetch typically takes 15-60s, and one unresponsive URL holds
    // back the whole reply. runMs stays at the provider's 120s, which also has
    // to fit the session requests in schema/mcp.ts.
    timeouts: { requestMs: 90_000 },
    input: {
        schema: {
            body: zFetchBody.extend({
                // The compiled schema keeps only this pattern, without flags: a
                // scheme in any case, then a host without whitespace. Parallel
                // accepts whitespace in the path.
                urls: z.array(
                    z.url({ protocol: /^https?$/ })
                        .regex(
                            /^[Hh][Tt][Tt][Pp][Ss]?:\/\/[^\s\/?#]+([\/?#]|$)/,
                        ),
                ).min(1).max(20).describe(
                    "HTTP/HTTPS URLs to extract, up to 20.",
                ),
                objective: zFetchBody.shape.objective.unwrap().unwrap().max(200)
                    .nullable().describe(
                        "What to extract; up to 200 characters.",
                    ).optional(),
            }),
        },
        toRequest: ({ data }) => ({
            body: {
                jsonrpc: "2.0",
                id: 2,
                method: "tools/call",
                params: { name: "web_fetch", arguments: data.input.body ?? {} },
            },
        }),
    },
});
