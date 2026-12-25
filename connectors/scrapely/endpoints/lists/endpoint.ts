import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zListCreateBody } from "./schema/inputs.ts";

/**
 * `POST /lists` — scrape the followers, the following, or only the VERIFIED
 * followers of an X handle, as a background job.
 *
 * ASYNC (D10/D21). `POST /lists` answers 201 with a `pending` job and
 * `users_count: 0`; the users are scraped — and CHARGED — afterwards, page by
 * page. A synchronous settle on that 201 would bill nothing for work the
 * vendor bills later, so this endpoint owns a lifecycle:
 *   `POST /lists`                  -> 201 {list: {id, status: pending, ...}}
 *   `GET  /lists/{id}`             -> {list: {status, users_count, charged_usd}}
 *   `GET  /lists/{id}/users`       -> {list, users[], next_after_id, last_id}
 * The poll waits for a terminal status, then reads the FIRST page of users
 * (the vendor's default page, 500) and settles on that envelope. The rest is
 * NOT stitched into one output: the result carries `next_after_id` and the
 * job id (`list.id`), and the vendor's own readers are exposed as FREE
 * endpoints — `scrapely#lists/{list_id}/users` (page on with `after_id`) and
 * `scrapely#lists/{list_id}` (status) — the firecrawl `#crawl/{id}` route.
 *
 * Terminal statuses: `completed`; `stopped` (the operator's data balance ran
 * out midway — the users scraped so far were charged, so this settles as a
 * 200 with them); `failed` (`error` says why, e.g. `handle_not_found`,
 * `account_protected`). A failed job that scraped nobody is free and surfaces
 * as a synthesized error; one that charged pages before failing still
 * settles as a 200 so the bill and the users are not lost.
 *
 * There is NO cancel route upstream. `stop` therefore cancels nothing: it
 * reads the job once and, if it has already finished, SETTLES it (a full
 * COMPLETED envelope, billed like a poll); if it is still pending/running it
 * returns UNRESOLVED — the job keeps scraping and charging upstream up to
 * `max_users`, so the host must reconcile against `list.charged_usd`
 * (readable for free via `scrapely#lists/{list_id}`) before money settles.
 * Settling zero there (the no-stop default, STOPPED_UNSETTLED) would hide a
 * live charge. `max_users` is REQUIRED at the binding (D25) — the vendor
 * trims to it exactly, so `max_users × $0.00001` is a true ceiling for
 * estimate, bill and any reconcile alike.
 *
 * BILLING: $0.00001 per user, same for all three types, charged per page of
 * up to 200 users (100 for verified followers); errors and empty pages are
 * free. Evidence is the job's own `users_count` (the WHOLE job, even when
 * the delivered page holds fewer); the claim is `list.charged_usd`, read on
 * the endpoint because it sits nested on the job, not at the top level.
 */
