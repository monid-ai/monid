import { defineEndpoint, type Json, UsageModelKind } from "@shared/core";

/** Served from the ownership window: Upload-Post's `GET /users` would list
 *  every tenant of the pooled account. */
export default defineEndpoint({
    meta: {
        displayName: "List Your Profiles",
        summary: "List the Upload-Post profiles your workspace created.",
        description: "List YOUR profiles (profile, name). Use a profile with " +
            "/connect-account, /list-accounts and /create-post. Create " +
            "one with /create-profile if the list is empty.",
        docsUrl: "https://docs.upload-post.com/api/user-profiles",
        categories: ["social-publishing"],
    },
    endpoint: "/list-profiles",
    request: { method: "GET", path: "/api/uploadposts/users" },
    resources: { reads: [{ id: "upload-post/profile" }] },
    usage: { model: { kind: UsageModelKind.FREE } },
    lifecycle: {
        start: async ({ utils }) => {
            const $ = utils.json;
            const rows = await utils.resources.owned({
                resource: "upload-post/profile",
            });
            const items = rows.map((row) => ({
                profile: row.externalId,
                name: $.optionalStr(row.data, "$.name") ?? row.externalId,
            }));
            return {
                kind: "COMPLETED",
                httpStatus: 200,
                output: items as Json,
            };
        },
    },
});
