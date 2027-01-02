import { defineEndpoint } from "@shared/core";
import { zTiktokVideoQueryParams } from "./schema/inputs.ts";

/** GET /tiktok/video — TikTok Video Details. */
export default defineEndpoint({
    meta: {
        displayName: "TikTok Video Details",
        summary:
            "Resolve a TikTok video, photo post or short link into metadata: caption, author, music, hashtags, counts and playback URLs.",
        description:
            "Resolve a TikTok video URL, a vm.tiktok.com short link, a photo-post URL or a raw video ID into its record: caption, author, cover, duration, music, hashtags, mentions, creation time, the play, like, comment, share, download and collect counts, and the playback URLs (with `hd`, the HD one). Suited to checking one specific video an agent was given. List a creator's videos with scrappa#tiktok/user/posts.",
        docsUrl: "https://scrappa.co/docs/tiktok/tiktok_video",
        categories: ["tiktok"],
        notes: [
            "`url` takes a full video URL, a short link, a photo-post URL or the numeric video ID. `hd` (true or false) adds the HD playback URL; without it `hdplay` is null.",
            "Playback URLs are signed and expire, so download soon after the call.",
        ],
    },
    request: { method: "GET", path: "/tiktok/video" },
    input: {
        schema: {
            queryParams: zTiktokVideoQueryParams,
        },
    },
});
