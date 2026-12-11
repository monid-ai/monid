import { z } from "zod";
import { defineEndpoint, type Json, UsageModelKind } from "@shared/core";
import { zConnectPlatform, zProfile } from "../../../schema/common.ts";

export const zConnectAccountBody = z.object({
    profile: zProfile,
    platforms: z.array(zConnectPlatform).min(1).optional().describe(
        "Networks to offer on the connect page. Omit to offer all of " +
            "them. 'x' is X/Twitter.",
    ),
    language: z.enum(["en", "es", "de", "fr", "pt", "pl", "tr"]).optional()
        .describe(
            "Language of the connect page. Omit to follow the visitor's " +
                "browser.",
        ),
    redirectUrl: z.string().url().optional().describe(
        "Where to send the owner once they finish connecting.",
    ),
}).strict();

export default defineEndpoint({
    meta: {
        displayName: "Connect Social Account",
        summary:
            "Get a 48-hour link the account owner opens to connect social accounts to your profile.",
        description:
            "Start connecting social accounts (TikTok, Instagram, YouTube, " +
            "LinkedIn, Facebook, X, Threads, Pinterest, Reddit, Bluesky, " +
            "Google Business) to a profile " +
            "you own. Returns 'url', a link valid for 48 hours: send it to " +
            "the person who owns the social accounts. They log in to each " +
            "network there; no Upload-Post signup. Then call " +
            "/list-accounts until the accounts show up. An agent cannot " +
            "complete this step alone.",
        docsUrl:
            "https://docs.upload-post.com/api/user-profiles#endpoint-generate-jwt-url",
        categories: ["social-publishing"],
        notes: [
            "Connecting the same network again replaces the account on " +
            "that profile; one profile holds one account per network.",
        ],
    },
    endpoint: "/connect-account",
    request: {
        method: "POST",
        path: "/api/uploadposts/users/generate-jwt",
    },
    input: { schema: { body: zConnectAccountBody } },
    resources: {
        uses: [{ id: "upload-post/profile", key: "$.body.profile" }],
    },
    usage: { model: { kind: UsageModelKind.FREE } },
    lifecycle: {
        start: async ({ data, utils }) => {
            const $ = utils.json;
            const body = data.input.body!;
            const res = await utils.http({
                method: "POST",
                path: "/api/uploadposts/users/generate-jwt",
                body: {
                    username: body.profile,
                    ...(body.platforms !== undefined
                        ? { platforms: body.platforms }
                        : {}),
                    ...(body.language !== undefined
                        ? { language: body.language }
                        : {}),
                    ...(body.redirectUrl !== undefined
                        ? { redirect_url: body.redirectUrl }
                        : {}),
                } as Json,
            });
            if (res.status < 200 || res.status >= 300) {
                return {
                    kind: "COMPLETED",
                    httpStatus: res.status,
                    output: res.body,
                };
            }
            return {
                kind: "COMPLETED",
                httpStatus: 200,
                output: {
                    profile: body.profile,
                    url: $.optionalGet(res.body, "$.access_url") ?? null,
                    validFor: $.optionalGet(res.body, "$.duration") ?? null,
                    next: "Send url to the account owner, then call " +
                        "/list-accounts with this profile.",
                } as Json,
            };
        },
    },
});
