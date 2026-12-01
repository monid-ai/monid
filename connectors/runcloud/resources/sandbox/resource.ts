import { z } from "zod";
import { defineResource } from "@shared/core";

/**
 * runcloud/sandbox — one run.cloud microVM sandbox, provisioned by
 * /create-sandbox and released by /destroy-sandbox (or by the platform
 * through `lifecycle.release`).
 *
 * USAGE: two ESTIMATED lines at run.cloud's published prices
 * (https://run.cloud/pricing, read 2026-11-30): `vcpu` at $0.00000246 per
 * vCPU-second ($0.00000492 per physical core-second, two vCPUs to a core)
 * and `memory-gib` at $0.00000083175 per GiB-second. Both meter the
 * reservation per second, and use above the reservation bills at the
 * same rate. The unit vocabulary has SECOND but no vCPU-second or
 * GiB-second, so each line is priced per second for ONE vCPU or ONE GiB,
 * and the line names say so: a 2 vCPU / 4 GiB sandbox draws 2x the `vcpu`
 * amount and 4x the `memory-gib` amount every second. The truth is
 * run.cloud's own per-sandbox cost record (`GET .../cost`, nanodollars per
 * meter: `cpu`, `cpu_burst`, `memory`), so the reconcilers read it rather
 * than re-deriving it: `vcpu` = cpu + cpu_burst, `memory-gib` = memory.
 * There is no fixed line, because a sandbox has no rent.
 *
 * The clock is one DAY. A sandbox can live longer than a day, and the
 * record holds one lifetime total, not a total per window. So the total is
 * charged by the first reading of a final record that is not a full-period
 * settle of a period the sandbox outlived: a period it ended before reads
 * zero, a boundary settle with `endedAt` at or after the period end reads
 * zero (the next period charges it), and every other reading (a tick, or
 * the release tail whatever its cutoff, even when run.cloud set `endedAt`
 * late) charges the whole total. A dead host can hold a record `accruing`
 * until run.cloud reaps the sandbox; the reading then throws ("settle
 * late") for as long as that takes, so the host should alarm on a long
 * deferred settle (records stay readable for 30 days).
 */
