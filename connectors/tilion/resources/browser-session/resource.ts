import { z } from "zod";
import { defineResource, Unit } from "@shared/core";

/**
 * tilion/browser-session - one isolated stealth Chrome, dedicated to the
 * workspace that opened it until it ends. Opened by `tilion#session`
 * (provisions), driven by every `tilion#session/{session_id}/...`
 * endpoint (uses), closed by `DELETE /v1/session/{id}` (releases).
 *
 * RATE CARD in TILION CREDITS (the `default` pool; 1 credit = $0.002, the
 * unit of Tilion's own wallet and meter; the broker converts credits to
 * dollars). Tilion's standard
 * public pricing, tilion.com/pricing (owner decisions 2026-12-07, credit
 * based 2026-12-08). Every line settles from ONE vendor record, `GET
 * /v1/session/{id}/status`, live or terminal (the terminal record stays for
 * one hour after close, `retained_until`):
 *   - `browser-time`: $0.03 per hour metered per SECOND with no minimum,
 *     so 15 credits per 3600 seconds, from `created_at` and `closed_at`.
 *     Monid's real-money drill (2026-12-10, Monid's own key) found Tilion
 *     bills browser time per second: a started-minute meter overcharged
 *     30 to 130 second sessions by 70 to 80 percent.
 *   - `egress-premium`: residential, ISP and mobile exit bytes at 2500 credits
 *     ($5.00) per GiB (about 2.44 credits per MiB), from `egress_bytes_by_tier` (isp + residential + mobile).
 *   - `egress-datacenter`: datacenter exit bytes at 50 credits ($0.10) per GiB,
 *     from
 *     `egress_bytes_by_tier.datacenter`.
 *   The `byo` tier ($0.20 per GiB upstream) has no line: bring-your-own
 *   proxy (`proxy`) is not an input of Open Browser, so it never accrues.
 *   GiB is 1024^3 bytes, the same divisor Tilion's own meter uses.
 *
 * BYTE UNIT. The Unit vocabulary has no byte unit (RESULT, TOKEN,
 * CHARACTER, SECOND, MINUTE, CREDIT, PAGE; adding one is an engine minor
 * bump), so the egress DISPLAY cards use CREDIT with 1 unit = 1 MiB and
 * `every: 1024` (one GiB). The card is display only: the bill is what the
 * reconciler reads, in Tilion credits.
 *
 * PERIOD: ONE WEEK from creation. A session lives at most seven days (ttl
 * cap 604800 s from `created_at`), so its whole life, and therefore every
 * byte it moved, falls inside period 1. The status record carries lifetime
 * byte totals with no time series, so a second period would bill the same
 * bytes again: the egress meters answer 0 for any window that starts a day
 * or more after `created_at` (that can only be a later period).
 *
 * FAILED READS. A non-2xx, an absent `egress_bytes_by_tier` (the record
 * aged out or the route predates the field), or a null one (the terminal
 * record for the few seconds cleanup is still writing it) THROWS: the host
 * settles late, never at $0.
 *
 * WHAT THE BYTES COVER. Tilion bills as egress every byte delivered to
 * the caller: pages, requests, files fetched, CDP traffic, screenshots,
 * the live view stream and downloads pulled through the API (downloads at
 * the datacenter rate whatever the exit; docs.tilion.dev/account/billing
 * and /sessions/files). The meters read `egress_bytes_by_tier` only. The
 * docs do not say whether screenshot, live view and download bytes land
 * in that record; if they do not, Tilion bills Monid for bytes this card
 * never charges. To confirm on Monid's key before launch.
 *
 * RELEASE SETTLES. `release` reads the record, deletes the session, then
 * reads the record again, and returns the three lifetime readings as
 * `settledUsage`: from the closed record when it is complete, else from the
 * read before the DELETE. The first read is what saves the bill when the
 * record is gone right after the DELETE (Monid's drill once saw that 404;
 * every later meter read would then throw and the session settle at $0).
 * A live record carries `egress_bytes_by_tier` too, and in the drill it
 * equalled the terminal one. Browser time of a live record runs to the
 * answer's own `Date` header, since a closed-term fn has no clock.
 *
 * 410. Tilion answers 410 in three shapes: a terminal session record or
 * `{error: "browser_crashed"}` (an object `detail`: the browser is gone)
 * and a plain-string `detail` when the session's worker is unreachable
 * (the browser may still run). Only the object shapes mean gone; the
 * plain string THROWS so the host retries.
 */
