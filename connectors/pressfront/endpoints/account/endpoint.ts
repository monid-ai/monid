import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zAccountPathParams, zAccountQueryParams } from "./schema/inputs.ts";

/**
 * `GET /v1/accounts/{handle}`: has this account shown up in a trace before.
 * One marketplace key serves every buyer, so Pressfront answers a marketplace
 * key with the facts only: the name each trace was about and when, how the
 * account took part, its profile then. Never a trace id or a link (another
 * buyer's trace is never a door). $0.05 per lookup that answers; a 400
 * `bad_name` or any other non-2xx bills 0.
 */
export default defineEndpoint({
    meta: {
        displayName: "Pressfront Account Lookup",
        summary: "Has this X or Bluesky account shown up in a Pressfront " +
            "trace before: which names, when, and how it took part.",
        description: "Look up one X or Bluesky account across the traces " +
            "started through this marketplace, newest first. Returns " +
            "`seenIn` (how many traces it appeared in) and, per trace, " +
            "`about` (the name that trace was of), `tracedAt`, `observedAt`, " +
            "`took` (how it took part: reply, quote, mention, liker, " +
            "reposter, subject), `posts`, `profileThen` (its name, " +
            "followers and bio at that time, so renames and changes show as " +
            "history) and `basedIn` (where X says the account is based), " +
            "plus `handles` (every handle the account was seen under). " +
            "Covers traces from Oct 26, 2026 on. It never returns trace ids " +
            "or links: read a trace you started with " +
            "pressfront#traces/{id}/{part}. An account never seen answers " +
            "`seenIn` 0; an account that asked to be hidden answers " +
            "`hidden` true. Public posts only; it never says who anyone is " +
            "in real life.",
        docsUrl: "https://pressfront.co/developers",
        categories: ["twitter"],
    },
    endpoint: "/accounts/{handle}",
    request: { method: "GET", path: "/accounts/{handle}" },
    input: {
        schema: {
            pathParams: zAccountPathParams,
            queryParams: zAccountQueryParams,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            // $0.05 per lookup that answers (pressfront.co/developers)
            consumes: { credit: "default", amount: 0.05 },
            label: "account lookup",
        },
    },
});
