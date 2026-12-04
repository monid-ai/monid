import { z } from "zod";

/**
 * Shared zod pieces for the HeyGen endpoint inputs.
 *
 * HeyGen accepts three asset forms (`url`, `asset_id`, `base64`); the
 * mirror carries one. An `asset_id` names a file in the HeyGen workspace
 * behind the operator's key, which every caller of that key shares, and
 * `base64` puts the whole file in the run payload.
 */

/** A media URL HeyGen fetches server side. It does not follow redirects,
 *  so the URL has to serve the file itself. The pattern reads the
 *  authority as RFC 3986 does: optional `userinfo@`, then a host that is
 *  not empty (a name, or an IPv6 literal in brackets), then an optional
 *  `:port` of digits, and no whitespace anywhere. So `https://:8080/x`,
 *  `https://@/x` and `https://user@/x`, which name no host, are refused
 *  here instead of spending a request of the limit every caller shares. */
export const zMediaUrl = z.string().max(2000).regex(
    /^https:\/\/(?:[^\s\/?#@]*@)?(?:\[[0-9A-Fa-f:.]+\]|[^\s\/?#@:\[\]]+)(?::\d*)?(?:[\/?#]\S*)?$/,
    "must be a public https:// URL",
);

/** HeyGen's URL asset. */
export const zAssetUrl = z.strictObject({
    type: z.literal("url"),
    url: zMediaUrl,
});

/** A HeyGen Voice id. Public voices and instant clones share the shape. */
export const zVoiceId = z.string().regex(
    /^[0-9a-f]{32}$/,
    "voice_id must be a 32-character lowercase hex HeyGen voice id",
);
