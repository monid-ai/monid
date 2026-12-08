import { defineEndpoint, UsageModelKind } from "@shared/core";
import {
    zTwitterHandlePathParams,
    zTwitterProfileQueryParams,
} from "./schema/inputs.ts";

/** GET /v1/twitter/profiles/{handle}: one X (Twitter) profile. */
export default defineEndpoint({
    meta: {
        displayName: "Get X (Twitter) Profile",
        summary: "Get an X (Twitter) profile by handle or numeric user id.",
        description: "Get an X (Twitter) profile by handle or numeric user " +
            "id. Returns data.lookupStatus (found, private or not_found), " +
            "the profile (handle, display name, bio, avatar, banner, legacy " +
            "and paid verification, canonical profile URL, protected flag, " +
            "numeric user id, creation time, location, website, pinned " +
            "tweet ids and professional account details) and its metrics " +
            "(followers, following, tweets and likes). List the account's " +
            "tweets with socialfetch#v1/twitter/profiles/{handle}/tweets.",
        docsUrl:
            "https://www.socialfetch.dev/docs/api/v1/twitter/profiles/handle/get",
        categories: ["twitter"],
        notes: [
            "1 credit per call. A not_found or private answer is still " +
            "charged.",
            "A path value that is all digits is read as a user id unless by " +
            "is set to handle.",
        ],
    },
    request: { method: "GET", path: "/v1/twitter/profiles/{handle}" },
    input: {
        schema: {
            pathParams: zTwitterHandlePathParams,
            queryParams: zTwitterProfileQueryParams,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 1 },
        },
    },
});
