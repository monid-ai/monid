import { defineEndpoint, UsageModelKind } from "@shared/core";

/**
 * /list-sandboxes — list YOUR sandboxes, served ENTIRELY from the
 * ownership window (`utils.resources.owned`), NEVER run.cloud's
 * `GET /run-cloud/sandboxes`, which lists every sandbox of Monid's pooled
 * account (the saperly /list-numbers posture: a key-less READS binding).
 */
export default defineEndpoint({
    meta: {
        displayName: "List Your Sandboxes",
        summary: "List the sandboxes you own (id, image, size, creation time).",
        description: "List YOUR sandboxes, served from your workspace's " +
            "owned resources, never run.cloud's pooled list. Each item " +
            "carries the `sandboxId` and what create returned: `image`, " +
            "`name`, `createdAt`, reserved `milliCpu` and `memMb`, " +
            "`timeoutSeconds` and `tags`. A destroyed sandbox leaves the list once " +
            "its release settles; call /get-sandbox for the live state.",
        docsUrl: "https://docs.run.cloud/sandboxes/run-sandbox",
        categories: ["code-execution"],
    },
    endpoint: "/list-sandboxes",
    request: { method: "GET", path: "/run-cloud/sandboxes" },
    /** READS with NO key: the reader IS the read — nothing to gate. */
    resources: { reads: [{ id: "runcloud/sandbox" }] },
    usage: { model: { kind: UsageModelKind.FREE } },
    lifecycle: {
        start: async ({ utils }) => {
            const rows = await utils.resources.owned({
                resource: "runcloud/sandbox",
            });
            // the response ALLOWLIST: never raw rows (no host internals)
            const items = rows.map((row) => ({
                sandboxId: row.externalId,
                ...utils.json.pick(row.data, [
                    "$.image",
                    "$.name",
                    "$.createdAt",
                    "$.milliCpu",
                    "$.memMb",
                    "$.timeoutSeconds",
                    "$.tags",
                ]) as Record<string, never>,
            }));
            return { kind: "COMPLETED", httpStatus: 200, output: items };
        },
    },
});
