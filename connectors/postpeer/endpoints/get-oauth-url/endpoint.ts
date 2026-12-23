import { tool } from "../../schema/tool.ts";
import { z } from "zod";
export default tool(
    "get_oauth_url",
    "Start an OAuth flow for a social platform. Returns a URL the end-user opens to authorize the connection. After the user authorizes, PostPeer's callback creates the integration automatically.",
    true,
    z.strictObject({
        platform: z.enum([
            "twitter",
            "instagram",
            "youtube",
            "tiktok",
            "pinterest",
            "linkedin",
            "bluesky",
            "facebook",
            "threads",
            "googlebusiness",
        ]).describe("Social platform to connect"),
        redirectUri: z.string().url().describe(
            "Optional URL to redirect the user to after PostPeer's callback finishes.",
        ).optional(),
        profileId: z.string().regex(/^(?!\.{1,2}$)[^\s\\\/?#%]+$/).describe(
            "Optional profile ID to bind the resulting integration to.",
        ).optional(),
        appId: z.string().regex(/^(?!\.{1,2}$)[^\s\\\/?#%]+$/).describe(
            "Optional BYOK app ID \u2014 connect through the customer's own OAuth app instead of PostPeer's managed app.",
        ).optional(),
    }),
);
