import { defineEndpoint, UsageModelKind } from "@shared/core";
import {
    zListUsersPathParams,
    zListUsersQueryParams,
} from "./schema/inputs.ts";

/**
 * `GET /lists/{list_id}/users` — page through the users a list job scraped.
 * The vendor's own reader: scrapely#lists settles on the first page and
 * hands back `next_after_id`, which is a row id (not an authenticated URL),
 * so this endpoint plus the job id is everything a caller needs to read the
 * rest. FREE — users are charged when scraped, never when read.
 */
export default defineEndpoint({
    meta: {
        displayName: "Scrapely List Users",
        summary: "Read the users a follower-list job scraped, page by page.",
        description: "Read the users scraped by a follower / following / " +
            "verified-follower list job, in scrape order: id, handle, " +
            "name, bio, location, website, follower and following counts, " +
            "verified flag, avatar, account creation date and profile URL, " +
            "plus the job itself (`list`). Up to 1000 users per page " +
            "(default 500); page on with `after_id` = `next_after_id` " +
            "until it is null. While the job is still running, call again " +
            "with `after_id` = `last_id` for users added since. Free — the " +
            "users were already paid for when scraped. Start a job with " +
            "scrapely#lists.",
        docsUrl: "https://scrapely.co/documentation",
        categories: ["twitter"],
    },
    /** PUBLIC identity (D22): declared, identical to the vendor's path. */
    endpoint: "/lists/{list_id}/users",
    request: { method: "GET", path: "/lists/{list_id}/users" },
    input: {
        schema: {
            pathParams: zListUsersPathParams,
            queryParams: zListUsersQueryParams,
        },
    },
    timeouts: { requestMs: 30_000, runMs: 35_000 },
    usage: { model: { kind: UsageModelKind.FREE } },
});
