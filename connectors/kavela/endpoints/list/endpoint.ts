import { defineEndpoint, type Json, UsageModelKind } from "@shared/core";

/** The pages this workspace owns. Read from Monid, never from the shared key. */
export default defineEndpoint({
    meta: {
        displayName: "List Hosted Pages",
        summary: "List the hosted pages owned by your workspace; free.",
        description:
            "List every Kavela website, HTML page, and form page owned " +
            "by your workspace, with each page's 'siteId', 'url', and " +
            "whether it has a form or is a full app; call /get for its " +
            "live status and 'paidUntil'. Use the returned 'siteId' " +
            "with /get, /update, /answers, and /release.",
        notes: [
            "Free to call. Returns only pages owned by this workspace.",
        ],
        docsUrl: "https://docs.kavela.ai/docs/pages-api",
        categories: ["web-hosting"],
    },
    endpoint: "/list",
    request: { method: "POST", path: "/api/v3/pages/get" },

    timeouts: { requestMs: 60_000, runMs: 75_000 },
    resources: { reads: [{ id: "kavela/page" }] },
    usage: {
        model: { kind: UsageModelKind.FREE },
    },
    lifecycle: {
        start: async ({ utils }) => {
            const $ = utils.json;
            const rows = await utils.resources.owned({
                resource: "kavela/page",
            });
            return {
                kind: "COMPLETED",
                httpStatus: 200,
                output: rows.map((row) => ({
                    siteId: row.externalId,
                    url: $.optionalStr(row.data, "$.url") ?? null,
                    form: $.optionalGet(row.data, "$.form") === true,
                    app: $.optionalGet(row.data, "$.app") === true,
                })) as Json,
            };
        },
    },
});
