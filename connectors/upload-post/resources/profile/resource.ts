import { z } from "zod";
import { defineResource, resourceUsage } from "@shared/core";
import { zProfile } from "../../schema/common.ts";

/**
 * upload-post/profile — the container a workspace's social accounts connect
 * into, and the `user` every publish names. Free to hold (Upload-Post meters
 * publishing, not profiles), so the rate card is the $0 monthly clock.
 *
 * RELEASE deletes the profile: its social connections go with it, and so
 * does any right to publish through them.
 */
export default defineResource({
    slug: "profile",
    meta: {
        displayName: "Profile",
        summary:
            "An Upload-Post profile holding the social accounts you connect.",
        description:
            "A profile owned by this workspace. Social accounts connected " +
            "through /connect-account land in it, and posts publish " +
            "through them. Free to hold; releasing it deletes the profile " +
            "and its connections.",
        docsUrl: "https://docs.upload-post.com/api/user-profiles",
    },
    data: z.strictObject({ name: z.string() }),
    inputs: {
        create: z.object({ name: z.string().min(1).max(100) }),
        release: z.object({ profile: zProfile }),
    },
    usage: resourceUsage.free(),
    lifecycle: {
        verify: async ({ data, utils }) => {
            const res = await utils.http({
                method: "GET",
                path: "/api/uploadposts/users/" +
                    encodeURIComponent(data.resource.externalId),
            });
            if (res.status === 404) {
                return { active: false, inactiveReason: "http_404" };
            }
            if (res.status < 200 || res.status >= 300) {
                throw new Error(
                    "upload-post profile verify failed with HTTP " +
                        res.status,
                );
            }
            return { active: true };
        },
        release: async ({ data, utils }) => {
            const deleted = await utils.http({
                method: "DELETE",
                path: "/api/uploadposts/users",
                body: { username: data.resource.externalId },
            });
            if (
                !(deleted.status >= 200 && deleted.status < 300) &&
                deleted.status !== 404
            ) {
                throw new Error(
                    "upload-post profile delete failed with HTTP " +
                        deleted.status,
                );
            }
            return { released: true };
        },
    },
});
