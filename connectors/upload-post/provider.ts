import { defineProvider } from "@shared/core";

/**
 * Upload-Post (https://upload-post.com) — publish and schedule videos,
 * photos and text to TikTok, Instagram, YouTube, LinkedIn, Facebook, X,
 * Threads, Pinterest, Reddit, Bluesky and Google Business through one API.
 * Authored by the Upload-Post team against the public docs
 * (https://docs.upload-post.com).
 *
 * `Authorization: Apikey <key>` REST on `https://api.upload-post.com`. The
 * key belongs to ONE pooled Monid account, so the ownership machinery
 * carries the tenancy:
 *
 *   - THE PROFILE IS THE OWNED RESOURCE (`upload-post/profile`). Upload-Post
 *     already scopes everything a customer publishes to a profile: the
 *     social accounts connect INTO a profile, and every publish names the
 *     profile it posts through (`user`). Every account- or post-scoped
 *     endpoint USES a profile, so a foreign profile is the uniform pre-gate
 *     404, and a publish can only ever reach the accounts connected to a
 *     profile the workspace owns.
 *   - POSTS ARE TAGGED WITH THEIR PROFILE. /create-post sends
 *     `X-External-Id: monid:<profile>`, which Upload-Post echoes on every
 *     status read; /get-status and /cancel-post refuse (404) a post whose
 *     tag or profile is another one.
 *   - NO POOLED LIST IS EVER RELAYED. The profile list is served from the
 *     ownership window, and every output is an allowlist projection.
 *
 * Social accounts are connected by a HUMAN: /connect-account returns a
 * 48-hour link the agent forwards, and /list-accounts shows when the
 * accounts landed on the profile.
 */
export default defineProvider({
    name: "upload-post",
    meta: {
        displayName: "Upload-Post",
        summary:
            "Publish and schedule videos, photos and text to TikTok, Instagram, YouTube, LinkedIn, X and 6 more networks.",
        description: "Upload-Post is a social media publishing API: create " +
            "a profile, send its owner a link to connect their social " +
            "accounts, then publish or schedule a video, a photo carousel " +
            "or a text post to TikTok, Instagram, YouTube, LinkedIn, " +
            "Facebook, X/Twitter, Threads, Pinterest, Reddit, Bluesky and " +
            "Google Business in one call, and follow each network's " +
            "result. Use it to POST content, not to read other people's " +
            "content.",
        homepageUrl: "https://www.upload-post.com",
        docsUrl: "https://docs.upload-post.com",
        categories: ["social-publishing"],
        notes: [
            "Profiles are OWNED RESOURCES: account- and post-scoped " +
            "endpoints only operate on profiles this workspace created; a " +
            "foreign or unknown profile is a uniform 404.",
            "Connecting a social account needs its owner: forward the link " +
            "from /connect-account to them, then check /list-accounts.",
        ],
    },
    auth: {
        /** Upload-Post keys travel as `Authorization: Apikey <key>` (not
         *  Bearer): no preset speaks that scheme, so it is written inline. */
        inject: ({ data }) => ({
            ...data.request,
            headers: {
                ...data.request.headers,
                Authorization: "Apikey " + data.params.apiKey,
            },
        }),
    },
    request: {
        baseUrl: "https://api.upload-post.com",
        headers: { Accept: "application/json" },
    },
    timeouts: { requestMs: 60_000, runMs: 90_000 },
    usage: { credits: { default: { label: "US dollars" } } },
    output: {
        fromError: ({ data, utils }) => {
            const $ = utils.json;
            const message = $.optionalStr(data.output, "$.message") ??
                $.optionalStr(data.output, "$.error");
            const code = $.optionalStr(data.output, "$.error_code");
            return {
                message: message !== undefined && message !== ""
                    ? message
                    : "Upload-Post API error",
                raw: {
                    ...(message !== undefined ? { message } : {}),
                    ...(code !== undefined ? { error_code: code } : {}),
                },
            };
        },
    },
});