export default defineResource({
    slug: "browser-session",
    meta: {
        displayName: "Browser Session",
        summary:
            "A stealth cloud Chrome this workspace opened, billed per second plus egress per GB.",
        description:
            "One isolated, stealth-hardened Chrome in Tilion's cloud, " +
            "dedicated to this workspace until it ends. Drive it over HTTP " +
            "with the session endpoints or attach Playwright and CDP through " +
            "its connect URL; it keeps cookies, storage and logins between " +
            "calls. Billed per second while open, plus egress per GB on " +
            "residential, ISP, mobile or datacenter exits; close it when " +
            "done.",
        docsUrl: "https://docs.tilion.dev/sessions/sessions",
        notes: [
            "The snapshot is what the session looked like when it opened; " +
            "the status and connect views read live. exit_tier is the tier " +
            "the session started on (rotate-ip keeps the tier).",
            "Metered in Tilion credits (1 credit = $0.002): browser time " +
            "15 credits per hour ($0.03), counted per second, plus " +
            "egress per GB: premium (residential, ISP or mobile) 2500 " +
            "credits ($5.00), datacenter 50 credits ($0.10). Both settle " +
            "per session from Tilion's own session record.",
            "The egress price cards read 'per 1024 credits' because the " +
            "catalog has no byte unit: 1 credit unit is 1 MiB, so 1024 is " +
            "one GB (1024^3 bytes).",
        ],
    },
    // Resource ops resolve their paths against this origin, so each path
    // carries the /v1 prefix; the provider's baseUrl ends in /v1, which a
    // resource origin may not (design D48).
    request: { baseUrl: "https://back.tilion.dev" },
    data: z.strictObject({
        session_id: z.string().min(1),
        /** The region asked for (us, de, sg); absent when Tilion chose. */
        region: z.string().optional(),
        exit_tier: z.enum(["datacenter", "isp", "residential", "mobile"])
            .optional(),
        /** The device identity the session runs as. */
        persona: z.string().optional(),
        /** Unix seconds, from the create response. */
        created_at: z.number(),
        /** Unix seconds: the sooner of idle and ttl at the time of the read. */
        expires_at: z.number().optional(),
        /** Minted by tilion#session/{session_id}/view-token; absent at open. */
        live_view_url: z.string().optional(),
    }),
    // NO `inputs` block (it is optional, catalog-only): the compiler's
    // superset check reads the bound endpoint's BODY, but Open Browser's
    // create input and Close Browser's session_id live in the body and the
    // PATH respectively, so a release slot declaring {session_id} cannot be
    // satisfied from a path param. The executable contracts live on the
    // bound endpoints; the acquisition shapes are documented there.
    usage: {
        period: { unit: "WEEK", count: 1, anchor: "CREATION_TIME" },
        lines: {
            "browser-time": {
                price: {
                    // $0.03 per hour, counted per second = 15 Tilion
                    // credits ($0.002 each) per 3600 seconds
                    unit: Unit.SECOND,
                    every: 3600,
                    consumes: { credit: "default", amount: 15 },
                },
            },
            "egress-premium": {
                price: {
                    // 1 unit = 1 MiB; 2500 credits ($5.00) per GiB of
                    // residential, ISP or mobile exit egress
                    unit: Unit.CREDIT,
                    every: 1024,
                    consumes: { credit: "default", amount: 2500 },
                },
            },
            "egress-datacenter": {
                price: {
                    // 1 unit = 1 MiB; 50 credits ($0.10) per GiB of
                    // datacenter exit egress
                    unit: Unit.CREDIT,
                    every: 1024,
                    consumes: { credit: "default", amount: 50 },
                },
            },
        },
    },
    reconcileUsage: {
        "browser-time": {
            everyMs: 3_600_000,
            /**
             * Cumulative seconds for [startIso, endIso): the
             * session's life clipped to the window. `created_at` and
             * `closed_at` are unix seconds on the status record (live
             * records have no closed_at: the window end is "now"). A 404
             * means the terminal record aged out (one hour after close):
             * the meter is gone, so the read THROWS (retriable, settle
             * late) rather than inventing a zero.
             */
            get: async ({ data, utils }) => {
                const $ = utils.json;
                const res = await utils.http({
                    method: "GET",
                    path: "/v1/session/" + data.resource.externalId + "/status",
                });
                if (res.status < 200 || res.status >= 300) {
                    throw new Error(
                        "tilion session meter read failed with HTTP " +
                            res.status,
                    );
                }
                const num = (path: string): number | undefined => {
                    const value = $.optionalGet(res.body, path);
                    return typeof value === "number" && Number.isFinite(value)
                        ? value
                        : undefined;
                };
                const createdAt = num("$.created_at") ??
                    data.resource.data.created_at;
                const closedAt = num("$.closed_at");
                // epoch seconds, fraction kept, from an ISO-8601 UTC string
                // (days-from-civil; `Date` is not a closed-term global)
                const isoToEpoch = (iso: string): number => {
                    const y = Number(iso.slice(0, 4));
                    const mo = Number(iso.slice(5, 7));
                    const d = Number(iso.slice(8, 10));
                    const hh = Number(iso.slice(11, 13));
                    const mm = Number(iso.slice(14, 16));
                    const ss = Number(iso.slice(17, -1));
                    const yy = mo <= 2 ? y - 1 : y;
                    const era = Math.floor((yy >= 0 ? yy : yy - 399) / 400);
                    const yoe = yy - era * 400;
                    const doy =
                        Math.floor((153 * (mo > 2 ? mo - 3 : mo + 9) + 2) / 5) +
                        d - 1;
                    const doe = yoe * 365 + Math.floor(yoe / 4) -
                        Math.floor(yoe / 100) + doy;
                    const days = era * 146097 + doe - 719468;
                    return days * 86400 + hh * 3600 + mm * 60 + ss;
                };
                const windowStart = isoToEpoch(data.window.startIso);
                const windowEnd = isoToEpoch(data.window.endIso);
                const from = Math.max(createdAt, windowStart);
                const to = Math.min(closedAt ?? windowEnd, windowEnd);
                const seconds = to > from ? to - from : 0;
                return {
                    consumes: {
                        credit: "default",
                        amount: seconds * 15 / 3600,
                    },
                };
            },
        },
        "egress-premium": {
            everyMs: 3_600_000,
            /**
             * Lifetime residential, ISP and mobile exit bytes from the status record times
             * 2500 credits per GiB (1024^3 bytes, Tilion's own divisor). Period 1
             * holds the whole session (ttl cap 7 days), so a window that
             * starts a day or more after `created_at` is a later period
             * and answers 0: those bytes settled in period 1. A failed,
             * absent or null reading THROWS (settle late, never $0).
             */
            get: async ({ data, utils }) => {
                const $ = utils.json;
                const res = await utils.http({
                    method: "GET",
                    path: "/v1/session/" + data.resource.externalId + "/status",
                });
                if (res.status < 200 || res.status >= 300) {
                    throw new Error(
                        "tilion session egress read failed with HTTP " +
                            res.status,
                    );
                }
                const created = $.optionalGet(res.body, "$.created_at");
                const createdAt =
                    typeof created === "number" && Number.isFinite(created)
                        ? created
                        : data.resource.data.created_at;
                const start = data.window.startIso;
                const y = Number(start.slice(0, 4));
                const mo = Number(start.slice(5, 7));
                const yy = mo <= 2 ? y - 1 : y;
                const era = Math.floor((yy >= 0 ? yy : yy - 399) / 400);
                const yoe = yy - era * 400;
                const doy =
                    Math.floor((153 * (mo > 2 ? mo - 3 : mo + 9) + 2) / 5) +
                    Number(start.slice(8, 10)) - 1;
                const doe = yoe * 365 + Math.floor(yoe / 4) -
                    Math.floor(yoe / 100) + doy;
                const windowStart = (era * 146097 + doe - 719468) * 86400 +
                    Number(start.slice(11, 13)) * 3600 +
                    Number(start.slice(14, 16)) * 60 +
                    Number(start.slice(17, 19));
                if (windowStart >= createdAt + 86_400) {
                    return { consumes: { credit: "default", amount: 0 } };
                }
                const byTier = $.optionalGet(
                    res.body,
                    "$.egress_bytes_by_tier",
                );
                if (
                    byTier === undefined || byTier === null ||
                    typeof byTier !== "object" || Array.isArray(byTier)
                ) {
                    throw new Error(
                        "tilion session record has no egress_bytes_by_tier " +
                            "yet; settle late",
                    );
                }
                let bytes = 0;
                for (const tier of ["isp", "residential", "mobile"]) {
                    const value = $.optionalGet(byTier, "$." + tier);
                    if (value === undefined || value === null) continue;
                    if (
                        typeof value !== "number" || !Number.isFinite(value) ||
                        value < 0
                    ) {
                        throw new Error(
                            "tilion session record has an unreadable " + tier +
                                " egress figure",
                        );
                    }
                    bytes += value;
                }
                return {
                    consumes: {
                        credit: "default",
                        amount: bytes / 1_073_741_824 * 2500,
                    },
                };
            },
        },
        "egress-datacenter": {
            everyMs: 3_600_000,
            /**
             * Lifetime datacenter exit bytes from the status record times
             * 50 credits per GiB (1024^3 bytes, Tilion's own divisor). Period 1
             * holds the whole session (ttl cap 7 days), so a window that
             * starts a day or more after `created_at` is a later period
             * and answers 0: those bytes settled in period 1. A failed,
             * absent or null reading THROWS (settle late, never $0).
             */
            get: async ({ data, utils }) => {
                const $ = utils.json;
                const res = await utils.http({
                    method: "GET",
                    path: "/v1/session/" + data.resource.externalId + "/status",
                });
                if (res.status < 200 || res.status >= 300) {
                    throw new Error(
                        "tilion session egress read failed with HTTP " +
                            res.status,
                    );
                }
                const created = $.optionalGet(res.body, "$.created_at");
                const createdAt =
                    typeof created === "number" && Number.isFinite(created)
                        ? created
                        : data.resource.data.created_at;
                const start = data.window.startIso;
                const y = Number(start.slice(0, 4));
                const mo = Number(start.slice(5, 7));
                const yy = mo <= 2 ? y - 1 : y;
                const era = Math.floor((yy >= 0 ? yy : yy - 399) / 400);
                const yoe = yy - era * 400;
                const doy =
                    Math.floor((153 * (mo > 2 ? mo - 3 : mo + 9) + 2) / 5) +
                    Number(start.slice(8, 10)) - 1;
                const doe = yoe * 365 + Math.floor(yoe / 4) -
                    Math.floor(yoe / 100) + doy;
                const windowStart = (era * 146097 + doe - 719468) * 86400 +
                    Number(start.slice(11, 13)) * 3600 +
                    Number(start.slice(14, 16)) * 60 +
                    Number(start.slice(17, 19));
                if (windowStart >= createdAt + 86_400) {
                    return { consumes: { credit: "default", amount: 0 } };
                }
                const byTier = $.optionalGet(
                    res.body,
                    "$.egress_bytes_by_tier",
                );
                if (
                    byTier === undefined || byTier === null ||
                    typeof byTier !== "object" || Array.isArray(byTier)
                ) {
                    throw new Error(
                        "tilion session record has no egress_bytes_by_tier " +
                            "yet; settle late",
                    );
                }
                let bytes = 0;
                for (const tier of ["datacenter"]) {
                    const value = $.optionalGet(byTier, "$." + tier);
                    if (value === undefined || value === null) continue;
                    if (
                        typeof value !== "number" || !Number.isFinite(value) ||
                        value < 0
                    ) {
                        throw new Error(
                            "tilion session record has an unreadable " + tier +
                                " egress figure",
                        );
                    }
                    bytes += value;
                }
                return {
                    consumes: {
                        credit: "default",
                        amount: bytes / 1_073_741_824 * 50,
                    },
                };
            },
        },
    },
    lifecycle: {
        /**
         * verify: `GET /v1/session/{id}/status` answers 200 for a live
         * session AND for an ended one (its terminal record, for an hour).
         * `state` closed or expired, a 404 (record aged out) or a 410
         * with an object `detail` (a crashed browser) is inactive with the
         * vendor's reason. A 410 with a plain-string `detail` (worker
         * unreachable, the browser may still run) and any other non-2xx
         * THROW (retriable, never a verdict). periodEndIso (the session's expiry
         * as an ISO string) is NOT reported: converting the unix-seconds
         * expires_at to ISO needs `Date`, which is not a closed-term
         * global, and the field is an optional drift signal only.
         */
        verify: async ({ data, utils }) => {
            const $ = utils.json;
            const res = await utils.http({
                method: "GET",
                path: "/v1/session/" + data.resource.externalId + "/status",
            });
            const detail = $.optionalGet(res.body, "$.detail");
            if (
                res.status === 404 ||
                (res.status === 410 && detail !== null &&
                    typeof detail === "object" && !Array.isArray(detail))
            ) {
                return { active: false, inactiveReason: "http_" + res.status };
            }
            if (res.status < 200 || res.status >= 300) {
                throw new Error(
                    "tilion session verify failed with HTTP " + res.status,
                );
            }
            const state = $.optionalGet(res.body, "$.state");
            if (
                state === "closed" || state === "expired" ||
                state === "closing" || state === "dead"
            ) {
                const reason = $.optionalGet(res.body, "$.reason");
                return {
                    active: false,
                    inactiveReason: typeof reason === "string" && reason !== ""
                        ? reason
                        : String(state),
                };
            }
            // only a state known to be live is active; an unknown one
            // THROWS (retriable) rather than passing as a running browser
            if (state === "starting" || state === "ready") {
                return { active: true };
            }
            throw new Error(
                "tilion session verify read an unknown state: " + String(state),
            );
        },
        /**
         * release: `DELETE /v1/session/{id}`, idempotent upstream (a
         * second delete answers 204; 404 and a 410 with an object
         * `detail` mean already gone). Any other status, a plain-string
         * 410 included, THROWS so the teardown retries: a browser left
         * running bills by the second.
         *
         * The record is read on both sides of the DELETE and the better
         * reading is the session's final bill, returned as `settledUsage`
         * with the same arithmetic as the three meters (period 1 holds the
         * whole session): the closed record when it is complete
         * (`closed_at` and `egress_bytes_by_tier`), else the read before
         * the DELETE, which misses only the seconds in between. With
         * neither, release returns no reading and the host's post-teardown
         * meter settles late. A failed read never fails the teardown.
         */
        release: async ({ data, utils }) => {
            const $ = utils.json;
            const path = "/v1/session/" + data.resource.externalId;
            const num = (value: unknown): number | undefined =>
                typeof value === "number" && Number.isFinite(value) &&
                    value >= 0
                    ? value
                    : undefined;
            // epoch seconds from an HTTP Date header, always in the form
            // "Tue, 22 Dec 2026 01:04:03 GMT" (RFC 9110)
            const httpDateToEpoch = (
                date: string | undefined,
            ): number | undefined => {
                const [, day, month, year, time] = (date ?? "").split(" ");
                if (time === undefined) return undefined;
                const at = "JanFebMarAprMayJunJulAugSepOctNovDec"
                    .indexOf(month);
                if (at < 0) return undefined;
                const mo = at / 3 + 1;
                const yy = Number(year) - (mo <= 2 ? 1 : 0);
                const doy = Math.floor(
                    (153 * (mo > 2 ? mo - 3 : mo + 9) + 2) / 5,
                ) + Number(day) - 1;
                const days = yy * 365 + Math.floor(yy / 4) -
                    Math.floor(yy / 100) + Math.floor(yy / 400) + doy - 719468;
                const [hh, mm, ss] = time.split(":").map(Number);
                return num(days * 86400 + hh * 3600 + mm * 60 + ss);
            };
            type Read = Awaited<ReturnType<typeof utils.http>>;
            const readRecord = async (): Promise<Read | undefined> => {
                try {
                    const read = await utils.http({
                        method: "GET",
                        path: path + "/status",
                    });
                    return read.status === 200 ? read : undefined;
                } catch {
                    return undefined;
                }
            };
            const closedAt = (read: Read | undefined): number | undefined =>
                read && num($.optionalGet(read.body, "$.closed_at"));
            // the three lines of one record, or undefined when it cannot
            // price all three
            const settle = (
                read: Read | undefined,
                end: number | undefined,
            ) => {
                if (read === undefined || end === undefined) return undefined;
                const createdAt = num($.optionalGet(read.body, "$.created_at"));
                const byTier = $.optionalGet(
                    read.body,
                    "$.egress_bytes_by_tier",
                );
                if (
                    createdAt === undefined || byTier === null ||
                    typeof byTier !== "object" || Array.isArray(byTier)
                ) {
                    return undefined;
                }
                const tiers: Record<string, number> = {};
                for (
                    const tier of ["isp", "residential", "mobile", "datacenter"]
                ) {
                    const bytes = num($.optionalGet(byTier, "$." + tier) ?? 0);
                    // the meters throw on an unreadable figure: no reading
                    if (bytes === undefined) return undefined;
                    tiers[tier] = bytes;
                }
                const seconds = end > createdAt ? end - createdAt : 0;
                const premium = tiers.isp + tiers.residential + tiers.mobile;
                return {
                    "browser-time": {
                        credit: "default",
                        amount: seconds * 15 / 3600,
                    },
                    "egress-premium": {
                        credit: "default",
                        amount: premium / 1_073_741_824 * 2500,
                    },
                    "egress-datacenter": {
                        credit: "default",
                        amount: tiers.datacenter / 1_073_741_824 * 50,
                    },
                };
            };

            const before = await readRecord();
            const res = await utils.http({ method: "DELETE", path });
            const detail = $.optionalGet(res.body, "$.detail");
            const gone = res.status === 404 ||
                (res.status === 410 && detail !== null &&
                    typeof detail === "object" && !Array.isArray(detail));
            if (!(res.status >= 200 && res.status < 300) && !gone) {
                throw new Error(
                    "tilion session release failed with HTTP " + res.status,
                );
            }
            const after = await readRecord();
            const settledUsage = settle(after, closedAt(after)) ??
                settle(
                    before,
                    closedAt(before) ?? httpDateToEpoch(before?.headers.date),
                );
            return settledUsage === undefined
                ? { released: true }
                : { released: true, settledUsage };
        },
        /**
         * refresh: re-read the record and return the FULL data patch;
         * scalars carry forward when the live read omits them (a list or
         * terminal record has no persona). 404, or a 410 with an object
         * `detail`, means gone; a plain-string 410 throws (as verify).
         */
        refresh: async ({ data, utils }) => {
            const $ = utils.json;
            const res = await utils.http({
                method: "GET",
                path: "/v1/session/" + data.resource.externalId + "/status",
            });
            const detail = $.optionalGet(res.body, "$.detail");
            if (
                res.status === 404 ||
                (res.status === 410 && detail !== null &&
                    typeof detail === "object" && !Array.isArray(detail))
            ) {
                return { active: false };
            }
            if (res.status < 200 || res.status >= 300) {
                throw new Error(
                    "tilion session refresh failed with HTTP " + res.status,
                );
            }
            const str = (path: string): string | undefined => {
                const value = $.optionalGet(res.body, path);
                return typeof value === "string" && value !== ""
                    ? value
                    : undefined;
            };
            const num = (path: string): number | undefined => {
                const value = $.optionalGet(res.body, path);
                return typeof value === "number" && Number.isFinite(value)
                    ? value
                    : undefined;
            };
            const state = $.optionalGet(res.body, "$.state");
            // same rule as verify: an unknown state is never read as live
            const ended = state === "closed" || state === "expired" ||
                state === "closing" || state === "dead";
            if (!ended && state !== "starting" && state !== "ready") {
                throw new Error(
                    "tilion session refresh read an unknown state: " +
                        String(state),
                );
            }
            const tier = str("$.exit_tier") ?? data.resource.data.exit_tier;
            const region = str("$.region") ?? data.resource.data.region;
            const persona = str("$.persona") ?? data.resource.data.persona;
            const expiresAt = num("$.expires_at") ??
                data.resource.data.expires_at;
            return {
                active: !ended,
                patch: {
                    session_id: data.resource.externalId,
                    created_at: num("$.created_at") ??
                        data.resource.data.created_at,
                    ...(region !== undefined ? { region } : {}),
                    ...(tier === "datacenter" || tier === "isp" ||
                            tier === "residential" || tier === "mobile"
                        ? { exit_tier: tier }
                        : {}),
                    ...(persona !== undefined ? { persona } : {}),
                    ...(expiresAt !== undefined
                        ? { expires_at: expiresAt }
                        : {}),
                    ...(data.resource.data.live_view_url !== undefined
                        ? { live_view_url: data.resource.data.live_view_url }
                        : {}),
                },
            };
        },
    },
    views: {
        /** The live record: state, idle deadline, exit, device, profile
         *  save outcome, verification state. Free, never extends the idle
         *  clock. */
        status: {
            label: "Status",
            read: async ({ data, utils }) => {
                const res = await utils.http({
                    method: "GET",
                    path: "/v1/session/" + data.resource.externalId + "/status",
                });
                if (res.status < 200 || res.status >= 300) {
                    throw new Error(
                        "tilion session status read failed with HTTP " +
                            res.status,
                    );
                }
                // `owner` names Monid's Tilion account, not the buyer
                const body = res.body;
                if (
                    body === null || typeof body !== "object" ||
                    Array.isArray(body)
                ) {
                    return body;
                }
                const kept: Record<string, unknown> = {};
                for (const [key, value] of Object.entries(body)) {
                    if (key !== "owner") kept[key] = value;
                }
                return kept as typeof body;
            },
        },
        /** Fresh CDP and Playwright URLs (1800 s token) for attaching a
         *  client. The token IS the caller's credential to their own
         *  browser, which is why it is returned. */
        connect: {
            label: "Connect",
            read: async ({ data, utils }) => {
                const res = await utils.http({
                    method: "GET",
                    path: "/v1/session/" + data.resource.externalId +
                        "/connect",
                });
                if (res.status < 200 || res.status >= 300) {
                    throw new Error(
                        "tilion session connect read failed with HTTP " +
                            res.status,
                    );
                }
                return res.body;
            },
        },
    },
});