export default defineEndpoint({
    meta: {
        displayName: "Scrapely Follower Lists",
        summary: "Scrape the followers, following, or verified-only " +
            "followers of any X (Twitter) handle.",
        description: "Scrape an X handle's audience with full profiles: " +
            "every follower ('followers'), every account it follows " +
            "('following'), or ONLY its blue-check verified followers " +
            "('verified_followers') — a filter other X data providers do " +
            "not offer. Each user comes back with id, handle, name, bio, " +
            "location, website, follower and following counts, verified " +
            "flag, avatar, account creation date and profile URL " +
            "(verified-follower rows carry name, handle, bio, avatar and " +
            "verified only — X returns no counts or location for them). " +
            "`max_users` is required and caps the scrape exactly. Runs as " +
            "a background job and returns once it finishes, with the job " +
            "status, the count scraped, and the first 500 users. Read the " +
            "rest with scrapely#lists/{list_id}/users using the job id " +
            "(`list.id`) and `after_id` = `next_after_id`, which is free. " +
            "Paid per user scraped, so a small cap on a huge account costs " +
            "only the cap. Public accounts only: a protected or unknown " +
            "handle fails free. For people matching a description rather " +
            "than one account's audience, use scrapely#people/search.",
        docsUrl: "https://scrapely.co/documentation",
        categories: ["twitter"],
        notes: [
            "A job can wait a few minutes in the vendor's queue before it " +
            "starts; small lists then finish in seconds.",
            "There is no cancel: a job still running when the 30-minute run " +
            "budget ends (or when the run is stopped) keeps scraping " +
            "upstream up to `max_users`, and the run ends UNRESOLVED for " +
            "the host to reconcile. Keep `max_users` to what can finish in " +
            "time and read such a job with scrapely#lists/{list_id}.",
            "`stopped` means the operator's data balance ran out midway; " +
            "the users scraped until then are returned and billed.",
        ],
    },
    request: { method: "POST", path: "/lists" },
    input: {
        schema: {
            // PRIMARY limiting knob — optional upstream (unbounded scrape),
            // required here so the estimate is the caller's own cap (D25).
            body: zListCreateBody.required({ max_users: true }),
        },
    },
    timeouts: { requestMs: 30_000, runMs: 1_800_000, pollMs: 10_000 },
    lifecycle: {
        start: async ({ data, utils, logger }) => {
            logger.info("starting scrapely list", { url: data.request.url });
            const res = await utils.request();
            if (res.status < 200 || res.status >= 300) {
                // 400 bad handle, 402 insufficient balance, 429 — DATA,
                // zero-billed by the engine
                return {
                    kind: "COMPLETED",
                    httpStatus: res.status,
                    output: res.body,
                };
            }
            const listId = utils.json.optionalGet(res.body, "$.list.id");
            if (typeof listId !== "string" || listId === "") {
                throw new Error("Scrapely did not return a list id");
            }
            return { kind: "RUNNING", state: { externalRunId: listId } };
        },
        poll: async ({ data, utils, logger }) => {
            const listId = data.lifecycle.state.externalRunId;
            if (listId === undefined) {
                throw Object.assign(
                    new Error("scrapely poll without externalRunId in state"),
                    { retriable: false },
                );
            }
            const statusUrl = data.request.url + "/" +
                encodeURIComponent(listId);
            let res;
            try {
                res = await utils.http({ method: "GET", url: statusUrl });
            } catch (error) {
                // a timeout or reset on the lookup: same as an unreadable
                // response below — the job may still charge, so stay alive
                logger.warn("scrapely list status read failed", {
                    listId,
                    error: String(error),
                });
                return { kind: "RUNNING", pollAfterMs: 30_000 };
            }
            if (res.status < 200 || res.status >= 300) {
                // the status LOOKUP failed, not the job — which keeps
                // scraping and charging whatever the read said (a 5xx, a
                // 429, or a 401/403/404 from a revoked key). Settling here
                // would bill zero for a job that may still charge, so the
                // run stays alive: a later read settles it, or the run
                // budget ends in stop -> UNRESOLVED for the host to
                // reconcile on list.charged_usd.
                logger.warn("scrapely list status unreadable", {
                    listId,
                    status: res.status,
                });
                return { kind: "RUNNING", pollAfterMs: 30_000 };
            }
            const status = utils.json.optionalGet(res.body, "$.list.status");
            if (
                status === undefined || status === "pending" ||
                status === "running"
            ) {
                return { kind: "RUNNING" };
            }
            const users = utils.json.optionalNum(
                res.body,
                "$.list.users_count",
            ) ?? 0;
            if (status !== "completed" && status !== "stopped" && users === 0) {
                // failed before charging anything: an OURS-synthesized error
                // status (D12), shaped `{error}` so the provider fromError
                // reads the vendor's reason
                const reason = utils.json.optionalGet(res.body, "$.list.error");
                logger.warn("scrapely list did not complete", {
                    listId,
                    status: String(status),
                });
                return {
                    kind: "COMPLETED",
                    httpStatus: 500,
                    providerHttpStatus: 200,
                    output: {
                        error: typeof reason === "string" && reason !== ""
                            ? reason
                            : "Scrapely list " + String(status),
                        list: utils.json.optionalGet(res.body, "$.list") ??
                            null,
                    },
                };
            }
            // terminal with users: hand back the first page of users, which
            // carries the job (`list`) beside them. If that read fails the
            // job is still billed — settle on the status body instead and
            // let the caller read users with the free reader.
            let output = res.body;
            try {
                const page = await utils.http({
                    method: "GET",
                    url: statusUrl + "/users",
                });
                if (page.status >= 200 && page.status < 300) output = page.body;
            } catch (error) {
                // a timeout or reset on this optional read: same fallback
                logger.warn("scrapely list users read failed", {
                    listId,
                    error: String(error),
                });
            }
            return { kind: "COMPLETED", httpStatus: 200, output };
        },
        stop: async ({ data, utils, logger }) => {
            const listId = data.lifecycle.state.externalRunId;
            if (listId === undefined) return;
            const statusUrl = data.request.url + "/" +
                encodeURIComponent(listId);
            // no cancel route, so a job we cannot see finished keeps
            // charging upstream up to max_users — the host must reconcile
            const unresolved = (seen: string) => {
                logger.warn("scrapely list not settled at stop (no cancel)", {
                    listId,
                    seen,
                });
                return {
                    kind: "UNRESOLVED" as const,
                    reason: "Scrapely list " + listId + " is " + seen +
                        " upstream and has no cancel route; it may keep " +
                        "charging up to max_users — reconcile on " +
                        "list.charged_usd",
                    state: { externalRunId: listId },
                };
            };
            let res;
            try {
                res = await utils.http({ method: "GET", url: statusUrl });
            } catch (error) {
                return unresolved("unreadable (" + String(error) + ")");
            }
            if (res.status < 200 || res.status >= 300) {
                return unresolved("unreadable (HTTP " + res.status + ")");
            }
            const status = utils.json.optionalGet(res.body, "$.list.status");
            const users = utils.json.optionalNum(
                res.body,
                "$.list.users_count",
            ) ?? 0;
            if (
                status === "completed" || status === "stopped" ||
                (status === "failed" && users > 0)
            ) {
                // finished between the last poll and the stop: settle it on
                // the job body (users are read with the free reader)
                return { kind: "COMPLETED", httpStatus: 200, output: res.body };
            }
            // failed before charging anything: nothing billed, nothing owed
            if (status === "failed") return;
            return unresolved(String(status));
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "users scraped",
            description: "followers / following / verified followers " +
                "scraped by the job",
            consumes: { credit: "default", amount: 0.00001 },
        },
        /** The vendor trims to `max_users` exactly — the cap IS the
         *  ceiling. */
        estimate: ({ data }) => ({
            counts: { RESULT: data.input.body.max_users },
        }),
        /** The job's own count, authoritative even when the delivered page
         *  holds fewer users than were scraped. */
        evidence: ({ data, utils }) => ({
            counts: {
                RESULT: utils.json.optionalNum(
                    data.output,
                    "$.list.users_count",
                ) ?? 0,
            },
        }),
        /** The meter sits on the job (`list.charged_usd`), so the provider's
         *  top-level read would miss it. Left in place as the job's own
         *  provenance. Entry omitted when absent; a present 0 prunes. */
        consolidate: ({ data, utils }) => {
            const charged = utils.json.optionalNum(
                data.output,
                "$.list.charged_usd",
            );
            return {
                credits: {
                    ...(charged !== undefined ? { default: charged } : {}),
                },
                output: data.output,
            };
        },
    },
});
