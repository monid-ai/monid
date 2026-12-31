import { assertEquals, assertRejects } from "@std/assert";
import type { Json, OwnedResource } from "@shared/core";
import { type Fixture, loadResource, testResourceUnit } from "@shared/testing";

const ID = "a1b2c3d4e5f6";
const ROW: OwnedResource = {
    resource: "kookabox/box",
    externalId: ID,
    // 28 Dec 2026, 15:39:53 UTC
    data: { created_at: 1798472393 },
};
const WINDOW = {
    startIso: "2026-12-28T15:39:53Z",
    endIso: "2026-12-28T16:39:53Z",
};

const load = async (...calls: [string, string, number, Json][]) =>
    await loadResource({
        unit: await testResourceUnit("kookabox/box"),
        mode: "replay",
        fixture: {
            name: "inline",
            calls: calls.map(([method, path, status, body]) => ({
                req: {
                    method,
                    url: `{{request.origin}}/v1/boxes/${ID}${path}`,
                },
                res: { status, body },
            })),
        } as Fixture,
    });

const box = (cost: Json) => ({ id: ID, status: "stopped", cost_so_far: cost });
const gone = { error: { code: "not_found", message: "No such box." } };

Deno.test("kookabox/box: a box that exists is active, asleep too", async () => {
    const resource = await load(
        ["GET", "", 200, { id: ID, status: "sleeping" }],
        ["GET", "", 404, gone],
        ["GET", "", 503, gone],
    );
    assertEquals(await resource.verify(ROW), { active: true });
    assertEquals(await resource.verify(ROW), {
        active: false,
        inactiveReason: "not_found",
    });
    await assertRejects(() => resource.verify(ROW));
});

Deno.test("kookabox/box: the meter is the box's own cost", async () => {
    const resource = await load(["GET", "", 200, box(0.0001485)]);
    const reading = await resource.reconcileUsage("box-time", ROW, WINDOW);
    assertEquals(reading.consumes, { credit: "default", amount: 0.0001485 });
});

Deno.test("kookabox/box: a meter that can't be read throws, never 0", async () => {
    const resource = await load(
        ["GET", "", 200, box(null)],
        ["GET", "", 404, gone],
        ["GET", "", 200, box(1)],
    );
    const read = (window: typeof WINDOW) =>
        resource.reconcileUsage("box-time", ROW, window);
    await assertRejects(() => read(WINDOW));
    await assertRejects(() => read(WINDOW));
    // the second year would bill the first one again
    await assertRejects(() =>
        read({
            startIso: "2027-12-28T15:39:53Z",
            endIso: "2028-12-28T15:39:53Z",
        })
    );
});

Deno.test("kookabox/box: release stops, reads the final cost, then deletes", async () => {
    const resource = await load(
        ["POST", "/stop", 200, box(0)],
        ["GET", "", 200, box(0.0002)],
        ["DELETE", "", 200, { id: ID, deleted: true }],
    );
    assertEquals(await resource.release(ROW), {
        released: true,
        settledUsage: { "box-time": { credit: "default", amount: 0.0002 } },
    });
});

Deno.test("kookabox/box: release of a stopped box, and of one that is gone", async () => {
    const resource = await load(
        ["POST", "/stop", 409, gone],
        ["GET", "", 200, box(null)],
        ["DELETE", "", 200, { id: ID, deleted: true }],
        ["POST", "/stop", 404, gone],
        ["GET", "", 404, gone],
        ["DELETE", "", 404, gone],
    );
    assertEquals(await resource.release(ROW), { released: true });
    assertEquals(await resource.release(ROW), { released: true });
});

Deno.test("kookabox/box: a failed stop, read or delete is tried again", async () => {
    const resource = await load(
        ["POST", "/stop", 503, gone],
        ["POST", "/stop", 200, box(0)],
        // nothing is deleted before the cost is read
        ["GET", "", 503, gone],
        ["POST", "/stop", 200, box(0)],
        ["GET", "", 200, box(0.1)],
        ["DELETE", "", 503, gone],
    );
    await assertRejects(() => resource.release(ROW));
    await assertRejects(() => resource.release(ROW));
    await assertRejects(() => resource.release(ROW));
});
