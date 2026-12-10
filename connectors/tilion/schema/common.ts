import { z } from "zod";

/**
 * Fragments shared by several Tilion endpoints (connector-level schema/,
 * never imported across endpoint directories). Every value here mirrors
 * the vendor contract (docs.tilion.dev and api/app.py on main, read
 * 2026-12-07); tightening lives at the bindings.
 */

/** The session id every session route takes in its path. */
export const zSessionId = z.string().min(1).max(128).describe(
    "The browser session id, returned as session_id by Open Browser " +
        "(tilion#session). Must be a session this workspace opened; a " +
        "foreign or unknown id answers 404.",
);

export const zSessionPathParams = z.object({ session_id: zSessionId }).strict();

/** http(s) only, in any scheme casing, as Tilion itself accepts; private
 *  and link-local hosts are refused upstream with 400. The regex compiles
 *  to a JSON Schema `pattern`, which the engine enforces; the protocol
 *  option does not compile. */
export const zHttpUrl = z.url({ protocol: /^https?$/ }).regex(
    /^[Hh][Tt][Tt][Pp][Ss]?:\/\/\S+$/,
);

/** `GET /v1/regions` today: us, de, sg. */
export const REGIONS = ["us", "de", "sg"] as const;

/** The exit tiers a session can leave through. ISP is reached by the
 *  recovery ladder or `proxy_type: "isp"`; the rest are chosen at create. */
export const EXIT_TIERS = [
    "datacenter",
    "isp",
    "residential",
    "mobile",
] as const;

export const PROXY_TYPES = ["residential", "isp"] as const;

export const DEVICE_CLASSES = [
    "mac",
    "windows-high",
    "windows-low",
    "linux",
] as const;

/** The act actions Tilion accepts (api/app.py ActRequest on main,
 *  verified live 2026-12-07: hover, right_click, drag and set_range pass). */
export const ACT_ACTIONS = [
    "click",
    "type",
    "fill",
    "press",
    "scroll",
    "hover",
    "right_click",
    "drag",
    "set_range",
    "set_clipboard",
    "wait_for",
] as const;
