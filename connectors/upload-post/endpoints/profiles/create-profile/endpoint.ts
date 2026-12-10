import { z } from "zod";
import { defineEndpoint, type Json, UsageModelKind } from "@shared/core";

export const zCreateProfileBody = z.object({
    name: z.string().min(1).max(100).describe(
        "A name for the profile, usually the brand or person whose " +
            "accounts it will hold (e.g. 'Acme Corp'). Shown on the " +
            "connect page.",
    ),
}).strict();

export default defineEndpoint({
    meta: {
        displayName: "Create Profile",
        summary:
            "Create a profile to connect social accounts into; free, and the first step before publishing.",
        description:
            "Create an Upload-Post profile owned by your workspace. A " +
            "profile holds the social accounts of one brand or person: " +
            "next, call /connect-account with the returned 'profile' to " +
            "get a link the account owner opens to connect TikTok, " +
            "Instagram, YouTube, LinkedIn, X and the rest. Create one " +
            "profile per brand and reuse it for every post (find existing " +
            "ones with /list-profiles).",
        docsUrl: "https://docs.upload-post.com/api/user-profiles",
        categories: ["social-publishing"],
    },
    endpoint: "/create-profile",
    request: { method: "POST", path: "/api/uploadposts/users" },
    input: { schema: { body: zCreateProfileBody } },
    resources: {
        provisions: [{
            id: "upload-post/profile",
            seed: ({ data, utils }) => {
                const $ = utils.json;
                const id = $.optionalStr(data.output, "$.profile");
                if (id === undefined) {
                    throw new Error(
                        "upload-post returned success but no readable profile",
                    );
                }
                const name = $.optionalStr(data.output, "$.name") ?? id;
                return {
                    resource: "upload-post/profile",
                    externalId: id,
                    identifier: name,
                    data: { name },
                };
            },
        }],
    },
    usage: { model: { kind: UsageModelKind.FREE } },
    lifecycle: {
        /**
         * Profile usernames are unique across the whole pooled account, so
         * two workspaces both asking for "acme" would 409 each other: the
         * upstream username is derived from the run id, and the caller's
         * name rides as the profile's display_name.
         */
        start: async ({ data, utils }) => {
            const $ = utils.json;
            const body = data.input.body!;
            const username = "monid-" +
                data.run.runId.replace(/[^A-Za-z0-9_@-]/g, "-").slice(0, 100);
            const res = await utils.http({
                method: "POST",
                path: "/api/uploadposts/users",
                body: { username, display_name: body.name },
            });
            if (res.status < 200 || res.status >= 300) {
                return {
                    kind: "COMPLETED",
                    httpStatus: res.status,
                    output: res.body,
                };
            }
            const profile = $.optionalStr(res.body, "$.profile.username") ??
                username;
            return {
                kind: "COMPLETED",
                httpStatus: res.status,
                output: {
                    profile,
                    name: body.name,
                    next: "Call /connect-account with this profile to " +
                        "connect a social account.",
                } as Json,
            };
        },
    },
});
