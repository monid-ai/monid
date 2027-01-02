import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zListStatusPathParams } from "./schema/inputs.ts";

/**
 * `GET /lists/{list_id}` — read a list job's status and progress. The same
 * operation scrapely#lists polls on every tick, exposed so a caller can
 * check a job that outlived its run. FREE: reading a job draws nothing; the
 * users were charged as they were scraped.
 */
export default defineEndpoint({
    meta: {
        displayName: "Scrapely List Status",
        summary: "Check a follower-list job's status, progress and cost.",
        description: "Read a follower / following / verified-follower list " +
            "job by id: its `status` ('pending', 'running', 'completed', " +
            "'stopped' when the data balance ran out, or 'failed' with an " +
            "`error` such as 'handle_not_found' or 'account_protected'), " +
            "users scraped so far, pages, amount charged, and start / " +
            "finish times. Returns no users — read those with " +
            "scrapely#lists/{list_id}/users. Free. Use it on a job " +
            "started by scrapely#lists that was still running when its " +
            "run ended.",
        docsUrl: "https://scrapely.co/documentation",
        categories: ["twitter"],
    },
    /** PUBLIC identity (D22): declared, identical to the vendor's path. */
    endpoint: "/lists/{list_id}",
    request: { method: "GET", path: "/lists/{list_id}" },
    input: { schema: { pathParams: zListStatusPathParams } },
    timeouts: { requestMs: 30_000, runMs: 35_000 },
    usage: { model: { kind: UsageModelKind.FREE } },
});
