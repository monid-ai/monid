import { defineEndpoint, UsageModelKind } from "@shared/core";

/**
 * /list-inboxes: YOUR inboxes, served entirely from the ownership window
 * (`utils.resources.owned`). Never `GET /v1/inboxes`, which returns every
 * inbox on the shared account.
 */
export default defineEndpoint({
    meta: {
        displayName: "List Your Support Inboxes",
        summary: "List the inboxes you own (inbox_id, address, name).",
        description:
            "List YOUR support inboxes, served from your workspace's owned " +
            "resources. Each item has the inbox_id that every ticket " +
            "endpoint takes, its email address, and its name.",
        docsUrl: "https://ticketdesk.ai/docs/api",
        categories: ["customer-support"],
    },
    endpoint: "/list-inboxes",
    request: { method: "GET", path: "/inboxes" },
    /** READS with NO key: the reader IS the read. */
    resources: { reads: [{ id: "ticketdesk/inbox" }] },
    usage: { model: { kind: UsageModelKind.FREE } },
    lifecycle: {
        start: async ({ utils }) => {
            const $ = utils.json;
            const rows = await utils.resources.owned({
                resource: "ticketdesk/inbox",
            });
            // the response ALLOWLIST, never raw rows
            const items = rows.map((row) => ({
                inbox_id: row.externalId,
                email: $.optionalStr(row.data, "$.email") ?? "",
                name: $.optionalStr(row.data, "$.name") ?? "",
                ...(row.syncedAt !== undefined
                    ? { synced_at: row.syncedAt }
                    : {}),
            }));
            return { kind: "COMPLETED", httpStatus: 200, output: items };
        },
    },
});
