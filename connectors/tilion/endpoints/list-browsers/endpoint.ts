import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zListBrowsersQueryParams } from "./schema/inputs.ts";

/**
 * List Browsers - YOUR open sessions, served ENTIRELY from the ownership
 * window (`utils.resources.owned`), never from Tilion's `GET /v1/sessions`:
 * Monid holds ONE Tilion key for every workspace, so the upstream list
 * returns every tenant's sessions (pooled tenancy, the saperly rule). The
 * compiled request documents the vendor route; the start below never
 * calls it.
 */
export default defineEndpoint({
    meta: {
        displayName: "List Browsers",
        summary: "List the browser sessions this workspace has open.",
        description: "List the browser sessions you opened and have not " +
            "closed: each with its session_id (what every session endpoint " +
            "takes), region, exit_tier, persona, created_at and expires_at " +
            "as recorded when it opened. Use it to find sessions you forgot " +
            "to close. A 429 concurrency_limit on Open Browser means " +
            "browser capacity is busy across all users, not only yours: " +
            "close sessions you no longer need, wait a minute and retry. " +
            "For a session's live state read Browser Status.",
        docsUrl: "https://docs.tilion.dev/sessions/sessions",
        categories: ["browser-automation"],
        notes: [
            "Served from your workspace's owned sessions, not from the " +
            "account-wide vendor list; a session that idled out stays " +
            "listed until the platform's next aliveness check releases it.",
        ],
    },
    request: { method: "GET", path: "/sessions" },
    input: { schema: { queryParams: zListBrowsersQueryParams } },
    /** READS with NO key: the reader IS the read. */
    resources: { reads: [{ id: "tilion/browser-session" }] },
    usage: { model: { kind: UsageModelKind.FREE } },
    lifecycle: {
        start: async ({ utils }) => {
            const rows = await utils.resources.owned({
                resource: "tilion/browser-session",
            });
            const $ = utils.json;
            const items = rows.map((row) => ({
                session_id: row.externalId,
                ...($.optionalGet(row.data, "$.region") !== undefined
                    ? { region: $.get(row.data, "$.region") }
                    : {}),
                ...($.optionalGet(row.data, "$.exit_tier") !== undefined
                    ? { exit_tier: $.get(row.data, "$.exit_tier") }
                    : {}),
                ...($.optionalGet(row.data, "$.persona") !== undefined
                    ? { persona: $.get(row.data, "$.persona") }
                    : {}),
                ...($.optionalGet(row.data, "$.created_at") !== undefined
                    ? { created_at: $.get(row.data, "$.created_at") }
                    : {}),
                ...($.optionalGet(row.data, "$.expires_at") !== undefined
                    ? { expires_at: $.get(row.data, "$.expires_at") }
                    : {}),
                ...(row.syncedAt !== undefined
                    ? { synced_at: row.syncedAt }
                    : {}),
            }));
            return {
                kind: "COMPLETED",
                httpStatus: 200,
                output: { sessions: items, count: items.length },
            };
        },
    },
});
