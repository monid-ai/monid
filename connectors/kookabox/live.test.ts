import { assert, assertEquals, assertMatch } from "@std/assert";
import type { Json, OwnedResource, RunInput } from "@shared/core";
import {
    liveSkip,
    loadResource,
    runEndpoint,
    testResourceUnit,
    testSealedUnit,
} from "@shared/testing";

/**
 * One small box through every endpoint and the resource, on the real API.
 * It costs less than A$0.001 and takes about 90 seconds, 70 of them in
 * `release`. The account must report costs: without one, `release` throws and
 * the box stays, asleep after a minute.
 */
Deno.test({
    name: "kookabox live: one box, from create to release",
    ignore: liveSkip("kookabox"),
    fn: async () => {
        const call = async (
            endpoint: string,
            input: RunInput,
            resources: OwnedResource[] = [],
        ) => {
            const result = await runEndpoint({
                unit: await testSealedUnit("kookabox#" + endpoint),
                input,
                mode: "live",
                resources,
            });
            assert(!result.isProviderError, JSON.stringify(result.output));
            return result;
        };
        const resource = await loadResource({
            unit: await testResourceUnit("kookabox/box"),
            mode: "live",
        });

        const created = await call("create-box", {
            body: {
                name: "monid-live-test",
                sleep_after_seconds: 60,
                resources: { cpu: 0.25, memory_mb: 256, disk_mb: 512 },
            },
        });
        const seed = created.resources!.provisions![0];
        const row = {
            resource: "kookabox/box",
            externalId: seed.externalId,
            data: seed.data,
        } as OwnedResource;
        let settled: number | undefined;
        try {
            assertMatch(row.externalId, /^[a-f0-9]{12}$/);
            const on = async (
                endpoint: string,
                body?: Json,
                pathParams: Record<string, string> = {},
            ) => (await call(
                endpoint,
                {
                    pathParams: { box_id: row.externalId, ...pathParams },
                    ...(body === undefined ? {} : { body }),
                } as RunInput,
                [row],
            )).output as Record<string, Json>;

            const box = await on("get-box");
            assertEquals(box.id, row.externalId);
            assert(typeof box.price_per_hour === "number");
            assert(typeof box.cost_so_far === "number");
            assert(!("created_by" in box));

            assertEquals(await on("run-command", { command: "echo hi" }), {
                exit_code: 0,
                stdout: "hi\n",
                stderr: "",
                timed_out: false,
            });

            const file = { path: "a b.txt", content: "it's $(id)\n" };
            assertEquals(await on("write-file", file), {
                written: true,
                size: 11,
            });
            assertEquals(await on("read-file", { path: file.path }), {
                found: true,
                content: file.content,
                size: 11,
                truncated: false,
            });

            const program = await on("start-program", { command: "echo done" });
            assertMatch(program.id as string, /^prg_[a-f0-9]{12}$/);
            const read = await on("read-program", undefined, {
                program_id: program.id as string,
            });
            assertEquals(typeof read.status, "string");
            assertEquals(typeof read.stdout, "string");
            assertEquals(typeof read.cursor, "string");

            assertEquals(await on("delete-box"), {
                box_id: row.externalId,
                status: "delete_requested",
            });
            assertEquals(await resource.verify(row), { active: true });
        } finally {
            const released = await resource.release(row);
            const usage = released.settledUsage?.["box-time"] as
                | { amount: number }
                | undefined;
            settled = usage?.amount;
        }
        assert(settled !== undefined && settled > 0);
        assertEquals(await resource.verify(row), {
            active: false,
            inactiveReason: "not_found",
        });
    },
});
