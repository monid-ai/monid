import { z } from "zod";
import { defineResource } from "@shared/core";

/**
 * runcloud/sandbox — one run.cloud microVM sandbox, provisioned by
 * /create-sandbox and released by /destroy-sandbox (or by the platform
 * through `lifecycle.release`).
 *
 * USAGE: two ESTIMATED lines at run.cloud's published prices
 * (https://run.cloud/pricing, read 2026-11-30): `cpu` at $0.00000246 per
 * vCPU-second ($0.00000492 per physical core-second, two vCPUs to a core)
 * and `memory` at $0.00000083175 per GiB-second. Both meter the
 * reservation per second, and use above the reservation bills at the
 * same rate. Unit SECOND is the closest vocabulary entry; the vCPU and
 * GiB factors are in the meta text. The truth is run.cloud's own
 * per-sandbox cost record (`GET .../cost`, nanodollars per meter: `cpu`,
 * `cpu_burst`, `memory`), so the reconcilers read it rather than
 * re-deriving it: `cpu` = cpu + cpu_burst, `memory` = memory. There is no
 * fixed line, because a sandbox has no rent.
 *
 * The clock is one DAY: /create-sandbox caps the lifetime at 23 hours and
 * destroys the sandbox at its end, so a sandbox's whole life sits inside
 * its first period, and the record's cumulative total IS the first
 * period's reading. A later window reads zero.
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
            "meter; the sandbox and its files are gone.",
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
    }),
    usage: {
        period: { unit: "DAY", count: 1, anchor: "CREATION_TIME" },
        lines: {
            cpu: {
                price: {
                    unit: "SECOND",
                    every: 1,
                    consumes: { credit: "default", amount: 0.00000246 },
                },
            },
            memory: {
                price: {
                    unit: "SECOND",
                    every: 1,
                    consumes: { credit: "default", amount: 0.00000083175 },
                },
            },
        },
    },
    reconcileUsage: {
        cpu: {
            everyMs: 3_600_000,
            /**
             * Cumulative reading for `[window.startIso, window.endIso)`:
             * the vendor's billed `cpu` + `cpu_burst` as of now. A non-2xx
             * THROWS (settle late, never a silent $0), and so does an
             * `accruing` record for a sandbox that has already ended: the
             * record turns `final` within about 10 minutes, and a reading
             * taken before that would undercount the tail.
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
                // ISO-8601 UTC to the second compares as text
                const started = String($.get(res.body, "$.startedAt"));
                if (data.window.startIso.slice(0, 19) > started.slice(0, 19)) {
                    const ended = $.optionalGet(res.body, "$.endedAt");
                    if (
                        typeof ended === "string" &&
                        data.window.startIso.slice(0, 19) >= ended.slice(0, 19)
                    ) return zero;
                }
                if ($.get(res.body, "$.status") !== "final") {
                    const sbx = await utils.http({ method: "GET", path });
                    const state = $.optionalGet(sbx.body, "$.state");
                    if (
                        sbx.status === 404 || state === "destroying" ||
                        state === "destroyed" || state === "failed" ||
                        state === "deleted"
                    ) {
                        throw new Error(
                            "run.cloud cost is not final yet for an ended sandbox",
                        );
                    }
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
        memory: {
            everyMs: 3_600_000,
            /** The `cpu` reader, summing the `memory` meter instead. */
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
                const started = String($.get(res.body, "$.startedAt"));
                if (data.window.startIso.slice(0, 19) > started.slice(0, 19)) {
                    const ended = $.optionalGet(res.body, "$.endedAt");
                    if (
                        typeof ended === "string" &&
                        data.window.startIso.slice(0, 19) >= ended.slice(0, 19)
                    ) return zero;
                }
                if ($.get(res.body, "$.status") !== "final") {
                    const sbx = await utils.http({ method: "GET", path });
                    const state = $.optionalGet(sbx.body, "$.state");
                    if (
                        sbx.status === 404 || state === "destroying" ||
                        state === "destroyed" || state === "failed" ||
                        state === "deleted"
                    ) {
                        throw new Error(
                            "run.cloud cost is not final yet for an ended sandbox",
                        );
                    }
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
         * Aliveness before every charge: 404 or an ended state
         * (destroying, destroyed, failed, deleted) is inactive; any other
         * non-2xx THROWS (retriable, never conclude from a flaky read).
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
                state === "destroying" || state === "destroyed" ||
                state === "failed" || state === "deleted"
            ) {
                return { active: false, inactiveReason: "state:" + state };
            }
            return { active: true };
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
                        state === "failed" || state === "deleted"))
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
