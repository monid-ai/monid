import { z } from "zod";
import { defineResource, Unit } from "@shared/core";

/**
 * kookabox/box: one Linux box this workspace created.
 *
 * METER. One line, read from `cost_so_far` on the box: what running it has cost
 * since it was created, by the second, in Australian dollars (1 credit = A$1).
 * Sleeping and stopped time adds nothing.
 *
 * PERIOD. `cost_so_far` counts from the creation and has no time series, so the
 * period is a YEAR: a second period would bill the first one's seconds again.
 * A window that starts a day or more after the creation is such a period, and
 * the read THROWS rather than billing twice.
 *
 * RELEASE SETTLES. A deleted box answers 404, and `cost_so_far` runs up to a
 * minute behind. So `release` stops the box, waits until its last seconds are
 * counted, reads the cost, deletes, and returns the cost as `settledUsage`. A
 * cost it can't read THROWS before the delete, so the box is still there for the
 * next try. A box older than a year is deleted without `settledUsage`: its cost
 * holds the first period's too, and can't be split.
 *
 * FAILED READS. A non-2xx answer and a `cost_so_far` of null THROW: the host
 * settles late, never at 0.
 */
export default defineResource({
    slug: "box",
    meta: {
        displayName: "Box",
        summary: "A Linux box, billed by the second while it is awake.",
        description:
            "An isolated Linux box owned by your workspace, with its own " +
            "files, programs and https links. Billed by the second for its " +
            "vCPUs and memory while it runs. Asleep, it keeps its files and " +
            "running time costs nothing.",
        docsUrl: "https://docs.kookabox.dev",
        notes: [
            "The price shown is for 1 vCPU and 1 GB of memory, in Australian " +
            "dollars (1 credit = A$1). Each box settles at its own size.",
        ],
    },
    data: z.strictObject({
        name: z.string().optional(),
        image: z.string().optional(),
        cpu: z.number().optional(),
        memory_mb: z.number().optional(),
        preview_url_template: z.string().optional(),
        /** Unix seconds. */
        created_at: z.number(),
    }),
    usage: {
        period: { unit: "YEAR", count: 1, anchor: "CREATION_TIME" },
        lines: {
            "box-time": {
                price: {
                    unit: Unit.SECOND,
                    every: 3600,
                    consumes: { credit: "default", amount: 0.0109512 },
                },
            },
        },
    },
    reconcileUsage: {
        "box-time": {
            everyMs: 3_600_000,
            get: async ({ data, utils }) => {
                const res = await utils.http({
                    method: "GET",
                    path: "/v1/boxes/" + data.resource.externalId,
                });
                if (res.status < 200 || res.status >= 300) {
                    throw new Error(
                        "kookabox cost read failed with HTTP " + res.status,
                    );
                }
                // the window's first day in Unix seconds (days from civil;
                // `Date` is not available to a closed term)
                const start = data.window.startIso;
                const month = Number(start.slice(5, 7));
                const year = Number(start.slice(0, 4)) - (month <= 2 ? 1 : 0);
                const dayOfYear = Math.floor(
                    (153 * (month > 2 ? month - 3 : month + 9) + 2) /
                        5,
                ) +
                    Number(start.slice(8, 10)) - 1;
                const startDay = (year * 365 + Math.floor(year / 4) -
                    Math.floor(year / 100) + Math.floor(year / 400) +
                    dayOfYear - 719468) * 86400;
                if (startDay >= data.resource.data.created_at + 86400) {
                    throw new Error(
                        "kookabox cost counts from the creation; a later " +
                            "period cannot be read from it",
                    );
                }
                const cost = utils.json.optionalGet(res.body, "$.cost_so_far");
                if (
                    typeof cost !== "number" || !Number.isFinite(cost) ||
                    cost < 0
                ) {
                    throw new Error("kookabox box has no cost to read");
                }
                return { consumes: { credit: "default", amount: cost } };
            },
        },
    },
    lifecycle: {
        verify: async ({ data, utils }) => {
            const res = await utils.http({
                method: "GET",
                path: "/v1/boxes/" + data.resource.externalId,
            });
            if (res.status === 404) {
                return { active: false, inactiveReason: "not_found" };
            }
            if (res.status < 200 || res.status >= 300) {
                throw new Error(
                    "kookabox box verify failed with HTTP " + res.status,
                );
            }
            // a sleeping or stopped box still exists and keeps its files
            return { active: true };
        },
        release: async ({ data, utils }) => {
            const path = "/v1/boxes/" + data.resource.externalId;
            // 409: it is already stopped. 404: it is already gone.
            const stop = await utils.http({
                method: "POST",
                path: path + "/stop",
            });
            if (
                stop.status !== 404 && stop.status !== 409 &&
                (stop.status < 200 || stop.status >= 300)
            ) {
                throw new Error(
                    "kookabox box stop failed with HTTP " + stop.status,
                );
            }
            if (stop.status !== 404) {
                // one call waits at most 30 seconds
                await utils.sleep(30_000);
                await utils.sleep(30_000);
                await utils.sleep(10_000);
            }
            const before = await utils.http({ method: "GET", path });
            // deleting first would lose the bill, so a failed read retries
            if (
                before.status !== 404 &&
                (before.status < 200 || before.status >= 300)
            ) {
                throw new Error(
                    "kookabox cost read before the delete failed with HTTP " +
                        before.status,
                );
            }
            const settled: { credit: string; amount: number }[] = [];
            if (before.status !== 404) {
                // the answer's own Date header, as "Tue, 22 Dec 2026
                // 01:04:03 GMT": a closed term has no clock
                const [, day, name, yearText, time] =
                    (before.headers.date ?? "").split(" ");
                const [hours, minutes, seconds] = (time ?? "").split(":")
                    .map(Number);
                const month = "JanFebMarAprMayJunJulAugSepOctNovDec"
                            .indexOf(name ?? "?") / 3 + 1;
                const year = Number(yearText) - (month <= 2 ? 1 : 0);
                const now = (year * 365 + Math.floor(year / 4) -
                            Math.floor(year / 100) + Math.floor(year / 400) +
                            Math.floor(
                                (153 * (month > 2 ? month - 3 : month + 9) +
                                    2) / 5,
                            ) + Number(day) - 1 - 719468) * 86400 +
                    hours * 3600 + minutes * 60 + seconds;
                if (month < 1 || !Number.isFinite(now)) {
                    throw new Error(
                        "kookabox box has an unknown age, so it was not " +
                            "deleted",
                    );
                }
                if (now < data.resource.data.created_at + 365 * 86400) {
                    const cost = utils.json.optionalGet(
                        before.body,
                        "$.cost_so_far",
                    );
                    if (
                        typeof cost !== "number" || !Number.isFinite(cost) ||
                        cost < 0
                    ) {
                        throw new Error(
                            "kookabox box has no cost to settle, so it was " +
                                "not deleted",
                        );
                    }
                    settled.push({ credit: "default", amount: cost });
                }
            }
            const status = async (method: "DELETE" | "GET") => {
                try {
                    return (await utils.http({ method, path })).status;
                } catch {
                    return 0; // no answer
                }
            };
            const deleted = await status("DELETE");
            // a delete that worked can still lose its answer. The next try
            // would find no box, and no cost to settle.
            if (
                deleted !== 404 && (deleted < 200 || deleted >= 300) &&
                await status("GET") !== 404
            ) {
                throw new Error(
                    "kookabox box delete failed with HTTP " + deleted,
                );
            }
            return settled.length > 0
                ? { released: true, settledUsage: { "box-time": settled[0] } }
                : { released: true };
        },
    },
});
