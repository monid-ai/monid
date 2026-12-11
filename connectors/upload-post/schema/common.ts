import { z } from "zod";

/** Profile usernames: letters, numbers, `_`, `@` and `-` (Upload-Post's own
 *  rule). The ones this connector creates are `monid-<run id>`. */
export const zProfile = z.string().regex(/^[A-Za-z0-9_@-]{1,128}$/).describe(
    "The profile YOU OWN to act on: the 'profile' value returned by " +
        "/create-profile or /list-profiles.",
);

/** The networks a publish can target. Which ones accept a text-only, photo
 *  or video post is Upload-Post's rule, checked upstream. */
export const zPlatform = z.enum([
    "tiktok",
    "instagram",
    "youtube",
    "linkedin",
    "facebook",
    "x",
    "threads",
    "pinterest",
    "reddit",
    "bluesky",
    "google_business",
]);

/** The networks the connect page links over OAuth. */
export const zConnectPlatform = z.enum([
    "tiktok",
    "instagram",
    "youtube",
    "linkedin",
    "facebook",
    "x",
    "threads",
    "pinterest",
    "reddit",
    "bluesky",
    "google_business",
]);
