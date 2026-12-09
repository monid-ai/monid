import { z } from "zod";

/** GET /apps/{app_id}/logs path params — the vendor mirror
 *  (https://getfloo.com/blog/what-an-agent-can-do-on-floo-end-to-end,
 *  read 2026-12-08). */
export const zGetLogsPathParams = z.object({
    app_id: z.string().min(1).describe(
        "Floo app id (from Floo's create_app / list_apps flow).",
    ),
}).strict();

/** Floo documents that this call filters by time, severity, service,
 *  cron, search text, environment, and deploy; the public docs do not
 *  publish the parameter names or formats, so only the search-text
 *  filter is NOT guessed at here — the query is declared strict and
 *  empty, and callers re-run unfiltered. Widen this mirror once Floo's
 *  OpenAPI spec names the filters. */
export const zGetLogsQueryParams = z.object({}).strict();
