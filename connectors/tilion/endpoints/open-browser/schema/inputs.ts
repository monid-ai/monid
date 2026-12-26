import { z } from "zod";
import {
    DEVICE_CLASSES,
    PROXY_TYPES,
    REGIONS,
    zHttpUrl,
} from "../../../schema/common.ts";

/**
 * `POST /v1/session` body: the vendor mirror (docs.tilion.dev/sessions/sessions
 * and api/app.py CreateSessionRequest on main, 2026-12-07), optionality only.
 * Left out on purpose: `proxy` (bring-your-own proxy, not sold through
 * Monid), `full_browser` and `kiosk` (the VNC desktop; its token routes are
 * a later phase), `proxy_rotation` (accepted upstream but served as
 * per_session), `exit_session` and `end_user_ref` (tenant internals),
 * and `profile` / `profile_id`:
 * Monid holds ONE Tilion key for every
 * workspace, so a profile is account-global and attaching one by name would
 * hand one buyer another buyer's signed-in state. Profiles and saved logins
 * return in a later phase with per-workspace scoping.
 */
const zGeo = z.object({
    zip: z.string().regex(/^\d{5}$/).describe(
        "A US ZIP code (5 digits) to place a residential exit near.",
    ).optional(),
    city: z.string().min(1).max(64).describe(
        "A city to place a residential exit in, lowercase, no spaces " +
            "(e.g. 'sanfrancisco').",
    ).optional(),
    state: z.string().length(2).describe("A US state, 2 letters (e.g. 'CA').")
        .optional(),
    country: z.string().length(2).describe(
        "A country, 2 letters (ISO 3166-1, e.g. 'de').",
    ).optional(),
}).strict();

export const zOpenBrowserBody = z.object({
    mode: z.enum(["ephemeral", "persistent"]).describe(
        "Session mode. Both honour ttl and idle_timeout; 'ephemeral' " +
            "(default) defaults ttl to 3600 s, 'persistent' to the plan's " +
            "longest session.",
    ).optional(),
    region: z.enum(REGIONS).describe(
        "Where the browser runs and which country its exit and timezone " +
            "take: 'us', 'de' or 'sg' (GET /v1/regions). Omit for the " +
            "nearest.",
    ).optional(),
    persona: z.string().min(1).max(64).describe(
        "Pin a device identity (screen, cores, GPU, fonts) by name. Omit " +
            "to rotate through the account's personas; the one used is " +
            "returned as persona.",
    ).optional(),
    device_class: z.enum(DEVICE_CLASSES).describe(
        "Pick the device family of the persona: 'mac', 'windows-high', " +
            "'windows-low' or 'linux'.",
    ).optional(),
    ttl: z.number().min(5).max(604800).describe(
        "Absolute lifetime in seconds (5 to 604800). Default 3600. A " +
            "value above the plan's maximum answers 422 ttl_exceeds_plan " +
            "with max_ttl.",
    ).optional(),
    idle_timeout: z.number().min(1).max(3600).describe(
        "Seconds without a drive or CDP call before the session ends " +
            "(1 to 3600). Default 300. Reads do not reset it.",
    ).optional(),
    residential: z.boolean().describe(
        "The exit the session leaves through. true (default) is a " +
            "residential exit, billed as premium egress ($5.00 per GB); " +
            "false is a datacenter exit ($0.10 per GB), enough for sites " +
            "without bot protection.",
    ).optional(),
    proxy_type: z.enum(PROXY_TYPES).describe(
        "Pin the premium exit type: 'residential' (default) or 'isp'. " +
            "Both bill as premium egress. A type not served right now answers 409 " +
            "proxy_type_unavailable.",
    ).optional(),
    geo: zGeo.optional(),
    exit_region: z.string().regex(/^[a-z]{2}-[a-z]+-\d$/).describe(
        "Narrow the exit choice to one cloud region, e.g. 'us-east-1'.",
    ).optional(),
    exit_id: z.string().regex(/^eipalloc-[A-Za-z0-9]+$/).describe(
        "Start on one specific exit, e.g. the exit_id a previous session " +
            "returned.",
    ).optional(),
    site: zHttpUrl.describe(
        "The site this session is for: Tilion picks the exit with the " +
            "best record for it and derives a stable persona, so cookies " +
            "saved there keep working. With residential or a proxy_type " +
            "the exit is checked against the site before handover.",
    ).optional(),
    site_check: z.boolean().describe(
        "With site: hand the session over only once its exit has loaded " +
            "the site (walled exits are swapped, within the 45 s create " +
            "budget). Default: on for residential and proxy_type sessions, " +
            "off for direct ones.",
    ).optional(),
    stealth: z.union([z.literal(true), z.literal("max")]).describe(
        "Sessions are always stealth hardened (false is refused). 'max' " +
            "starts on residential egress with a sticky exit from the first " +
            "request (paid).",
    ).optional(),
    block_ads: z.union([z.boolean(), z.enum(["basic", "strict", "off"])])
        .describe(
            "Ad and tracker blocking: false or 'off' (default), true or " +
                "'basic' (host blocklist), 'strict' (full filter engine; " +
                "disables the HTTP cache and is detectable, so not on an " +
                "anti-bot target).",
        ).optional(),
    start_url: zHttpUrl.describe(
        "Navigate here before the session is returned. A URL that cannot " +
            "be opened fails the create with 502.",
    ).optional(),
    warm: z.array(zHttpUrl).max(3).describe(
        "Up to 3 origins to pre-warm (DNS, TLS, cache) while you connect.",
    ).optional(),
    warm_up: z.boolean().describe(
        "Pre-warm the render path before returning. Default false.",
    ).optional(),
    cdp_observe: z.boolean().describe(
        "Watch each CDP or Playwright navigation for walls and challenges " +
            "and hold the next command until the page settles (0.5 to 3 s " +
            "per navigation). Default true; false is faster on your own " +
            "apps but skips automatic challenge solving.",
    ).optional(),
    fast_input: z.boolean().describe(
        "Disable human-like key timing for automated tests over CDP " +
            "(about 2 ms per character instead of 210 ms). Default false; " +
            "leave it off on sites with bot detection.",
    ).optional(),
    record: z.boolean().describe(
        "true records the session (JPEG frame timeline, replay_url in the " +
            "response); false opts out. Default: the deployment default.",
    ).optional(),
    record_minutes: z.number().int().min(1).describe(
        "Minutes this session may record in all, up to the plan's " +
            "record_minutes; above it answers 422 record_minutes_exceeds_plan.",
    ).optional(),
    bypassCSP: z.boolean().describe(
        "Load pages without Content-Security-Policy enforcement so " +
            "same-origin requests sent through Session Request are not " +
            "blocked by connect-src. Default false.",
    ).optional(),
}).strict();
