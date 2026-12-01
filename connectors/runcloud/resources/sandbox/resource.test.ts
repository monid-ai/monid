import { assert, assertEquals, assertRejects } from "@std/assert";
import type { Json, OwnedResource } from "@shared/core";
import { EngineError, EngineErrorCode } from "@monid/connector-engine";
import {
    liveSkip,
    loadResource,
    runEndpoint,
    testResourceUnit,
    testSealedUnit,
} from "@shared/testing";
import {
    fixture,
    LIVE_TAG,
    OWNED,
    RECORDED_ID,
} from "../../sandbox_test_support.ts";

/**
 * runcloud/sandbox ops through the COMPILED doc. The recorded
 * chains (2026-11-30) are driven in order on ONE loaded resource each:
 * a running sandbox, the moments right after destroy, and the final cost
 * record; the synthetic chains cover a sandbox run.cloud no longer knows
 * and a refused destroy.
 */

const ID = "runcloud/sandbox";
const ROW = OWNED[0];
const GONE: OwnedResource = OWNED[1];
/** The first period: from the provision moment to well past the end. */
const WINDOW = {
    startIso: "2026-11-30T18:06:51Z",
    endIso: "2026-11-30T19:00:00Z",
};

const load = async (name: string) =>
    await loadResource({
        unit: await testResourceUnit(ID),
        mode: "replay",
        fixture: await fixture(name),
    });

const opFailed = async (op: () => Promise<unknown>, text: string) => {
    const error = await assertRejects(op, EngineError);
    assertEquals(
        (error as EngineError).code,
        EngineErrorCode.RESOURCE_OP_FAILED,
    );
    assert(String(error).includes(text), String(error));
};

Deno.test(`${ID}: the rate card pins run.cloud's published per-second prices`, async () => {
    const unit = await testResourceUnit(ID);
    // https://run.cloud/pricing, read 2026-11-30: $0.00000492 per physical
    // core-second (two vCPUs) and $0.00000083175 per GiB-second
    assertEquals(unit.doc.usage, {
        period: { unit: "DAY", count: 1, anchor: "CREATION_TIME" },
        lines: {
            vcpu: {
                price: {
                    unit: "SECOND",
                    every: 1,
                    consumes: { credit: "default", amount: 0.00000246 },
                },
            },
            "memory-gib": {
                price: {
                    unit: "SECOND",
                    every: 1,
                    consumes: { credit: "default", amount: 0.00000083175 },
                },
            },
        },
    });
});

Deno.test(`${ID}: a running sandbox is alive, its cost view is live, and an accruing reading counts`, async () => {
    const resource = await load("sandbox-resource-running");
    assertEquals(await resource.verify(ROW), { active: true });
    const cost = await resource.view("cost", ROW) as Record<string, Json>;
    assertEquals(cost.status, "accruing");
    assertEquals(cost.sandboxId, RECORDED_ID);
    assertEquals(await resource.reconcileUsage("vcpu", ROW, WINDOW), {
        consumes: { credit: "default", amount: 0 },
    });
});

Deno.test(`${ID}: right after destroy: inactive, a not-yet-final reading throws, release is idempotent`, async () => {
    const resource = await load("sandbox-resource-ended");
    assertEquals(await resource.verify(ROW), {
        active: false,
        inactiveReason: "state:destroying",
    });
    // settling now would undercount the tail: settle late instead
    await opFailed(
        () => resource.reconcileUsage("vcpu", ROW, WINDOW),
        "not final yet",
    );
    assertEquals(await resource.release(ROW), { released: true });
});

Deno.test(`${ID}: the final record settles each line from its own meters`, async () => {
    const recorded = await fixture("sandbox-resource-final");
    const record = recorded.calls[0].res.body as {
        lines: { meter: string; nanodollars: string }[];
    };
    const nano = (meter: string) =>
        Number(record.lines.find((line) => line.meter === meter)?.nanodollars);
    const resource = await load("sandbox-resource-final");
    // cpu = the reservation + the burst above it; memory alone
    assertEquals(await resource.reconcileUsage("vcpu", ROW, WINDOW), {
        consumes: {
            credit: "default",
            amount: (nano("cpu") + nano("cpu_burst")) / 1e9,
        },
    });
    assertEquals(await resource.reconcileUsage("memory-gib", ROW, WINDOW), {
        consumes: { credit: "default", amount: nano("memory") / 1e9 },
    });
    assertEquals(nano("cpu") + nano("cpu_burst") + nano("memory"), 5662);
    const cost = await resource.view("cost", ROW) as Record<string, Json>;
    assertEquals(cost.status, "final");
});

Deno.test(`${ID}: a later period of an ended sandbox reads zero`, async () => {
    const resource = await load("sandbox-resource-final");
    assertEquals(
        await resource.reconcileUsage("vcpu", ROW, {
            startIso: "2026-12-01T18:06:51Z",
            endIso: "2026-12-02T18:06:51Z",
        }),
        { consumes: { credit: "default", amount: 0 } },
    );
});

Deno.test(`${ID}: a sandbox run.cloud no longer knows: inactive, released, and its meter read throws`, async () => {
    const resource = await load("synthetic-sandbox-gone");
    assertEquals(await resource.verify(GONE), {
        active: false,
        inactiveReason: "http_404",
    });
    assertEquals(await resource.release(GONE), { released: true });
    await opFailed(
        () => resource.reconcileUsage("vcpu", GONE, WINDOW),
        "HTTP 404",
    );
});

