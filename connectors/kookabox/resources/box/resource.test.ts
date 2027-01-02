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

/** The Date header of the answers: an hour after the box was made. Written
 *  here, as in Tilion's release tests: fixture files do not record it. */
const SAME_DAY = "Mon, 28 Dec 2026 16:39:53 GMT";

const load = async (...calls: [string, string, number, Json, string?][]) =>
    await loadResource({
        unit: await testResourceUnit("kookabox/box"),
        mode: "replay",
        fixture: {
            name: "inline",
            description: "Written in the test.",
            calls: calls.map(([method, path, status, body, date]) => ({
                req: {
                    method,
                    url: `{{request.origin}}/v1/boxes/${ID}${path}`,
                },
                res: { status, body, headers: { date: date ?? SAME_DAY } },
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
        ["GET", "", 200, box(0.3)],
        ["DELETE", "", 200, { id: ID, deleted: true }],
        ["POST", "/stop", 404, gone],
        ["GET", "", 404, gone],
        ["DELETE", "", 404, gone],
    );
    assertEquals(await resource.release(ROW), {
        released: true,
        settledUsage: { "box-time": { credit: "default", amount: 0.3 } },
    });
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
        ["GET", "", 200, box(0.1)],
    );
    await assertRejects(() => resource.release(ROW));
    await assertRejects(() => resource.release(ROW));
    await assertRejects(() => resource.release(ROW));
});

Deno.test("kookabox/box: a delete that worked but lost its answer still settles", async () => {
    const resource = await load(
        ["POST", "/stop", 200, box(0)],
        ["GET", "", 200, box(0.1)],
        ["DELETE", "", 503, gone],
        ["GET", "", 404, gone],
    );
    assertEquals(await resource.release(ROW), {
        released: true,
        settledUsage: { "box-time": { credit: "default", amount: 0.1 } },
    });
});

Deno.test("kookabox/box: without a cost to settle, nothing is deleted", async () => {
    // no DELETE in the fixture: sending one would fail another way
    for (
        const [body, date] of [
            [box(null), SAME_DAY],
            [box("1"), SAME_DAY],
            [box(1), "no date"],
            [box(1), "Mon, 28 Dec 2026"],
        ] as const
    ) {
        const resource = await load(
            ["POST", "/stop", 200, box(0)],
            ["GET", "", 200, body, date],
        );
        await assertRejects(
            () => resource.release(ROW),
            Error,
            "so it was not deleted",
        );
    }
});

Deno.test("kookabox/box: a box older than a year doesn't bill its first year again", async () => {
    const release = async (date: string, cost: Json = 10.1) =>
        (await (await load(
            ["POST", "/stop", 200, box(0)],
            ["GET", "", 200, box(cost), date],
            ["DELETE", "", 200, { id: ID, deleted: true }],
        )).release(ROW)).settledUsage;
    assertEquals(await release("Tue, 28 Dec 2027 15:39:52 GMT"), {
        "box-time": { credit: "default", amount: 10.1 },
    });
    assertEquals(await release("Tue, 28 Dec 2027 15:39:53 GMT"), undefined);
    // no cost is needed when none is returned
    assertEquals(
        await release("Tue, 01 Feb 2028 01:00:00 GMT", null),
        undefined,
    );
});
