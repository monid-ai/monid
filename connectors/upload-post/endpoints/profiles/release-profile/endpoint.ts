import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zProfile } from "../../../schema/common.ts";

export const zReleaseProfileBody = z.object({
    profile: zProfile,
}).strict();

export default defineEndpoint({
    meta: {
        displayName: "Release Profile",
        summary: "Delete a profile and the social connections it holds.",
        description: "Release a profile you own: the profile is deleted " +
            "together with its social connections, so nothing can be " +
            "published through them any more. Use it when you no longer " +
            "publish for that brand.",
        docsUrl: "https://docs.upload-post.com/api/user-profiles",
        categories: ["social-publishing"],
    },
    endpoint: "/release-profile",
    request: { method: "DELETE", path: "/api/uploadposts/users" },
    input: { schema: { body: zReleaseProfileBody } },
    resources: {
        releases: [{ id: "upload-post/profile", key: "$.body.profile" }],
    },
    usage: { model: { kind: UsageModelKind.FREE } },
    lifecycle: {
        /** The delete is the resource doc's `release`, run by the host off
         *  the settle mark. */
        start: async ({ data }) => ({
            kind: "COMPLETED",
            httpStatus: 202,
            output: {
                profile: (data.input.body as Record<string, unknown>)
                    .profile as string,
                status: "release_requested",
            },
        }),
    },
});