Deno.test(`${ID}: a refused destroy of a running sandbox throws for a retry, and so does a flaky verify`, async () => {
    const resource = await load("synthetic-sandbox-release-refused");
    await opFailed(() => resource.release(GONE), "HTTP 409");
    await opFailed(() => resource.verify(GONE), "HTTP 502");
});

Deno.test(`${ID}: verify follows run.cloud: interrupted, stopped and archived are inactive, paused is kept; an unknown state decides nothing`, async () => {
    const resource = await load("synthetic-sandbox-verify-states");
    // releasing a paused sandbox would destroy it: it stays active
    assertEquals(await resource.verify(GONE), { active: true });
    for (const state of ["interrupted", "stopped", "archived"]) {
        assertEquals(await resource.verify(GONE), {
            active: false,
            inactiveReason: "state:" + state,
        });
    }
    assertEquals(await resource.verify(GONE), { active: true });
    await opFailed(() => resource.verify(GONE), "unknown state");
});

Deno.test(`${ID}: an accruing record with an unreadable sandbox throws, never the short accruing figure`, async () => {
    const resource = await load("synthetic-sandbox-cost-state-unreadable");
    await opFailed(
        () => resource.reconcileUsage("vcpu", GONE, WINDOW),
        "HTTP 502",
    );
});

/** The vcpu total of the two-period record (cpu + cpu_burst). */
const twoPeriodCpu = async () =>
    ((await fixture("synthetic-sandbox-cost-two-periods")).calls[0].res
        .body as { lines: { meter: string; nanodollars: string }[] }).lines
        .filter((line) => line.meter !== "memory")
        .reduce((sum, line) => sum + Number(line.nanodollars), 0) / 1e9;

Deno.test(`${ID}: a sandbox that outlives a period is charged once, by the boundary settle of the period that holds its end`, async () => {
    const resource = await load("synthetic-sandbox-cost-two-periods");
    // provisioned 2026-11-30T10:00:00Z, ended 2026-12-01T13:30:00Z; each
    // window is a full-period boundary settle
    const readings: number[] = [];
    for (
        const [startIso, endIso] of [
            ["2026-11-30T10:00:00Z", "2026-12-01T10:00:00Z"],
            ["2026-12-01T10:00:00Z", "2026-12-02T10:00:00Z"],
            ["2026-12-02T10:00:00Z", "2026-12-03T10:00:00Z"],
        ]
    ) {
        const reading = await resource.reconcileUsage("vcpu", GONE, {
            startIso,
            endIso,
        });
        readings.push(reading.consumes.amount);
    }
    assertEquals(readings, [0, await twoPeriodCpu(), 0]);
});

Deno.test(`${ID}: a release tail charges the total even when run.cloud set endedAt after the period end`, async () => {
    // released shortly before the first period's end; run.cloud confirmed
    // the destroy (endedAt) only the next day. The host reads this tail and
    // never a later period, so the tail must charge
    const resource = await load("synthetic-sandbox-cost-two-periods");
    assertEquals(
        await resource.reconcileUsage("vcpu", GONE, {
            startIso: "2026-11-30T10:00:00Z",
            endIso: "2026-12-01T09:59:00Z",
        }),
        { consumes: { credit: "default", amount: await twoPeriodCpu() } },
    );
});

Deno.test(`${ID}: window timestamps without seconds parse`, async () => {
    const resource = await load("synthetic-sandbox-cost-two-periods");
    assertEquals(
        await resource.reconcileUsage("vcpu", GONE, {
            startIso: "2026-12-01T10:00Z",
            endIso: "2026-12-02T10:00Z",
        }),
        { consumes: { credit: "default", amount: await twoPeriodCpu() } },
    );
});

Deno.test({
    name:
        `${ID} live: create, verify, destroy, then the final cost (gated on RUNCLOUD_API_KEY)`,
    ignore: liveSkip("runcloud"),
    fn: async () => {
        const created = await runEndpoint({
            unit: await testSealedUnit("runcloud#create-sandbox"),
            input: { body: { timeoutSeconds: 300, tags: LIVE_TAG } },
            mode: "live",
        });
        assertEquals(created.httpStatus, 201, JSON.stringify(created.output));
        const row = created.resources!.provisions![0] as OwnedResource;
        const resource = await loadResource({
            unit: await testResourceUnit(ID),
            mode: "live",
        });
        const startIso = new Date(Date.now() - 60_000).toISOString();
        try {
            assertEquals(await resource.verify(row), { active: true });
        } finally {
            assertEquals(await resource.release(row), { released: true });
        }
        assertEquals((await resource.verify(row)).active, false);
        // the record turns final within about 10 minutes of the end;
        // usually within seconds
        const window = {
            startIso,
            endIso: new Date(Date.now() + 3_600_000).toISOString(),
        };
        for (let attempt = 0; attempt < 40; attempt++) {
            try {
                const cpu = await resource.reconcileUsage("vcpu", row, window);
                const memory = await resource.reconcileUsage(
                    "memory-gib",
                    row,
                    window,
                );
                assert(cpu.consumes.amount > 0);
                assert(memory.consumes.amount > 0);
                return;
            } catch (error) {
                if (!String(error).includes("not final yet")) throw error;
                await new Promise((done) => setTimeout(done, 15_000));
            }
        }
        throw new Error("the cost record did not turn final in 10 minutes");
    },
});