export default defineResource({
    slug: "sandbox",
    meta: {
        displayName: "Sandbox",
        summary: "A running run.cloud Linux microVM sandbox.",
        description: "An isolated Linux microVM owned by this workspace. " +
            "Billed per second at $0.00000246 per reserved vCPU-second and " +
            "$0.00000083175 per reserved GiB-second of memory, from create " +
            "until it is destroyed or its timeout ends it; use above the " +
            "reservation bills at the same rates. Destroying it stops the " +
            "meter; the sandbox and its files are gone. The whole charge " +
            "settles once the sandbox has ended.",
        docsUrl: "https://docs.run.cloud/sandboxes/run-sandbox",
    },
    /** What create returned, for /list-sandboxes. Every field is optional:
     *  the seed keeps only the fields the vendor answered with. */
    data: z.strictObject({
        image: z.string().optional(),
        name: z.string().optional(),
        createdAt: z.string().optional(),
        milliCpu: z.number().optional(),
        memMb: z.number().optional(),
        timeoutSeconds: z.number().optional(),
        tags: z.record(z.string(), z.string()).optional(),
    }),
    usage: {
        period: { unit: "DAY", count: 1, anchor: "CREATION_TIME" },
        lines: {
            // per SECOND for ONE vCPU: a sandbox reserving n vCPUs draws n
            // times this per second
            vcpu: {
                price: {
                    unit: "SECOND",
                    every: 1,
                    consumes: { credit: "default", amount: 0.00000246 },
                },
            },
            // per SECOND for ONE GiB of memory: n GiB draw n times this
            "memory-gib": {
                price: {
                    unit: "SECOND",
                    every: 1,
                    consumes: { credit: "default", amount: 0.00000083175 },
                },
            },
        },
    },
    reconcileUsage: {
        "vcpu": {
            everyMs: 3_600_000,
            /**
             * The vendor's billed `cpu` + `cpu_burst`, charged ONCE: run.cloud
             * reports one lifetime total per sandbox, and a sandbox can live
             * into a later period (its timeout counts only running time, and
             * a paused or interrupted sandbox never times out). So the
             * period whose window holds the record's `endedAt` reads the
             * whole final total, and every other period reads zero. A
             * reading THROWS (settle late, never a silent $0 or a short
             * figure) on any non-2xx other than the ended-sandbox 404, on a
             * record still `accruing` for a sandbox that has ended (it turns
             * `final` within about 10 minutes), and on an unknown state.
             */
            get: async ({ data, utils }) => {
                const $ = utils.json;
                const path = "/run-cloud/sandboxes/" +
                    encodeURIComponent(data.resource.externalId);
                const res = await utils.http({
                    method: "GET",
                    path: path + "/cost",
                });
                if (res.status < 200 || res.status >= 300) {
                    throw new Error(
                        "run.cloud cost read failed with HTTP " + res.status,
                    );
                }
                const zero = { consumes: { credit: "default", amount: 0 } };
                if ($.get(res.body, "$.status") !== "final") {
                    const sbx = await utils.http({ method: "GET", path });
                    if (sbx.status === 404) {
                        throw new Error(
                            "run.cloud cost is not final yet for an ended sandbox",
                        );
                    }
                    if (sbx.status < 200 || sbx.status >= 300) {
                        throw new Error(
                            "run.cloud sandbox read failed with HTTP " +
                                sbx.status,
                        );
                    }
                    const state = $.optionalGet(sbx.body, "$.state");
                    if (
                        state === "destroying" || state === "destroyed" ||
                        state === "failed"
                    ) {
                        throw new Error(
                            "run.cloud cost is not final yet for an ended sandbox",
                        );
                    }
                    if (
                        state === "pending" || state === "starting" ||
                        state === "building_image" || state === "running" ||
                        state === "pausing" || state === "paused" ||
                        state === "resuming" || state === "stopped" ||
                        state === "interrupted" || state === "archived"
                    ) {
                        // not ended: the whole bill lands in the period
                        // that holds its end
                        return zero;
                    }
                    throw new Error(
                        "run.cloud sandbox is in an unknown state: " +
                            String(state),
                    );
                }
                // No Date in a closed term: ISO-8601 UTC to epoch seconds
                // by hand (days-from-civil, proleptic Gregorian).
                const epoch = (iso: string) => {
                    const m = iso.match(
                        /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}(?:\.\d+)?))?Z$/,
                    );
                    if (m === null) {
                        throw new Error("unparseable timestamp: " + iso);
                    }
                    const month = Number(m[2]);
                    const year = Number(m[1]) - (month <= 2 ? 1 : 0);
                    const era = Math.floor(year / 400);
                    const yoe = year - era * 400;
                    const doy = Math.floor(
                        (153 * (month + (month > 2 ? -3 : 9)) + 2) / 5,
                    ) + Number(m[3]) - 1;
                    const doe = yoe * 365 + Math.floor(yoe / 4) -
                        Math.floor(yoe / 100) + doy;
                    const days = era * 146097 + doe - 719468;
                    return days * 86400 + Number(m[4]) * 3600 +
                        Number(m[5]) * 60 + Number(m[6] ?? 0);
                };
                const ended = $.get(res.body, "$.endedAt");
                if (typeof ended !== "string") {
                    throw new Error("run.cloud final cost has no endedAt");
                }
                // Charged once: a sandbox that ended before this period was
                // charged in an earlier one; the full-period settle of a
                // period it outlived leaves the charge to the next period,
                // which the host still reads because it still holds the
                // sandbox. Every other reading (ticks, the release tail,
                // whatever its cutoff) charges the whole total.
                const start = epoch(data.window.startIso);
                const windowEnd = epoch(data.window.endIso);
                const end = epoch(ended);
                if (end < start) return zero;
                if (windowEnd === start + 86_400 && end >= windowEnd) {
                    return zero;
                }
                const lines = $.get(res.body, "$.lines");
                const nanodollars = (Array.isArray(lines) ? lines : [])
                    .map((line) =>
                        $.optionalGet(line, "$.meter") === "cpu" ||
                            $.optionalGet(line, "$.meter") === "cpu_burst"
                            ? Number($.get(line, "$.nanodollars"))
                            : 0
                    )
                    .reduce((sum, value) => sum + value, 0);
                return {
                    consumes: {
                        credit: "default",
                        amount: nanodollars / 1e9,
                    },
                };
            },
        },
        "memory-gib": {
            everyMs: 3_600_000,
            /** The `vcpu` reader, summing the `memory` meter instead. */
            get: async ({ data, utils }) => {
                const $ = utils.json;
                const path = "/run-cloud/sandboxes/" +
                    encodeURIComponent(data.resource.externalId);
                const res = await utils.http({
                    method: "GET",
                    path: path + "/cost",
                });
                if (res.status < 200 || res.status >= 300) {
                    throw new Error(
                        "run.cloud cost read failed with HTTP " + res.status,
                    );
                }
                const zero = { consumes: { credit: "default", amount: 0 } };
                if ($.get(res.body, "$.status") !== "final") {
                    const sbx = await utils.http({ method: "GET", path });
                    if (sbx.status === 404) {
                        throw new Error(
                            "run.cloud cost is not final yet for an ended sandbox",
                        );
                    }
                    if (sbx.status < 200 || sbx.status >= 300) {
                        throw new Error(
                            "run.cloud sandbox read failed with HTTP " +
                                sbx.status,
                        );
                    }
                    const state = $.optionalGet(sbx.body, "$.state");
                    if (
                        state === "destroying" || state === "destroyed" ||
                        state === "failed"
                    ) {
                        throw new Error(
                            "run.cloud cost is not final yet for an ended sandbox",
                        );
                    }
                    if (
                        state === "pending" || state === "starting" ||
                        state === "building_image" || state === "running" ||
                        state === "pausing" || state === "paused" ||
                        state === "resuming" || state === "stopped" ||
                        state === "interrupted" || state === "archived"
                    ) {
                        // not ended: the whole bill lands in the period
                        // that holds its end
                        return zero;
                    }
                    throw new Error(
                        "run.cloud sandbox is in an unknown state: " +
                            String(state),
                    );
                }
                // No Date in a closed term: ISO-8601 UTC to epoch seconds
                // by hand (days-from-civil, proleptic Gregorian).
                const epoch = (iso: string) => {
                    const m = iso.match(
                        /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}(?:\.\d+)?))?Z$/,
                    );
                    if (m === null) {
                        throw new Error("unparseable timestamp: " + iso);
                    }
                    const month = Number(m[2]);
                    const year = Number(m[1]) - (month <= 2 ? 1 : 0);
                    const era = Math.floor(year / 400);
                    const yoe = year - era * 400;
                    const doy = Math.floor(
                        (153 * (month + (month > 2 ? -3 : 9)) + 2) / 5,
                    ) + Number(m[3]) - 1;
                    const doe = yoe * 365 + Math.floor(yoe / 4) -
                        Math.floor(yoe / 100) + doy;
                    const days = era * 146097 + doe - 719468;
                    return days * 86400 + Number(m[4]) * 3600 +
                        Number(m[5]) * 60 + Number(m[6] ?? 0);
                };
                const ended = $.get(res.body, "$.endedAt");
                if (typeof ended !== "string") {
                    throw new Error("run.cloud final cost has no endedAt");
                }
                // Charged once: a sandbox that ended before this period was
                // charged in an earlier one; the full-period settle of a
                // period it outlived leaves the charge to the next period,
                // which the host still reads because it still holds the
                // sandbox. Every other reading (ticks, the release tail,
                // whatever its cutoff) charges the whole total.
                const start = epoch(data.window.startIso);
                const windowEnd = epoch(data.window.endIso);
                const end = epoch(ended);
                if (end < start) return zero;
                if (windowEnd === start + 86_400 && end >= windowEnd) {
                    return zero;
                }
                const lines = $.get(res.body, "$.lines");
                const nanodollars = (Array.isArray(lines) ? lines : [])
                    .map((line) =>
                        $.optionalGet(line, "$.meter") === "memory"
                            ? Number($.get(line, "$.nanodollars"))
                            : 0
                    )
                    .reduce((sum, value) => sum + value, 0);
                return {
                    consumes: {
                        credit: "default",
                        amount: nanodollars / 1e9,
                    },
                };
            },
        },
    },
    lifecycle: {
        /**
         * Aliveness before every charge: 404, an ended state, or a state
         * run.cloud counts as inactive (stopped, interrupted, archived) is
         * inactive; an inactive sandbox is then released, which destroys it.
         * A paused sandbox stays active (it bills nothing while paused). Any other non-2xx, or an unknown
         * state, THROWS (retriable, never conclude from a flaky read).
         */
        verify: async ({ data, utils }) => {
            const res = await utils.http({
                method: "GET",
                path: "/run-cloud/sandboxes/" +
                    encodeURIComponent(data.resource.externalId),
            });
            if (res.status === 404) {
                return { active: false, inactiveReason: "http_404" };
            }
            if (res.status < 200 || res.status >= 300) {
                throw new Error(
                    "run.cloud sandbox verify failed with HTTP " + res.status,
                );
            }
            const state = utils.json.optionalGet(res.body, "$.state");
            if (
                state === "pending" || state === "starting" ||
                state === "building_image" || state === "running" ||
                state === "resuming" || state === "pausing" ||
                state === "paused"
            ) {
                // a paused sandbox is kept: releasing it would destroy it
                return { active: true };
            }
            // run.cloud's own inactive set, plus the ended states
            if (
                state === "stopped" || state === "interrupted" ||
                state === "archived" || state === "destroying" ||
                state === "destroyed" || state === "failed"
            ) {
                return { active: false, inactiveReason: "state:" + state };
            }
            throw new Error(
                "run.cloud sandbox is in an unknown state: " + String(state),
            );
        },
        /**
         * Idempotent teardown: `DELETE` stops the meter (202 while the
         * sandbox ends, 204 once it has). 2xx/404 is released. Any other
         * answer is settled by a re-read: a sandbox gone or in an ended
         * state is released, otherwise THROW so the platform retries.
         */
        release: async ({ data, utils }) => {
            const path = "/run-cloud/sandboxes/" +
                encodeURIComponent(data.resource.externalId);
            const del = await utils.http({ method: "DELETE", path });
            if ((del.status >= 200 && del.status < 300) || del.status === 404) {
                return { released: true };
            }
            const read = await utils.http({ method: "GET", path });
            const state = utils.json.optionalGet(read.body, "$.state");
            if (
                read.status === 404 ||
                (read.status >= 200 && read.status < 300 &&
                    (state === "destroying" || state === "destroyed" ||
                        state === "failed"))
            ) {
                return { released: true };
            }
            throw new Error(
                "run.cloud sandbox destroy failed with HTTP " + del.status,
            );
        },
    },
    views: {
        /** run.cloud's billed record, read live: per-meter nanodollars,
         *  `accruing` while the sandbox runs, `final` after. */
        cost: {
            label: "Cost",
            read: async ({ data, utils }) => {
                const res = await utils.http({
                    method: "GET",
                    path: "/run-cloud/sandboxes/" +
                        encodeURIComponent(data.resource.externalId) +
                        "/cost",
                });
                if (res.status < 200 || res.status >= 300) {
                    throw new Error(
                        "run.cloud cost read failed with HTTP " + res.status,
                    );
                }
                return res.body;
            },
        },
    },
});
